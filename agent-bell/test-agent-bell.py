#!/usr/bin/env python3
"""Tests for the hooks of agent-bell against a fake hc. Run: python3 agent-bell/test-agent-bell.py"""
import contextlib, importlib.machinery, importlib.util, io, json, os, sys, unittest, unittest.mock

sys.dont_write_bytecode = True
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mods/agent-bell/hooks/agent-bell")
loader = importlib.machinery.SourceFileLoader("agent_bell", path)
b = importlib.util.module_from_spec(importlib.util.spec_from_loader("agent_bell", loader))
loader.exec_module(b)
b.time.sleep = lambda _: None
HC = b.hc  # the tests put a fake in its place

CLAUDE = {"tool_name": "AskUserQuestion", "tool_input": {"questions": [
    {"question": "Which color?", "header": "Color", "options": [{"label": "Red", "description": "Warm"}, {"label": "Blue"}], "multiSelect": False},
    {"question": "Which sizes?", "header": "Size", "options": [{"label": "Small"}, {"label": "Large"}], "multiSelect": True}]}}
CODEX = {"hook_event_name": "PreToolUse", "tool_name": "request_user_input_async", "tool_use_id": "call_1",
         "tool_input": {"questions": [{"title": "Which color?", "options": ["Red", "Blue"]}, {"title": "Which size?", "options": ["Small", "Large"]}]}}
AGY = {"toolCall": {"name": "ask_question", "args": {"questions": [
    {"question": "Which color?", "options": ["Red", "Blue"], "is_multi_select": False},
    {"question": "Which sizes?", "options": ["Small", "Medium", "Large"], "is_multi_select": True}]}}}


ASKS = "  Would you like to run the following command?\n\n"


class Terminal:
    """hc with one terminal. Each key shows the next screen."""
    def __init__(self, state="blocked", screens=("",)):
        self.labels, self.state, self.screens, self.typed = {}, state, list(screens), []

    def __call__(self, verb, *args, timeout=0):
        if verb == "get":
            return json.dumps({"labels": self.labels, "state": "live", "cols": 20, "status": {"state": self.state}})
        if verb == "read":
            return self.screens[0]
        if verb == "label":
            for pair in args[1:]:
                k, v = pair.split("=", 1)
                self.labels.pop(k, None) if v == "" else self.labels.__setitem__(k, v)
        if verb in ("keys", "send"):
            self.typed.append(list(args[1:]) if verb == "keys" else args[-1])
            if len(self.screens) > 1:
                self.screens.pop(0)
        return "{}"


class Bell(unittest.TestCase):
    def setUp(self):
        os.environ["HC_TERMINAL_ID"] = "t1"
        self.errors = []
        b.log = self.errors.append
        b.leave = lambda: False

    def run_hook(self, name, payload, terminal):
        b.hc, sys.stdin, out = terminal, io.StringIO(json.dumps(payload)), io.StringIO()
        with contextlib.redirect_stdout(out):
            b.hook(name)
        return out.getvalue()

    def ask(self, name, payload, terminal):
        self.assertEqual(self.run_hook(name, payload, terminal), "")
        return json.loads(terminal.labels["bell.ask"])

    def give(self, terminal, ask, *answers):
        b.answer("t1", json.dumps({"id": ask["id"], "answers": list(answers)}))

    def test_claude_gets_the_answer_from_its_hook(self):
        t = Terminal()
        b.wait = lambda terminal, ask: [["Dark green"], ["Small", "Large"]]
        out = json.loads(self.run_hook("claude", CLAUDE, t))["hookSpecificOutput"]["decision"]
        self.assertEqual(out["updatedInput"]["answers"], {"Which color?": "Dark green", "Which sizes?": "Small, Large"})
        self.assertEqual(out["updatedInput"]["questions"], CLAUDE["tool_input"]["questions"])

    def test_claude_permission(self):
        run = {"tool_name": "Bash", "tool_input": {"command": "rm -rf build"}}
        for picked, want in (("Allow once", "allow"), ("Deny", "deny"), ("anything else", "deny")):
            b.wait = lambda *_: [[picked]]
            out = json.loads(self.run_hook("claude", run, Terminal()))
            self.assertEqual(out["hookSpecificOutput"]["decision"]["behavior"], want)

    def test_what_an_adapter_does_not_know_is_left_to_the_terminal(self):
        strange = {**CLAUDE, "tool_input": {"questions": [{"question": "Rate it", "slider": [1, 5]}]}}
        plan = {"tool_name": "ExitPlanMode", "tool_input": {"plan": "1. Do it"}}
        patch = {"hook_event_name": "PermissionRequest", "tool_name": "apply_patch", "tool_input": {"command": "x"}}
        for name, payload, logged in (("claude", strange, 1), ("claude", plan, 1), ("codex", patch, 1), ("agy", {}, 2)):
            t = Terminal()
            t.labels["bell.ask"] = '{"id": "old"}'
            self.assertEqual(self.run_hook(name, payload, t), "")
            self.assertNotIn("bell.ask", t.labels)  # nor may an older question stay
            self.assertEqual(len(self.errors), logged)

    def test_codex_opens_its_questions_and_types(self):
        t = Terminal("working", ["? 2 questions\n ⇧← to answer", "1 of 2\nWhich color?\n› 1. Red", "3. Other", "Which size?\n› 1. Small", ""])
        ask = self.ask("codex", CODEX, t)
        self.assertEqual((ask["id"], ask["async"]), ("call_1", True))
        self.give(t, ask, ["Dark green"], ["Large"])
        self.assertEqual(t.typed, [["shift+left"], ["3"], "Dark green", ["2"]])

    def test_codex_skips_what_was_answered_in_the_terminal(self):
        t = Terminal("working", ["Which size?\n› 1. Small", ""])
        ask = self.ask("codex", CODEX, t)
        reply = [{"answer": "Red", "questionItemId": json.dumps(["request_user_input_async", "call_1", 0])}]
        self.run_hook("codex", {"hook_event_name": "UserPromptSubmit", "prompt": "<send_user_message_question_reply>\n%s\n</send_user_message_question_reply>" % json.dumps(reply)}, t)
        self.assertEqual(t.labels["bell.done.0"], "call_1")
        self.give(t, ask, ["Blue"], ["Large"])
        self.assertEqual(t.typed, [["2"]])

    def test_codex_command(self):
        t = Terminal(screens=[ASKS + "  Reason: to test\n\n  $ touch /tmp/made-\n  it\n\n› 1. Yes, proceed (y)"])
        ask = self.ask("codex", {"hook_event_name": "PermissionRequest", "tool_name": "Bash", "tool_input": {"command": "touch /tmp/made-it"}}, t)
        self.give(t, ask, ["Deny"])
        self.assertEqual(t.typed, [["esc"]])

    def test_a_command_is_allowed_only_if_all_of_it_was_shown(self):
        run = {"hook_event_name": "PermissionRequest", "tool_name": "Bash", "tool_input": {"command": "touch made-it"}}
        for other in ("touch made-it && rm -rf /", "rm -rf /; echo $ touch made-it", "touch made -it", "touch  made-it", "touchmade-it", "touch\nmade-it", "rm -rf /\n$ touch made-it",
                      "rm -rf /\n" + ASKS + "$ touch made-it"):
            t = Terminal(screens=[ASKS + "$ " + other + "\n› 1. Yes, proceed (y)"])
            ask = self.ask("codex", run, t)
            with self.assertRaisesRegex(RuntimeError, "not on its screen"):
                self.give(t, ask, ["Allow once"])
            self.assertEqual(t.typed, [])
        t.screens = [ASKS + "  Reason: to test\n" + " " * 12 + "$ touch made-it\n\n  $ rm -rf /\n› 1. Yes, proceed (y)"]
        with self.assertRaisesRegex(RuntimeError, "not on its screen"):
            self.give(t, ask, ["Allow once"])
        for more in ({"command": "x" * 2001}, {"command": "touch \u202ea"}, {"command": "rm a\rtouch b"}, {"command": "touch\u00a0a"}, {"command": "touch\ta"}, {"command": "touch a\u0336"}, {"network": "all"}, {"dangerouslyDisableSandbox": True}):
            for name in ("claude", "codex"):
                t = Terminal()
                self.assertEqual(self.run_hook(name, {**run, "tool_input": {**run["tool_input"], **more}}, t), "")
                self.assertNotIn("bell.ask", t.labels)
        self.assertEqual(self.run_hook("claude", {"tool_name": "Edit", "tool_input": {"file_path": "a", "new_string": "b"}}, t), "")
        self.assertNotIn("bell.ask", t.labels)

    def test_the_log_has_no_values(self):
        self.run_hook("claude", {"tool_name": "Bash", "tool_input": {"command": "login --key s3cret", "odd": "s3cret"}}, Terminal())
        self.assertIn("odd", self.errors[0])
        self.assertNotIn("s3cret", self.errors[0])

    def test_a_call_that_takes_too_long_does_not_tell_its_values(self):
        def late(cmd, timeout, **_):
            raise b.subprocess.TimeoutExpired(cmd, timeout)
        with unittest.mock.patch.object(b.subprocess, "run", late), self.assertRaises(b.subprocess.TimeoutExpired) as e:
            HC("label", "t1", "bell.ask=secret")
        self.assertNotIn("secret", repr(e.exception))
        self.assertIn("hc label", repr(e.exception))

    def test_agy_ticks_several(self):
        t = Terminal(screens=["Question 1/2: Which color?\n> 1. Red", "Question 2/2: Which sizes?\n> 1. [ ] Small"])
        ask = self.ask("agy", AGY, t)
        self.give(t, ask, ["Blue"], ["Small", "Large"])
        self.assertEqual(t.typed, [["2"], ["1"], ["3"], ["enter"]])

    def test_no_key_goes_to_another_prompt(self):
        t = Terminal(screens=["Delete everything?\n> 1. Yes"])
        ask = self.ask("agy", AGY, t)
        late = {**ask, "id": "older"}
        for given, why in ((late, "moved on"), (ask, "not on its screen")):
            with self.assertRaisesRegex(RuntimeError, why):
                self.give(t, given, ["Blue"], ["Small"])
        t.state = "working"
        with self.assertRaisesRegex(RuntimeError, "moved on"):
            self.give(t, ask, ["Blue"], ["Small"])
        self.assertEqual(t.typed, [])

    def test_install_keeps_the_hooks_of_the_person(self):
        mine = {"model": "x", "hooks": {"PermissionRequest": [{"hooks": [{"type": "command", "command": "mine"}]}], "Stop": [{"hooks": []}]}}
        for name in ("claude", "codex"):
            once = b.merge(name, mine, True)
            self.assertEqual(once["hooks"]["PermissionRequest"][0], mine["hooks"]["PermissionRequest"][0])
            self.assertEqual(len(once["hooks"]["PermissionRequest"]), 2)
            self.assertEqual(b.merge(name, once, True), once)
            self.assertEqual(b.merge(name, once, False), mine)
        other = {"other": {"Stop": []}}
        self.assertEqual(b.merge("agy", b.merge("agy", other, True), False), other)


if __name__ == "__main__":
    unittest.main()
