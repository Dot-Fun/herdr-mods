// A floating agent window that works like a macOS window. tabs-dnd opens one in place of Herdr's peek.
// This mod is every part of it but the terminal (windows.js in tabs-dnd opens it). Props: { terminal, part }:
// - "bar", the title bar: close, minimize and zoom, who the agent is, how it's doing, then Go to (its
//   pane) or Keep (a helper without a pane gets a tab). keepSpace is from Herdr's peek mod.
// - "left", "right", "bottom": strips to resize it by. The bar has the ones at the top.
// - "outline": what the window will be, over everything, while you drag an edge.
// Still on purpose: a redraw of any mod redraws the whole window, so nothing here animates by itself.

import { View, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, run, theme, props, shared, setShared, openOverlay, closeOverlay, focused, settings, checking } from "herdr";
import { resize } from "./resize.js";

const WORDS = { working: "working", blocked: "needs you", done: "finished", idle: "idle" };
const BAR = 38, EDGE = 5, LINE = 1; // as in tabs-dnd/windows.js
const open = () => shared("agent-window.open") ?? {};
const LIGHTS = { close: ["#ff5f57", "×"], small: ["#febc2e", "−"], zoom: ["#28c840", "+"] };
const CURSOR = { n: "ns", s: "ns", e: "ew", w: "ew", ne: "nesw", sw: "nesw", nw: "nwse", se: "nwse" };
const FACE = { working: "Determined", blocked: "Worried", done: "Happy" };

// The Pokémon the agent has in the sidebar, if the pokemon-agents mod is there, with the face for
// its status. Else the program's icon.
function face(pane, status, program, t) {
  const id = pane && shared("pokemon-agents")?.panes?.[pane];
  const have = id && shared("pokemon-agents.portraits")?.[id];
  if (Array.isArray(have) && have.length) {
    const want = FACE[status] ?? "Normal";
    const mood = have.includes(want) ? want : have.includes("Normal") ? "Normal" : have[0];
    return image(`data/pokemon-agents/portraits/${String(id).padStart(4, "0")}/${mood}.png`).size(26).rounded(6).flex_none();
  }
  if (!program?.icon) return null;
  return program.tint ? svg(program.icon).size(14).flex_none().text_color(t.foreground) : image(program.icon).size(14).flex_none();
}

// Where a terminal without a pane would go: the shown space if it's on the same machine, else its
// nearest ancestor's, else the first one there.
function keepSpace(machine, parent, all) {
  const there = spaces().filter((s) => (s.machine ?? null) === machine);
  const shown = there.find((s) => s.active);
  if (shown || there.length < 2) return shown ?? there[0];
  const seen = new Set();
  const ps = panes();
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    const tab = ps.find((p) => p.terminal === parent)?.tab;
    const space = there.find((s) => s.tabs.some((c) => c.id === tab));
    if (space) return space;
    parent = all.find((x) => x.address === parent)?.parent;
  }
  return there[0];
}

export default class AgentWindow extends View {
  // tabs-dnd must know which windows are open, to tell a click in one from a new peek.
  init() {
    const { terminal, part, overlay, frame, back, small } = props() ?? {};
    if (terminal && part === "bar" && !checking()) setShared("agent-window.open", { ...open(), [terminal]: { terminal, overlay, frame, back, small, touched: Date.now() } });
    Object.assign(this, { terminal, overlay, part });
  }

  async close() {
    const { [this.terminal]: was, ...rest } = open();
    if (this.part === "bar" && was?.overlay === this.overlay) setShared("agent-window.open", rest);
  }

  // Where the window is now, from the box of the part that was pressed: Herdr does not say where it was dropped.
  frame(b) {
    const { w, h } = open()[this.terminal]?.frame ?? props().frame, z = settings().zoom || 1;
    const x = this.part === "right" ? b.x + b.width + LINE - w : b.x - LINE;
    const y = this.part === "bar" ? b.y - LINE : this.part === "bottom" ? b.y + b.height + LINE - h : b.y - LINE - BAR * z;
    return { x, y, w, h };
  }

  swap(frame, more) {
    setShared("agent-window.want", { terminal: this.terminal, frame, old: this.overlay, ...more });
  }

  note(change) {
    const all = open();
    if (all[this.terminal]) setShared("agent-window.open", { ...all, [this.terminal]: { ...all[this.terminal], ...change } });
  }

  // Double-click on the bar, or the green button: as large as it goes, then back.
  zoomed(frame) {
    const back = open()[this.terminal]?.back;
    this.swap(back, { back: back ? null : frame });
  }

  // A place to take the window by. The part around it knows where the window is, so the press goes on to it.
  grip(edge, place) {
    return place(div().absolute())[`cursor_${CURSOR[edge]}_resize`]().id(`grip-${edge}`).on_mouse_down("left", () => { this.edge = edge; });
  }

  // For the part itself: a press on a grip starts a resize. True when it did.
  pull(e, cx) {
    const edge = this.edge;
    this.edge = null;
    if (!edge) return false;
    cx.stop_propagation(); // or Herdr moves the window
    openOverlay({ mod: "agent-window", kind: "popup", frame: "none", at: { x: 0, y: 0 }, width: 1, height: 1,
      props: { part: "outline", terminal: this.terminal, old: this.overlay, frame: this.frame(e.bounds), from: e.position, edge } });
    return true;
  }

  strip(t) {
    const long = 14, el = div().id(`strip-${this.part}`).relative().size_full().bg(t.background).on_mouse_down("left", (e, cx) => this.pull(e, cx));
    if (this.part === "bottom") return el
      .child(this.grip("s", (d) => d.top(0).bottom(0).left(long).right(long)))
      .child(this.grip("sw", (d) => d.top(0).bottom(0).left(0).w(long))).child(this.grip("se", (d) => d.top(0).bottom(0).right(0).w(long)));
    const side = this.part === "left" ? "w" : "e";
    return el.child(this.grip(side, (d) => d.left(0).right(0).top(0).bottom(long))).child(this.grip(`s${side}`, (d) => d.left(0).right(0).bottom(0).h(long)));
  }

  outline(t) {
    const { terminal, old, frame, from, edge, overlay } = props(), z = settings().zoom || 1, now = this.now, at = this.at;
    const end = (keep) => {
      if (this.ended) return;
      this.ended = true;
      if (keep && this.now) {
        setShared("agent-window.frame", this.now);
        setShared("agent-window.want", { terminal, frame: this.now, old });
      }
      closeOverlay(overlay);
    };
    // The popup is only as tall as its content, so it gets the height of Herdr's window.
    return div().id("outline").relative().w_full().h(globalThis.window.viewport_size().height / z)[`cursor_${CURSOR[edge]}_resize`]()
      .on_mouse_move((e, cx) => {
        if (!e.pressed_button) return end(true); // let go outside Herdr
        this.at = e.bounds; // Herdr keeps a popup a little away from the window's corner
        this.now = resize(frame, edge, e.position.x - from.x, e.position.y - from.y, e.modifiers);
        cx.notify();
      })
      .on_mouse_up("left", () => end(true)).on_mouse_down("left", () => end(false))
      .when(Boolean(now), (el) => el.child(div().absolute().left((now.x - at.x) / z).top((now.y - at.y) / z).w(now.w / z).h(now.h / z).rounded(10).border(2).border_color(t.accent).bg(`${t.accent.slice(0, 7)}22`)));
  }

  // Close, minimize, zoom. Grey while another window or a pane has the keyboard, as on macOS.
  lights(t, small) {
    const f = this.near ? null : focused(), lit = this.near || (!small && f && !f.pane && f.terminal === this.terminal);
    const light = (id, about, act) => {
      const [color, sign] = LIGHTS[id];
      return h_flex().id(id).size(12).flex_none().items_center().justify_center().rounded(6).bg(lit ? color : t.input)
        .text_size(11).font_bold().text_color("#00000099").on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .tooltip(about).on_click(act).when(Boolean(this.near), (el) => el.child(div().mt(-1).child(sign)));
    };
    const at = () => open()[this.terminal]?.frame ?? props().frame, back = () => open()[this.terminal]?.back;
    return h_flex().id("lights").flex_none().h_full().pr(4).gap(8).items_center().on_hover((near, cx) => { this.near = near; cx.notify(); })
      .child(light("close", "Close. The agent keeps running.", () => closeOverlay(this.overlay)))
      .child(light("small", small ? "Open again" : "Minimize", () => this.swap(at(), { back: back(), small: !small })))
      .child(light("zoom", back() && !small ? "Back to its size" : "Zoom", () => (small ? this.swap(null, { back: back() ?? at() }) : this.zoomed(at()))));
  }

  // An agent with a pane needs only agents(). The longer lists are read for the others.
  who(terminal) {
    const list = agents();
    const a = list.find((x) => x.address === terminal);
    if (a) return { pane: a.pane, status: a.status, program: a.program, name: a.pane_name ?? `${a.space_name} / ${a.tab_name}`, about: terminal };
    const all = terminals();
    const k = all.find((x) => x.address === terminal);
    const p = panes().find((x) => x.terminal === terminal);
    if (p) {
      const space = spaces().find((s) => s.tabs.some((c) => c.id === p.tab));
      const tab = space?.tabs.find((c) => c.id === p.tab);
      return { pane: p.pane, status: null, program: p.program, name: p.name ?? `${space?.name} / ${tab?.name}`, about: terminal };
    }
    const boss = k?.parent && list.find((x) => x.address === k.parent);
    return { pane: null, status: k?.status ?? null, program: k?.program, parent: k?.parent, all,
      name: k?.name || k?.program?.name || terminal,
      about: k?.parent ? `${terminal} · helper of ${boss ? `${boss.space_name} / ${boss.tab_name}` : k.parent}` : terminal };
  }

  render() {
    const t = theme();
    const { terminal, overlay, part, small } = props() ?? {};
    if (!terminal) return div();
    if (part === "outline") return this.outline(t);
    if (part !== "bar") return this.strip(t);
    const w = this.who(terminal);
    // Herdr closes a window when its terminal ends. A minimized one shows no terminal, so it closes itself.
    if (small && !w.pane && !w.all?.some((x) => x.address === terminal && x.state === "live")) closeOverlay(overlay);
    const machine = terminal.includes("/") ? terminal.slice(0, terminal.lastIndexOf("/")) : null;
    const off = Boolean(machine) && (shared("machines.hidden") ?? []).includes(machine);
    const stop = (_e, cx) => cx.stop_propagation(); // a press on a control must not drag the window
    const leave = () => {
      if (w.pane) run("pane.focus", { pane: w.pane });
      else {
        const space = keepSpace(machine, w.parent, w.all);
        if (!space) return;
        if (!space.active) run("space.select", { id: space.id });
        run("terminal.keep", { terminal });
      }
      closeOverlay(overlay);
    };
    const go = h_flex().id("go").h(24).px(9).flex_none().items_center().rounded(6).text_color(off ? t.dim : t.foreground)
      .on_mouse_down("left", stop)
      .tooltip(off ? `${machine} is switched off in the sidebar. Switch it on to go there.` : w.pane ? "Show it in its own tab" : "Give it a tab")
      .when(off, (el) => el.opacity(0.5))
      .when(!off, (el) => el.bg(t.raised).hover((s) => s.bg(t.hover)).active((s) => s.opacity(0.7)).on_click(leave))
      .child(w.pane ? "Go to" : "Keep");
    const pic = face(w.pane, w.status, w.program, t);
    return h_flex().id("agent-window").relative().size_full().px(12).gap(8).items_center().bg(t.surface).border_b(1).border_color(t.border).text_size(12.5)
      // Drawn, so what is under it can go: the peek, and this terminal's earlier window. The short wait
      // lets a terminal on another machine join this window first, or it is resized in between.
      .on_size_change((_size, cx) => {
        if (this.drawn) return;
        this.drawn = true;
        cx.spawn(async (cx) => {
          await cx.sleep(16);
          if (props()?.peek) run("overlay.close"); // the top dialog or popup, never a window
          if (props()?.old) closeOverlay(props().old);
        });
      })
      .on_mouse_down("left", (e, cx) => {
        if (this.pull(e, cx)) return;
        if (small) return void (this.pressed = e.position);
        if (e.click_count === 2) { cx.stop_propagation(); this.pressed = null; return this.zoomed(this.frame(e.bounds)); }
        this.pressed = e.position;
        this.from = this.frame(e.bounds);
      })
      .on_window_mouse_up("left", (e) => {
        const from = this.pressed;
        this.pressed = null;
        if (!from) return;
        const dx = e.position.x - from.x, dy = e.position.y - from.y, still = Math.hypot(dx, dy) < 4;
        if (small) { if (still) this.swap(props().frame, { back: props().back }); }
        else if (still) this.note({ touched: Date.now() });
        else {
          const frame = { ...this.from, x: this.from.x + dx, y: this.from.y + dy };
          this.note({ touched: Date.now(), frame, back: null });
          setShared("agent-window.frame", frame); // the next window opens like this one
        }
      })
      .child(this.lights(t, small))
      .when(Boolean(pic), (el) => el.child(pic))
      .child(div().min_w(0).truncate().font_semibold().text_color(t.foreground).child(w.name))
      .when(!small, (el) => el.child(div().min_w(0).flex_1().truncate().text_color(t.dim).child(w.about)))
      .when(Boolean(w.status), (el) => el.child(h_flex().flex_none().gap(6).items_center().text_color(t[w.status] ?? t.dim)
        .child(div().size(6).rounded(3).bg(t[w.status] ?? t.dim)).when(!small, (d) => d.child(WORDS[w.status] ?? w.status))))
      .when(!small, (el) => el.child(go)
        .child(this.grip("n", (d) => d.top(0).left(14).right(14).h(EDGE)))
        .child(this.grip("w", (d) => d.top(14).bottom(0).left(0).w(EDGE))).child(this.grip("e", (d) => d.top(14).bottom(0).right(0).w(EDGE)))
        .child(this.grip("nw", (d) => d.top(0).left(0).w(14).h(EDGE))).child(this.grip("ne", (d) => d.top(0).right(0).w(14).h(EDGE))));
  }
}
