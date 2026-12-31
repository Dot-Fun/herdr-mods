// Agent Revive: brings agents back after a restart, and shows when a machine is safe to take down.
// ./hc-revive does the work and writes run.json; this view only reads that file. The status line runs the
// check of this Mac every two minutes. Other machines run their own timer, and are read only while the
// panel is open or while one of them is in a maintenance or a revive.

import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { exec, appHome, home, readTextFile, writeTextFile, theme, checking, machines, terminals, props, openOverlay, closeOverlay, shared, setShared, notify, playSound, run as command, window } from "herdr";

// The same path on every machine. Without HC_TERMINAL_ID: Herdr may have been started from an agent's terminal.
const tool = (verb, machine, timeout) => exec("sh", ["-c", `exec env -u HC_TERMINAL_ID ~/.local/bin/hc-revive ${verb}`], { on: machine, timeout });
const CHECK = 120000; // this Mac's save
const WATCH = 5000; // while something is under way
const DONE = ["ready", "back", "gone"];
const WORD = { asked: "tidying up", ready: "ready", gone: "ended", lost: "waiting for its turn", starting: "starting", told: "awake, checking in", back: "back", blocked: "needs you", failed: "did not come back" };
const key = (m) => m ?? "";

// One machine's files: null when the tool isn't there or the machine can't be reached.
async function read(machine) {
  const at = async (name) => {
    const dir = machine ? "" : `${home()}/`;
    try { return JSON.parse(await readTextFile(`${dir}.local/state/hc-revive/${name}`, { on: machine })); } catch { return null; }
  };
  const run = await at("run.json");
  if (run?.kind) return { run };
  const snap = await at("snapshot.json");
  return snap ? { saved: Object.values(snap.agents ?? {}).filter((a) => !a.gone).length } : null;
}

const tally = (run) => {
  const all = Object.values(run.agents);
  return { all: all.length, done: all.filter((a) => DONE.includes(a.state)).length, stuck: all.filter((a) => a.state === "blocked" || a.state === "failed").length };
};

export default class AgentRevive extends View {
  init(_props, cx) {
    this.seen = {}; // machine -> read()
    this.open = null; // machine whose agents are listed
    this.busy = {}; // machine -> the button that was pressed
    this.error = {};
    this.loading = new Set(); // machines being read
    this.panel = !!props()?.overlay;
    if (checking()) return;
    if (this.panel) this.refresh(machines().map((m) => m.name), cx);
    else {
      this.away = new Set(machines().filter((m) => m.layout !== "ready").map((m) => key(m.name)));
      cx.spawn(async (cx) => {
        await exec(`${appHome()}/mods/agent-revive/hc-revive`, ["install"]).catch(() => {});
        this.tick(cx);
      });
      cx.timer.every(CHECK, (cx) => this.tick(cx));
    }
    cx.timer.every(WATCH, (cx) => {
      if (this.panel) { if (window()?.visible) this.refresh(machines().map((m) => m.name), cx); return; }
      const watch = new Set(shared("revive.active") ?? []);
      // A machine that was away may have restarted: look at it once when it is back.
      for (const m of machines()) {
        if (m.layout !== "ready") this.away.add(key(m.name));
        else if (this.away.delete(key(m.name))) watch.add(key(m.name));
      }
      if (watch.size) this.refresh([...watch].map((m) => m || null), cx);
    });
  }

  tick(cx) {
    cx.spawn(async (cx) => {
      // A revive can take minutes, so show it while it runs.
      const work = tool("tick", null, 600000).catch(() => {});
      await Promise.race([work, cx.sleep(4000)]);
      await this.load([null], cx);
      await work;
      await this.load([null], cx);
    });
  }

  refresh(names, cx) {
    // Each machine on its own: one that is slow or away must not hold up the lights of the others.
    const up = new Set(machines().filter((m) => m.layout !== "unavailable").map((m) => key(m.name)));
    for (const m of names) {
      if (!up.has(key(m)) || this.loading.has(key(m))) continue;
      this.loading.add(key(m));
      cx.spawn(async (cx) => { try { await this.load([m], cx); } finally { this.loading.delete(key(m)); } });
    }
  }

  async load(names, cx) {
    let changed = false;
    await Promise.all(names.map(async (m) => {
      const fresh = await read(m);
      const was = this.seen[key(m)]; // after the wait: a button may have loaded it meanwhile
      const now = fresh ?? (was?.run ? was : null); // a machine that is down keeps its last lights
      if (JSON.stringify(now) === JSON.stringify(was)) return;
      this.seen[key(m)] = now;
      changed = true;
      if (!this.panel && was?.run && now?.run?.kind === was.run.kind && now.run.done && !was.run.done) await this.celebrate(now.run);
    }));
    if (!this.panel) {
      const active = Object.keys(this.seen).filter((m) => this.seen[m]?.run && (this.seen[m].run.kind === "drain" || !this.seen[m].run.done)).sort();
      const before = shared("revive.active") ?? [];
      const kept = before.filter((m) => !(m in this.seen)); // not read yet since the app started
      const next = [...new Set([...active, ...kept])].sort();
      if (JSON.stringify(next) !== JSON.stringify(before)) setShared("revive.active", next);
    }
    if (changed) cx.notify();
  }

  // The one moment that makes a sound: the last light turned green.
  async celebrate(run) {
    // Every Herdr window sees it. The first one to write this file is the one that speaks.
    const file = `${home()}/.local/state/hc-revive/cheered`, id = `${run.host} ${run.kind} ${run.at}`;
    try {
      const last = await readTextFile(file);
      if (last === id) return;
      await writeTextFile(file, id, last);
    } catch { return; }
    const { all } = tally(run);
    const took = Math.max(1, Math.round((run.done - run.at) / 60));
    if (run.kind === "drain") notify({ title: `All clear on ${run.host}`, body: `${all} agents tidied up. It is safe to restart.`, level: "success", timeout: 12000 });
    else notify({ title: `Everyone is back on ${run.host}`, body: `${all} agents online in ${took} min.`, level: "success", timeout: 12000 });
    playSound("done");
  }

  act(machine, verb, cx) {
    const m = key(machine);
    if (this.busy[m]) return;
    this.busy[m] = verb;
    this.error[m] = null;
    cx.notify();
    if (verb === "drain") setShared("revive.active", [...new Set([...(shared("revive.active") ?? []), m])].sort());
    cx.spawn(async (cx) => {
      const r = await tool(verb, machine, 300000).catch((e) => ({ code: 1, stderr: String(e) }));
      this.busy[m] = null;
      if (r.code) this.error[m] = (r.stderr || r.stdout || "it did not answer").trim().split("\n").pop();
      await this.load([machine], cx);
      cx.notify();
    });
  }

  // --- the line in the status bar

  line() {
    const runs = Object.values(this.seen).map((s) => s?.run).filter(Boolean);
    const run = runs.find((r) => !r.done) ?? runs.find((r) => r.kind === "drain") ?? runs.find((r) => Date.now() / 1000 - r.done < 600);
    if (!run) {
      const n = this.seen[""]?.saved;
      return [n == null ? "no agents saved" : `↻ ${n} agents saved`, "dim"];
    }
    const { all, done } = tally(run);
    if (run.done) return run.kind === "drain" ? [`● ${run.host}: safe to restart`, "ansi2"] : [`● ${run.host}: all ${all} back`, "ansi2"];
    return [`${run.host}: ${done}/${all} ${run.kind === "drain" ? "ready" : "back"}`, "working"];
  }

  status() {
    const t = theme();
    const [text, tone] = this.line();
    return h_flex().size_full().px(14).items_center().justify_end().bg(t.chrome).border_t(1).border_color(t.border).text_size(11.8)
      .child(div().id("revive-open").cursor_pointer().truncate().text_color(t[tone] ?? t.dim).hover((s) => s.text_color(t.foreground))
        .tooltip("Get a machine ready for a restart, and see who is back")
        .on_click(() => openOverlay({ mod: "agent-revive", kind: "window", key: "agent-revive", keep: true, width: 460, height: 440 })).child(text));
  }

  // --- the panel

  // The signature: one light for each agent. It turns green when that agent has reported.
  lights(run, t) {
    return h_flex().flex_wrap().gap(5).children(Object.entries(run.agents).map(([addr, a]) => {
      const tone = DONE.includes(a.state) ? t.ansi2 : a.state === "blocked" || a.state === "failed" ? t.blocked : t.working;
      const lit = DONE.includes(a.state);
      return div().id(`light-${run.host}-${addr}`).size(10).p(1).rounded(5).border_1().border_color(tone).tooltip(`${a.title}: ${WORD[a.state] ?? a.state}`)
        .child(div().id(`glow-${run.host}-${addr}`).size_full().rounded(4).bg(tone).opacity(lit ? 1 : 0).transition("opacity", { duration: 400 }));
    }));
  }

  machine(m, t) {
    const name = m.name, k = key(name), s = this.seen[k], run = s?.run;
    const label = run?.host ?? name ?? "This Mac";
    const n = run && tally(run);
    let text = m.layout === "unavailable" ? "offline" : !(k in this.seen) ? "looking…" : !s ? "not set up" : `${s.saved} agents saved`;
    if (run?.kind === "drain") text = run.done ? "All clear. Safe to restart." : `${n.done} of ${n.all} ready`;
    if (run?.kind === "revive") text = run.done ? `All ${n.all} are back` : `${n.done} of ${n.all} back`;
    if (n?.stuck) text += n.stuck === 1 ? ", 1 needs you" : `, ${n.stuck} need you`;
    if (run && m.layout === "unavailable") text = `Down. ${n.all} agents come back with it.`;
    const button = (id, title, verb, strong) => h_flex().id(`${id}-${k}`).h(26).px(11).items_center().rounded(7).border_1().text_size(12).cursor_pointer()
      .border_color(strong ? t.solid : t.input).bg(strong ? t.solid : t.raised).text_color(strong ? t.solid_foreground : t.foreground)
      .hover((s) => s.opacity(0.86)).on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click((_e, cx) => this.act(name, verb, cx)).child(title);
    let action = null;
    if (this.busy[k]) action = div().text_size(12).text_color(t.dim).child(this.busy[k] === "drain" ? "asking everyone…" : "one moment…");
    else if (m.layout === "unavailable") action = null;
    else if (run?.kind === "drain") action = button("cancel", "Call it off", "cancel", false);
    else if (run?.done) action = button("next", "Prepare to restart", "drain", false);
    else if (s && !run) action = button("drain", "Prepare to restart", "drain", false);
    const head = h_flex().items_center().gap(10)
      .child(v_flex().id(`machine-${k}`).flex_1().min_w(0).gap(2)
        .when(!!run, (d) => d.cursor_pointer().on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click((_e, cx) => { this.open = this.open === k ? null : k; cx.notify(); }))
        .child(div().text_size(13.5).font_semibold().text_color(s ? t.foreground : t.dim).truncate().child(label))
        .child(div().text_size(12).text_color(run?.done ? t.ansi2 : t.muted).child(text)))
      .when(!!action, (d) => d.child(action));
    const box = v_flex().flex_none().px(16).py(12).gap(10).border_b(1).border_color(t.border).child(head);
    if (this.error[k]) box.child(div().text_size(12).text_color(t.blocked).child(this.error[k]));
    if (run) box.child(this.lights(run, t));
    // Who holds it up shows by itself; a click on the machine lists everyone.
    if (run) box.children(this.rows(run, name, this.open === k, t));
    return box;
  }

  rows(run, machine, all, t) {
    const live = new Map(terminals().map((x) => [x.address, x.status]));
    return Object.entries(run.agents).flatMap(([addr, a]) => {
      const at = machine ? `${machine}/${addr}` : addr;
      // It heard the message and stopped, but never reported: worth a look.
      const quiet = (a.state === "asked" || a.state === "told") && ["idle", "done"].includes(live.get(at)) && Date.now() / 1000 - run.at > 60;
      // It was ready, and then a message or a person set it to work again.
      const again = run.kind === "drain" && a.state === "ready" && live.get(at) === "working" && Date.now() / 1000 - run.at > 60;
      const stuck = quiet || again || a.state === "blocked" || a.state === "failed";
      if (!all && !stuck) return [];
      return [h_flex().id(`row-${machine}-${addr}`).gap(8).items_center().text_size(12).cursor_pointer().hover((s) => s.opacity(0.8))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => command("agent.focus", { terminal: at }))
        .child(div().flex_1().min_w(0).truncate().text_color(t.foreground).child(a.title ?? addr))
        .child(div().flex_none().max_w(200).truncate().text_color(stuck ? t.blocked : t.dim).child(quiet ? "stopped, no answer" : again ? "ready, but working again" : (a.state === "failed" || a.state === "blocked") && a.note ? a.note : WORD[a.state] ?? a.state))];
    });
  }

  render() {
    if (!this.panel) return this.status();
    const t = theme();
    // Only machines that can revive, or could once they are back.
    const list = machines().filter((m) => this.seen[key(m.name)] !== null || m.name === null);
    const missing = machines().length - list.length;
    return v_flex().size_full().min_h(0).bg(t.popover).rounded(8)
      .child(h_flex().flex_none().h(44).px(16).items_center().border_b(1).border_color(t.border)
        .child(div().flex_1().text_size(14).font_semibold().text_color(t.foreground).child("Restart a machine"))
        .child(div().id("revive-close").px(6).cursor_pointer().text_color(t.dim).hover((s) => s.text_color(t.foreground))
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => closeOverlay(props().overlay)).child("✕")))
      .child(v_flex().id("revive-list").flex_1().min_h(0).overflow_y_scrollbar().children(list.map((m) => this.machine(m, t)))
        .when(missing > 0, (d) => d.child(div().px(16).py(10).text_size(11.5).text_color(t.dim).child(`${missing} more without Agent Revive`))));
  }
}
