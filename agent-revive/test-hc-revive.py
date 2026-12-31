#!/usr/bin/env python3
"""Tests for hc-revive against a fake hc. Run: python3 agent-revive/test-hc-revive.py"""
import importlib.machinery, importlib.util, json, os, tempfile, unittest

tmp = tempfile.TemporaryDirectory()
os.environ["HC_REVIVE_STATE"] = tmp.name
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mods/agent-revive/hc-revive")
loader = importlib.machinery.SourceFileLoader("hc_revive", path)
r = importlib.util.module_from_spec(importlib.util.spec_from_loader("hc_revive", loader))
import sys
sys.dont_write_bytecode = True
loader.exec_module(r)

SID = "a0e1b47a-19c1-4763-bde1-481b61d63ade"
OLD, NEW = {"boot": "b1", "holders": ["h1"]}, {"boot": "b2", "holders": ["h2"]}


def entry(**kw):
    return dict(dict(agent="claude", session=SID, cwd="/tmp", flags=["--agent", "lane"], path=None, title="a", where="x", root=1), **kw)


class Fake:
    """hc with one terminal whose state each test sets."""
    def __init__(self, info, screens=()):
        self.info, self.screens, self.calls = info, list(screens), []

    def __call__(self, *cmd, **_):
        self.calls.append(cmd[1:])
        if cmd[1] == "get":
            return 0, json.dumps(self.info), ""
        if cmd[1] == "read":
            return 0, self.screens.pop(0) if len(self.screens) > 1 else self.screens[0], ""
        return 0, "{}", ""

    def sent(self, verb):
        return [c for c in self.calls if c[0] == verb]


class Revive(unittest.TestCase):
    def setUp(self):
        for f in (r.RUN, r.SNAP):
            if os.path.exists(f):
                os.remove(f)

    def begin(self, **agents):
        r.begin({"agents": agents}, NEW)
        return r.load(r.RUN)["agents"]

    def test_loss_is_a_new_boot_or_new_holders(self):
        self.assertTrue(r.lost(OLD, dict(OLD, boot="b2")))
        self.assertTrue(r.lost(OLD, dict(OLD, holders=["h2"])))
        self.assertFalse(r.lost(OLD, dict(OLD, holders=["h1", "h2"])))  # hc update adds a holder
        self.assertFalse(r.lost(dict(OLD, holders=[]), OLD))

    def test_flags_carry_over_but_the_first_prompt_does_not(self):
        argv = ["node", "teamclaude", "run", "--", "--chrome", "--agent", "lane", "--resume", SID, "--model=opus", "do --chrome things"]
        self.assertEqual(r.carry("claude", argv), ["--chrome", "--agent", "lane", "--model=opus"])

    def test_each_terminal_gets_its_own_session_once(self):
        a = self.begin(t1=entry())["t1"]
        r.sh = hc = Fake({"state": "live", "pid": 5, "argv": ["/bin/bash"], "foreground": {"pid": 5, "argv": ["-bash"]}})
        r.step("t1", a, 0, False)
        self.assertEqual(len(hc.sent("send")), 1)
        with open(r.STATE + "/go/t1") as f:
            self.assertIn("--agent lane --resume " + SID, f.read())
        self.assertEqual(r.load(r.RUN)["agents"]["t1"]["state"], "starting")

    def test_codex_gets_no_flag_twice(self):
        which, r.shutil.which = r.shutil.which, lambda name: "/bin/" + name
        self.addCleanup(setattr, r.shutil, "which", which)
        e = entry(agent="codex", flags=["--no-daemon", "--dangerously-bypass-approvals-and-sandbox", "--sandbox", "danger-full-access", "--model", "x"])
        with open(r.command("t1", {"entry": e}, False)) as f:
            self.assertIn("/bin/rungood-codex --no-daemon --model x -c", f.read())

    def test_the_message_points_to_notes_only_after_the_maintenance_they_are_from(self):
        os.makedirs(r.NOTES, exist_ok=True)
        open(r.NOTES + "/t1.md", "w").close()
        for addr, planned, there in (("t1", True, True), ("t1", False, False), ("t2", True, False)):
            with open(r.command(addr, {"entry": entry()}, planned)) as f:
                self.assertEqual("/notes/" in f.read(), there)

    def test_model_and_effort_come_from_the_session_not_from_the_old_flags(self):
        level, r.level = r.level, lambda *_: ("m-now", "high")
        self.addCleanup(setattr, r, "level", level)
        with open(r.command("t1", {"entry": entry(flags=["--model", "m-old", "--effort", "low", "--chrome"])}, False)) as f:
            self.assertIn(" --chrome --effort high --resume ", f.read())
        with open(r.command("t1", {"entry": entry(agent="codex", flags=["-m", "m-old", "--no-daemon"])}, False)) as f:
            self.assertIn(" --no-daemon --model m-now -c model_reasoning_effort=high ", f.read())

    def test_a_goal_is_set_again_until_it_took_and_never_after_it_was_reached(self):
        for state, sends in (("held", 1), ("open", 0), ("done", 0)):
            r.store(r.RUN, {"kind": "revive", "at": 1, "agents": {"t1": {"state": "back", "agent": "claude", "session": SID, "goal": "ship it"}}})
            old, r.goal = r.goal, lambda *_, s=state: ("ship it", s)
            r.sh = hc = Fake({})
            r.restore_goals()
            r.goal = old
            self.assertEqual([c[2] for c in hc.sent("send")], ["/goal ship it"] * sends)
            self.assertEqual(r.load(r.RUN)["agents"]["t1"].get("goal_set"), None if sends else True)

    def test_a_busy_terminal_is_never_typed_into(self):
        a = self.begin(t1=entry())["t1"]
        r.sh = hc = Fake({"state": "live", "pid": 5, "foreground": {"pid": 9, "argv": ["vim"]}})
        r.step("t1", a, 0, False)
        self.assertEqual(hc.sent("send"), [])

    def test_a_terminal_closed_before_the_restart_is_not_waited_for(self):
        a = self.begin(t1=entry(gone=1))["t1"]
        r.sh = Fake({"state": "finished"})
        self.assertEqual(r.step("t1", a, 0, False), {})
        self.assertEqual(r.step("t1", dict(a, since=a["since"] - 61), 0, False), {"state": "gone"})

    def test_trust_presses_enter_only_on_yes(self):
        no, yes = "Trust this folder?\n/work/repo\n ❯ No, exit\n   Yes, I trust", "Trust this folder?\n/work/repo\n   No, exit\n ❯ Yes, I trust"
        r.sh = hc = Fake({}, [no, yes])
        r.trust("t1", "/work/repo")
        self.assertEqual([c[2] for c in hc.sent("keys")], ["down", "enter"])
        r.sh = hc = Fake({}, [no])
        r.trust("t1", "/work/repo")
        self.assertNotIn("enter", [c[2] for c in hc.sent("keys")])
        r.sh = hc = Fake({}, [yes])
        r.trust("t1", "/work/other")
        self.assertEqual(hc.sent("keys"), [])

    def test_green_light_needs_every_agent_and_notes_survive_the_restart(self):
        r.store(r.RUN, {"kind": "drain", "at": 1, "agents": {t: {"title": t, "state": "asked"} for t in ("t1", "t2")}})
        for t in ("t1", "t2"):
            self.assertNotIn("done", r.load(r.RUN))
            r.report("ready", "drain", [t, "note of " + t])
        self.assertIn("done", r.load(r.RUN))
        agents = self.begin(t1=entry(), t2=entry())
        self.assertEqual(agents["t2"]["note"], "note of t2")
        self.assertTrue(r.load(r.RUN)["planned"])

    def test_everyone_is_on_the_list_before_the_first_one_is_asked(self):
        seen, goals = [], {"t1": ("ship it", "open")}
        r.store(r.RUN, {"kind": "drain", "at": 1, "agents": {}})
        old, r.goal = r.goal, lambda _, session: goals.get(session)
        self.addCleanup(setattr, r, "goal", old)

        def hc(*cmd, **_):
            run = r.load(r.RUN)
            if cmd[1] == "send":
                seen.append((cmd[2], cmd[3][:6], len(run["agents"]), "done" in run, run["agents"][cmd[2]]["state"]))
            return 0, "{}", ""
        r.sh = hc
        r.ask({"agents": {t: entry(session=t) for t in ("t1", "t2", "t3")}})
        self.assertEqual({s[2:] for s in seen}, {(3, False, "waiting")})  # never "blocked", never a short list
        self.assertIn(("t1", "/goal "), [s[:2] for s in seen])
        agents = r.load(r.RUN)["agents"]
        self.assertEqual({a["state"] for a in agents.values()}, {"asked"})
        self.assertEqual(agents["t1"]["goal"], "ship it")

    def test_the_newest_goal_counts(self):
        def line(met, **kw):
            return json.dumps({"attachment": dict(type="goal_status", condition="ship it", met=met, **kw)}, separators=(",", ":")) + "\n"
        old, r.HOME = r.HOME, tmp.name
        self.addCleanup(setattr, r, "HOME", old)
        os.makedirs(tmp.name + "/.claude/projects/x", exist_ok=True)
        for lines, state in (([line(False)], "open"), ([line(False), line(True, sentinel=True), "cut off \"goal_status\""], "held"), ([line(True, sentinel=True), line(True)], "done")):
            with open("%s/.claude/projects/x/%s.jsonl" % (tmp.name, SID), "w") as f:
                f.write("".join(lines))
            self.assertEqual(r.goal("claude", SID), ("ship it", state))

    def test_a_restart_right_after_a_check_is_not_skipped(self):
        r.store(r.SNAP, {"version": 3, "epoch": OLD, "full": 0, "mark": None, "agents": {"t1": entry()}})
        open(r.STATE + "/tick.stamp", "w").close()
        r.sh, r.epoch, r.revive, r.save = Fake({}), lambda: NEW, lambda: None, lambda *_: {"epoch": NEW}
        r.tick()
        self.assertEqual(r.load(r.RUN)["agents"]["t1"]["state"], "lost")

    def test_a_second_restart_keeps_agents_that_were_not_back_yet(self):
        self.begin(t1=entry())
        r.begin({"agents": {"t2": entry()}}, {"boot": "b3", "holders": ["h3"]})
        self.assertEqual(set(r.load(r.RUN)["agents"]), {"t1", "t2"})


if __name__ == "__main__":
    unittest.main()
