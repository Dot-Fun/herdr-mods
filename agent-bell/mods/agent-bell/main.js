// Agent Bell: every agent that needs you, in one list, and the answers given from there.
// - The bell, a block in the layout: how many wait. It swings once for a new one, and rocks a little
//   when the pointer comes over it.
// - The list, a popup under it (props.part "list").
// What an agent asks is on its terminal as labels (requests.js). hooks/agent-bell puts it there, and types
// or hands over the answer. What has no buttons opens as Herdr's peek: the agent's own terminal.

import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex, InputState, Input } from "gpui-base";
import { exec, appHome, theme, checking, terminals, agents, panes, props, openOverlay, closeOverlay, shared, settings, window, run } from "herdr";
import { requests, waiting, ago, machineOf } from "./requests.js";

const WIDTH = 430, HEIGHT = 620, GAP = 8;
const SWING = ["bell-1", "bell-2", "bell-3", "bell"], SWING_MS = 110;
// A soft push that dies out: the degrees are in the names of the pictures.
const ROCK = ["right-3", "right-6", "right-9", "right-9", "right-6", "bell", "left-3", "left-6", "left-6", "left-3", "bell", "right-3", "right-3", "bell"], ROCK_MS = 45;
const SENT_MS = 1600; // an answered row stays this long, to show what was sent
const STUCK_MS = 6000; // still asking this long after the answer: point to the terminal
const SLEEPER = "data/pokemon-agents/sprites/0143/sleep.gif"; // from the pokemon-agents mod, when it is there

const rows = () => {
  const since = new Map(agents().map((a) => [a.address, a.since]));
  return requests(terminals(), { since, hidden: shared("machines.hidden") ?? [] });
};
// Without HC_TERMINAL_ID: Herdr may have been started from an agent's terminal, which then seems to be the sender.
const plain = (...args) => exec("env", ["-u", "HC_TERMINAL_ID", ...args], { timeout: 90000 });
const label = (address, ...pairs) => exec("hc", ["label", address, ...pairs]).catch(() => {});
const see = (r) => label(r.address, `bell.seen=${r.at}`);

async function ok(work) {
  const r = await work;
  if (r.code) throw new Error((r.stderr || r.stdout || "it did not answer").trim().split("\n").pop());
}

// The Pokémon the agent has in the sidebar, if the pokemon-agents mod is there. Else the program's icon.
function face(r, happy, t) {
  const agent = agents().find((a) => a.address === r.address);
  const id = agent && shared("pokemon-agents")?.panes?.[agent.pane];
  const have = id && shared("pokemon-agents.portraits")?.[id];
  if (Array.isArray(have) && have.length) {
    const want = happy ? "Happy" : "Worried";
    const mood = have.includes(want) ? want : have.includes("Normal") ? "Normal" : have[0];
    return image(`data/pokemon-agents/portraits/${String(id).padStart(4, "0")}/${mood}.png`).size(36).rounded(8).flex_none();
  }
  const p = agent?.program ?? terminals().find((x) => x.address === r.address)?.program;
  const box = h_flex().size(36).rounded(8).flex_none().items_center().justify_center().bg(t.raised);
  return p?.icon ? box.child(p.tint ? svg(p.icon).size(18).text_color(t.foreground) : image(p.icon).size(18)) : box;
}

export default class AgentBell extends View {
  init(_props, cx) {
    this.list = props()?.part === "list";
    this.known = null; // the requests the bell has rung for
    this.icon = "bell";
    this.rested = new Set(); // what was said by an agent that has stopped since
    this.here = undefined; // the terminal the person is in
    this.step = {}; // request -> the question shown
    this.picked = {}; // request -> the answers so far
    this.field = null; // the question or reply that the one text field is for now
    this.typed = null; // the one its text was typed for
    this.sent = {}; // request -> { text, at, row, error }
    this.open = undefined; // the request whose answers show
    if (checking()) return;
    if (!this.list) cx.spawn((cx) => this.play(cx));
    if (this.list) {
      this.input = InputState.new({ placeholder: "Type an answer" });
      this.input.on("change", () => { if (this.input.value()) this.typed = this.field?.id; });
      this.input.on("submit", (_e, cx) => this.type(cx));
      this.handle = cx.focus_handle();
      this.handle.focus();
      cx.timer.every(30000, (cx) => { if (window()?.visible) cx.notify(); }); // "4 min ago"
      if (shared("pokemon-agents.icons")) cx.spawn(async (cx) => {
        this.sleeper = !(await exec("test", ["-f", `${appHome()}/${SLEEPER}`])).code;
        cx.notify();
      });
    }
  }

  // --- the bell

  // Runs when something Herdr knows has changed.
  watch(all, cx) {
    // By agent: a stop and the question that explains it arrive one after the other, and leave so too.
    const keys = waiting(all).map((r) => (r.kind === "said" ? r.key : r.address));
    if (this.known && keys.some((k) => !this.known.has(k))) this.swing(SWING, SWING_MS);
    this.known = new Set(keys);
    // Seen: the person goes to the agent after it spoke, or answers it there, so that it works again.
    const here = panes().find((p) => p.focused)?.terminal ?? null;
    const came = this.here !== undefined && here !== this.here;
    this.here = here;
    for (const r of waiting(all)) {
      if (r.kind !== "said") continue;
      if (r.status !== "working") this.rested.add(r.key);
      if ((came && r.address === here) || (r.status === "working" && this.rested.has(r.key))) see(r);
    }
  }

  swing(icons, ms) {
    this.next = { icons, ms };
    this.wake?.();
  }

  // One redraw for each picture, then still. A new swing takes over from the one before.
  // It runs from init: a task that starts while the bell is drawn ends at its first wait.
  async play(cx) {
    for (;;) {
      while (!this.next) await new Promise((go) => { this.wake = go; });
      const { icons, ms } = this.next;
      this.next = null;
      this.swinging = true;
      for (const icon of icons) {
        if (this.next) break;
        this.icon = icon;
        cx.notify();
        await cx.sleep(ms);
      }
      this.swinging = false;
    }
  }

  show() {
    const z = settings().zoom || 1, view = globalThis.window.viewport_size();
    const w = Math.min(WIDTH, view.width / z - 2 * GAP), h = Math.min(HEIGHT, view.height / z - 60);
    openOverlay({ mod: "agent-bell", kind: "popup", props: { part: "list", height: h }, width: w, height: h, at: { x: view.width - (w + GAP) * z, y: 42 * z } });
  }

  bell(cx) {
    const t = theme(), all = rows(), n = waiting(all).length;
    if (!checking()) this.watch(all, cx);
    return h_flex().size_full().items_center().justify_center().bg(t.chrome).when(Boolean(props()?.line), (d) => d.border_b(1).border_color(t.border))
      .child(h_flex().id("agent-bell").h(26).px(7).gap(5).items_center().rounded(6).cursor_pointer().text_color(n ? t.foreground : t.muted)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip(n ? `${n} ${n === 1 ? "agent needs" : "agents need"} you` : "Nobody needs you")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(() => this.show())
        .on_hover((over) => { if (over && !this.swinging && !this.next) this.swing(ROCK, ROCK_MS); })
        .child(svg(`mods/agent-bell/${this.icon}.svg`).size(16))
        .when(n > 0, (d) => d.child(h_flex().h(17).min_w(17).px(4).rounded(9).items_center().justify_center().bg(t.blocked).text_color(t.chrome).text_size(11).font_semibold().child(String(n)))));
  }

  // --- the list

  close() { closeOverlay(props().overlay); }

  go(r) {
    if (r.kind === "said" && !r.seen) see(r);
    this.close();
    run("agent.focus", { terminal: r.address });
  }

  // The agent's own terminal, over the tab: any prompt can be answered there.
  peek(r) {
    this.close();
    run("terminal.peek", { terminal: r.address });
  }

  send(r, text, work, cx) {
    const sent = (this.sent[r.key] = { text, row: r, at: Date.now() });
    cx.notify();
    cx.spawn(async (cx) => {
      try { await ok(work()); } catch (e) { sent.error = String(e.message ?? e); cx.notify(); return; }
      await cx.sleep(SENT_MS);
      sent.over = true;
      if (this.open === r.key) this.open = undefined;
      cx.notify();
      await cx.sleep(STUCK_MS);
      if (rows().some((x) => x.key === r.key && !x.seen)) { sent.error = "it still asks"; cx.notify(); }
    });
  }

  reply(r, text, cx) {
    this.send(r, text, async () => {
      const sent = await plain("hc", "send", r.address, "--", text);
      if (!sent.code) await see(r);
      return sent;
    }, cx);
  }

  // The answers so far, and the next question. One question alone is sent at once.
  pick(r, n, answer, cx) {
    const picked = (this.picked[r.key] ??= {});
    picked[n] = answer;
    if (r.ask.questions.length === 1) return this.finish(r, cx);
    const next = r.left.find((i) => i > n);
    this.step[r.key] = next ?? r.ask.questions.length;
    cx.notify();
  }

  finish(r, cx) {
    const picked = this.picked[r.key] ?? {};
    // Questions that were answered in the terminal are skipped there, but each needs an entry.
    const answers = r.ask.questions.map((q, n) => picked[n] ?? [q.options[0].label]);
    this.send(r, r.left.map((n) => picked[n].join(" and ")).join(", "),
      () => plain("python3", `${appHome()}/mods/agent-bell/hooks/agent-bell`, "answer", r.address, JSON.stringify({ id: r.ask.id, answers })), cx);
  }

  button(id, text, t, action, strong = false) {
    return h_flex().id(id).h(26).px(11).flex_none().items_center().rounded(7).border_1().text_size(12).cursor_pointer()
      .border_color(strong ? t.solid : t.input).bg(strong ? t.solid : t.raised).text_color(strong ? t.solid_foreground : t.foreground)
      .hover((s) => s.opacity(0.86)).on_click((_e, cx) => { cx.stop_propagation(); action(cx); }).child(text);
  }

  // The agent may move on while the person types, and the field then belongs to another one.
  // Text goes only to the question it was typed for.
  type(cx) {
    const text = this.input.value().trim(), mine = this.typed === this.field?.id;
    this.input.set_value("");
    if (text && mine) this.field.submit(text, cx);
  }

  line(id, t, submit) {
    this.field = { id, submit };
    return h_flex().gap(6).items_center()
      .child(div().id("agent-bell-field").flex_1().min_w(0).on_click((_e, cx) => cx.stop_propagation())
        .child(Input.new(this.input).h(28).px(9).rounded(7).border_1().border_color(t.input).bg(t.background).text_size(12.5).text_color(t.foreground)))
      .child(this.button("agent-bell-send", "Send", t, (cx) => this.type(cx)));
  }

  answers(r, t) {
    const qs = r.ask.questions, many = qs.length > 1;
    const at = this.step[r.key] ?? r.left[0], q = qs[at], picked = this.picked[r.key] ?? {};
    const box = v_flex().gap(6);
    if (many) {
      box.child(h_flex().flex_wrap().gap(4).children(qs.map((x, n) => {
        const done = !r.left.includes(n) || picked[n], on = n === at;
        return div().id(`step-${r.key}-${n}`).px(8).py(2).rounded(9).text_size(11.5).cursor_pointer().bg(on ? t.accent : t.raised).text_color(on ? t.accent_foreground : t.muted)
          .on_click((_e, cx) => { cx.stop_propagation(); if (r.left.includes(n)) { this.step[r.key] = n; cx.notify(); } })
          .child(`${done ? "✓ " : ""}${x.head ?? n + 1}`);
      })));
    }
    if (!q) {
      const ready = r.left.every((n) => picked[n]);
      return box.children(r.left.map((n) => div().text_size(12.5).text_color(t.muted).child(`${qs[n].text} `).child(div().text_color(t.foreground).child(picked[n]?.join(", ") ?? "no answer yet"))))
        .child(h_flex().child(this.button(`all-${r.key}`, "Send answers", t, (cx) => ready && this.finish(r, cx), true).when(!ready, (d) => d.opacity(0.5))));
    }
    if (q.code) box.child(div().p(8).rounded(7).bg(t.background).font_family("monospace").text_size(12).text_color(t.foreground).child(q.code));
    const ticked = picked[at] ?? [];
    box.children(q.options.map((o, i) => {
      const on = ticked.includes(o.label);
      return h_flex().id(`opt-${r.key}-${at}-${i}`).px(10).py(6).gap(9).items_start().rounded(8).border_1().cursor_pointer()
        .border_color(on ? t.accent : t.input).bg(on ? t.selected : t.raised).hover((s) => s.border_color(t.accent))
        .on_click((_e, cx) => {
          cx.stop_propagation();
          if (!q.multi) return this.pick(r, at, [o.label], cx);
          (this.picked[r.key] ??= {})[at] = on ? ticked.filter((x) => x !== o.label) : [...ticked, o.label];
          cx.notify();
        })
        .when(q.multi, (d) => d.child(h_flex().size(15).mt(1).flex_none().items_center().justify_center().rounded(4).border_1().border_color(on ? t.accent : t.dim).bg(on ? t.accent : t.raised)
          .text_size(10).text_color(t.accent_foreground).child(on ? "✓" : "")))
        .child(v_flex().flex_1().min_w(0).child(div().text_size(12.8).font_medium().text_color(t.foreground).child(o.label))
          .when(Boolean(o.detail), (d) => d.child(div().text_size(12).text_color(t.muted).child(o.detail))));
    }));
    if (q.multi) {
      // In the order of the options, whatever order they were ticked in.
      const inOrder = q.options.map((o) => o.label).filter((l) => ticked.includes(l));
      box.child(h_flex().child(this.button(`next-${r.key}`, many ? "Next" : "Send", t, (cx) => inOrder.length && this.pick(r, at, inOrder, cx), true).when(!inOrder.length, (d) => d.opacity(0.5))));
    } else if (q.other) box.child(this.line(`${r.key} ${at}`, t, (text, cx) => this.pick(r, at, [text], cx)));
    return box;
  }

  row(r, t) {
    const sent = this.sent[r.key], open = this.open === r.key;
    const q = r.ask?.questions[this.step[r.key] ?? r.left[0]];
    const text = r.kind === "ask" && !sent ? (q?.text ?? "Ready to send?") : r.text;
    const toggle = (name) => h_flex().child(this.button(`open-${r.key}`, name, t, (cx) => { this.open = r.key; cx.notify(); }));
    let more = null;
    if (sent?.error) {
      more = v_flex().gap(6).child(div().text_size(12).text_color(t.blocked).child(`That did not work: ${sent.error}.`)).child(h_flex().child(this.button(`peek-${r.key}`, "Answer in its terminal", t, () => this.peek(r), true)));
    } else if (sent) more = div().text_size(12.5).text_color(t.ansi2).child(`✓ Sent: ${sent.text}`);
    else if (r.seen) more = null;
    else if (r.kind === "blocked") more = h_flex().child(this.button(`peek-${r.key}`, "Answer in its terminal", t, () => this.peek(r)));
    else if (r.kind === "said") more = open ? this.line(r.key, t, (x, cx) => this.reply(r, x, cx)) : toggle("Reply");
    else more = open ? this.answers(r, t) : toggle(r.left.length > 1 ? `Answer ${r.left.length} questions` : "Answer");
    const putAway = !sent && !r.seen && (r.kind === "said" || r.ask?.async);
    return h_flex().id(`row-${r.key}`).relative().items_start().gap(11).px(9).py(10).rounded(9).cursor_pointer().hover((s) => s.bg(t.hover))
      .on_click(() => this.go(r))
      .child(face(r, r.seen || (sent && !sent.error), t))
      .child(v_flex().flex_1().min_w(0).gap(3)
        .child(h_flex().gap(7).items_center().text_size(12)
          .child(div().min_w(0).truncate().font_semibold().text_color(r.seen ? t.muted : t.foreground).child(r.label))
          .child(div().flex_none().text_color(t.dim).child(r.address))
          .child(div().flex_1())
          .child(div().flex_none().text_color(t.dim).child(ago(r.at))))
        .child(div().text_size(13).text_color(r.seen ? t.muted : t.foreground).child(text))
        .when(Boolean(more), (d) => d.child(div().pt(4).child(more))))
      .when(putAway, (d) => d.child(div().id(`seen-${r.key}`).flex_none().size(22).rounded(6).flex().items_center().justify_center().text_color(t.dim)
        .hover((s) => s.bg(t.selected).text_color(t.ansi2)).tooltip("Mark seen").on_click((_e, cx) => { cx.stop_propagation(); see(r); }).child("✓")));
  }

  quiet(t) {
    return v_flex().items_center().gap(6).py(26)
      .child(this.sleeper ? image(SLEEPER).w(100).h(60) : svg("mods/agent-bell/bell.svg").size(28).text_color(t.dim))
      .child(div().pt(6).text_size(14).font_semibold().text_color(t.foreground).child("All quiet"))
      .child(div().text_size(12.5).text_color(t.muted).child("Nobody needs you."));
  }

  popup(cx) {
    const before = this.field?.id;
    this.field = null;
    const t = theme(), all = rows(), now = new Set(all.map((r) => r.key));
    // What was just answered stays a moment, although the agent has gone on.
    const ghosts = Object.values(this.sent).filter((s) => !s.over && !s.error && !now.has(s.row.key)).map((s) => s.row);
    const just = new Set(ghosts.map((r) => r.address));
    const wait = [...waiting(all).filter((r) => !just.has(r.address) && (!this.sent[r.key]?.over || this.sent[r.key].error)), ...ghosts].sort((a, b) => (b.at ?? Infinity) - (a.at ?? Infinity));
    const earlier = all.filter((r) => r.seen), said = wait.filter((r) => r.kind === "said" && !this.sent[r.key]);
    // The first question is open from the start.
    if (this.open === undefined || !wait.some((r) => r.key === this.open)) this.open = wait.find((r) => r.kind === "ask" && !this.sent[r.key])?.key;
    const list = v_flex().id("agent-bell-list").w_full().max_h(props().height).min_h(0).bg(t.popover).text_color(t.foreground)
      .when(Boolean(this.handle), (d) => d.track_focus(this.handle))
      .child(h_flex().flex_none().h(40).px(14).items_center()
        .child(div().flex_1().text_size(13.5).font_semibold().child(wait.length ? "Waiting for you" : "Requests"))
        .when(said.length > 1, (d) => d.child(div().id("seen-all").text_size(12).text_color(t.muted).cursor_pointer().hover((s) => s.text_color(t.foreground)).on_click(() => said.forEach(see)).child("Mark all seen"))))
      .child(v_flex().id("agent-bell-rows").flex_1().min_h(0).px(6).pb(8).overflow_y_scrollbar()
        .children(wait.length ? wait.map((r) => this.row(r, t)) : [this.quiet(t)])
        .when(earlier.length > 0, (d) => d.child(div().px(9).pt(10).pb(2).text_size(11.5).text_color(t.dim).child("Earlier")).children(earlier.map((r) => this.row(r, t)))));
    if (this.typed && this.field?.id !== before && this.typed !== this.field?.id) cx.spawn(async () => { this.typed = null; this.input.set_value(""); });
    return list;
  }

  render(cx) { return this.list ? this.popup(cx) : this.bell(cx); }
}
