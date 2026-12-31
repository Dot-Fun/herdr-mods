// The title bar of a floating agent window. tabs-dnd opens one in place of Herdr's peek: who the
// agent is, where it lives, how it's doing, then Go to (its pane) or Keep (a helper without a pane
// gets a tab) and close. Props: { terminal, old, overlay }. keepSpace is from Herdr's peek mod.
// Still on purpose: a redraw of any mod redraws the whole window, so nothing here animates by itself.

import { View, div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, terminals, panes, spaces, run, theme, props, shared, setShared, closeOverlay, checking } from "herdr";

const WORDS = { working: "working", blocked: "needs you", done: "finished", idle: "idle" };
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
    const { terminal, overlay } = props() ?? {};
    if (terminal && !checking()) setShared("agent-window.open", { ...shared("agent-window.open"), [terminal]: overlay });
    Object.assign(this, { terminal, overlay });
  }

  async close() {
    const { [this.terminal]: overlay, ...rest } = shared("agent-window.open") ?? {};
    if (overlay && overlay === this.overlay) setShared("agent-window.open", rest);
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
    const { terminal, overlay } = props() ?? {};
    if (!terminal) return div();
    const w = this.who(terminal);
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
    return h_flex().id("agent-window").size_full().px(10).gap(8).items_center().bg(t.surface).border_b(1).border_color(t.border).text_size(12.5)
      // Drawn, so what is under it can go: the peek, and this terminal's earlier window. The short wait
      // lets a terminal on another machine join this window first, or it is resized in between.
      .on_size_change((_size, cx) => {
        if (this.drawn) return;
        this.drawn = true;
        cx.spawn(async (cx) => {
          await cx.sleep(16);
          run("overlay.close"); // the top dialog or popup, never a window
          if (props()?.old) closeOverlay(props().old);
        });
      })
      .when(Boolean(pic), (el) => el.child(pic))
      .child(div().min_w(0).truncate().font_semibold().text_color(t.foreground).child(w.name))
      .child(div().min_w(0).flex_1().truncate().text_color(t.dim).child(w.about))
      .when(Boolean(w.status), (el) => el.child(h_flex().flex_none().gap(6).items_center().text_color(t[w.status] ?? t.dim)
        .child(div().size(6).rounded(3).bg(t[w.status] ?? t.dim)).child(WORDS[w.status] ?? w.status)))
      .child(go)
      .child(h_flex().id("close").size(24).flex_none().items_center().justify_center().rounded(6).text_color(t.dim)
        .hover((s) => s.bg(t.hover).text_color(t.foreground)).on_mouse_down("left", stop).tooltip("Close. The agent keeps running.")
        .on_click(() => closeOverlay(overlay)).child(svg("mods/pane/close.svg").size(13)));
  }
}
