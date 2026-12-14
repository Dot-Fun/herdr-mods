import { View, div, svg, image } from "gpui-kit";
import { h_flex, ScrollHandle } from "gpui-base";
import { spaces, panes, run, openOverlay, theme, window, shared, setShared, layout, settings, focused, nextCommand, hc, checking } from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// Same as the agents mod: drops a status glyph, keeps a leading bracket or quote.
const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();

// A tab Herdr named (unnamed, or after its program) follows its agent's live
// title, as the agents list does; a name the person gave stays.
function label(tab, lead) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!lead?.program?.agent) return base;
  const live = clean(lead.title);
  // clean() would strip a path's leading ~ or /: test the title with only its status glyph gone.
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}

export default class Tabs extends View {
  init(_props, cx) {
    this.pressed = null;
    this.over = null;
    // tab-drop hands a drag back when the pointer returns over the bar.
    cx.spawn(async (cx) => { for (;;) if (await nextCommand() === "resume") { this.pressed = this.dragged; cx.notify(); } });
    this.scroll = ScrollHandle.new();
    try { this.panels = JSON.parse(localStorage.getItem("panels") ?? "{}"); } catch { this.panels = {}; }
    if (!this.panels || typeof this.panels !== "object" || Array.isArray(this.panels)) this.panels = {};
    this.swipe = { acc: 0, steps: 0, at: 0, last: 0 };
  }

  // One tab per wheel notch. A touchpad or smooth-scrolling mouse sends many
  // small events per gesture: a short swipe or one smoothed notch (about
  // 25 px) switches one tab, a longer swipe keeps going a tab per 60 px, at
  // most one every 100 ms so each shows.
  wheel(e) {
    if (e.delta_lines) {
      if (e.delta_lines.y) run(e.delta_lines.y > 0 ? "tab.prev" : "tab.next");
      return;
    }
    const s = this.swipe, now = Date.now();
    // Phases often arrive only as moves (a macOS touchpad included): a pause
    // or a turn starts a new gesture.
    if (e.touch_phase === "started" || now - s.at > 250 || e.delta.y * s.acc < 0) Object.assign(s, { acc: 0, steps: 0 });
    s.at = now;
    s.acc += e.delta.y;
    const need = s.steps ? 60 : 20;
    if (Math.abs(s.acc) < need || now - s.last < 100) return;
    s.acc -= Math.sign(s.acc) * need;
    s.steps++;
    s.last = now;
    run(e.delta.y > 0 ? "tab.prev" : "tab.next");
  }

  // The side panel is remembered per space: switching shows that space's choice
  // (closed if it never had one), and opening or closing it records it.
  syncPanel(space, panel, body, enabled) {
    if (!space || !panel) return;
    const now = panel.hidden ? null : body?.active ?? null;
    if (space.id !== this.space) {
      const first = this.space === undefined;
      this.space = space.id; this.pending = null;
      if (!(first && !(space.id in this.panels))) {
        const stored = this.panels[space.id] ?? null, want = enabled.includes(stored) ? stored : null;
        if (want !== now) {
          this.pending = { want, until: Date.now() + 1000 };
          if (want) { run("layout.select", { stack: "panel-body", child: want }); run("layout.show", { id: "panel" }); }
          else run("layout.hide", { id: "panel" });
          return;
        }
      }
    }
    // Until the restore lands (or something else won), the old state isn't a choice.
    if (this.pending) {
      if (this.pending.want !== now && Date.now() < this.pending.until) return;
      this.pending = null;
    }
    if (this.panels[space.id] === now) return;
    this.panels[space.id] = now;
    localStorage.setItem("panels", JSON.stringify(this.panels));
  }

  // A tab dragged off the bar: tab-drop covers the window until release and shows
  // where the dragged tab's terminal would split the shown tab.
  drag(space, cx) {
    const tab = space?.tabs[this.pressed];
    this.dragged = this.pressed; this.pressed = null; this.over = null; cx.notify();
    if (!tab) return;
    const mine = panes().filter(p => p.tab === tab.id);
    const lead = mine.find(p => p.focused) ?? mine[0];
    const target = focused()?.pane;
    // The shown tab dropped on itself does nothing on the pane area, though it can still move to another space.
    const move = !tab.active && target && lead?.terminal;
    openOverlay({ mod: "tab-drop", kind: "popup", frame: "none", at: { x: 0, y: 0 }, width: 1, height: 1,
      props: { bar: "tabs-dnd", terminal: move ? lead.terminal : null, target: move ? target : null, movers: mine.map(p => p.terminal).filter(Boolean), tabName: tab.named ? tab.name : null } });
  }

  // tab-drop's drop, one step per change: it parks the terminal; once parked, keep
  // it beside the focused pane (right or down); once kept, swap it for left or up;
  // or on a space drop, relabel parked terminals so the target space adopts them as one tab.
  step() {
    const m = shared("tab-drop.move");
    if (!m || checking()) return;
    const pane = panes().find(p => p.terminal === m.terminal);
    if (Date.now() > m.until) setShared("tab-drop.move", null);
    else if (m.space) {
      if (!m.labeled) {
        // A drop on a space: once every pane is parked, new labels adopt the terminals there as one tab.
        if (m.terminals.some(x => panes().some(p => p.terminal === x))) return;
        const spaceId = m.space.split("/").pop();
        for (const x of m.terminals) hc(["label", x, `herdr.space=${spaceId}`, `herdr.tab=${m.tab}`]).catch(() => {});
        setShared("tab-drop.move", m.name ? { ...m, labeled: true } : null);
      } else {
        const prefix = m.space.includes("/") ? m.space.slice(0, m.space.lastIndexOf("/") + 1) : "";
        const adopted = spaces().find(s => s.id === m.space)?.tabs.find(t => t.id === `${prefix}${m.tab}`);
        if (!adopted) return;
        run("tab.rename", { id: adopted.id, name: m.name });
        setShared("tab-drop.move", null);
      }
    }
    else if (!m.kept && !pane) {
      run("terminal.keep", { terminal: m.terminal, place: m.place });
      setShared("tab-drop.move", { ...m, kept: true });
    } else if (m.kept && pane) {
      if (m.swap) run("pane.swap", { pane: pane.pane, target: m.swap });
      setShared("tab-drop.move", null);
    }
  }

  render() {
    this.step();
    const t = theme();
    const w = window();
    const winActive = Boolean(w?.active);
    const space = spaces().find(p => p.active);
    const shown = space?.tabs ?? [];
    const active = shown.findIndex(tab => tab.active);
    const selected = shown[active]?.id;
    if (selected !== this.selected || active !== this.selectedIndex) {
      this.selected = selected;
      this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }
    const leadByTab = new Map();
    for (const p of panes()) {
      const cur = leadByTab.get(p.tab);
      if (!cur || (!cur.program?.agent && p.program?.agent)) leadByTab.set(p.tab, p);
    }
    const stop = (_e, cx) => { this.down = true; cx.stop_propagation(); };
    const button = (id, label, action) => div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", stop).on_click(action).child(label);
    const item = (c, i) => {
      const lead = leadByTab.get(c.id);
      const program = lead?.program;
      const name = label(c, lead);
      const fromIndex = this.pressed === null ? -1 : this.pressed;
      return h_flex().id(`tab-${c.id}`).relative().h(29).px(10).gap(7).rounded(7).items_center().flex_none().text_size(12.8)
        // A rename or status dot on this or an earlier tab can push the active one out.
        .when(i <= active, el => el.on_size_change((_size, cx) => { this.scroll.scroll_to_item(active); cx.notify(); }))
        .border(1).border_color(c.active ? t.border : t.chrome).bg(c.active ? t.raised : t.chrome).text_color(c.active ? t.foreground : t.muted)
        .hover(s => s.bg(t.hover))
        // While a tab is dragged: it fades, and a line shows where it will land.
        .when(this.pressed === i && this.over !== null && this.over !== i, el => el.opacity(0.5))
        .when(fromIndex !== -1 && this.over === i && fromIndex !== i, el => el.child(
          div().absolute().top(0).bottom(0).w(2).bg(t.accent).when(fromIndex < i, line => line.right(0)).when(fromIndex > i, line => line.left(0))))
        .on_mouse_move((_e, cx) => { if (this.pressed !== null && this.over !== i) { this.over = i; cx.notify(); } })
        // A double-click renames: its dialog takes the bar's hover, which must not start a drag.
        .on_mouse_down("left", (e, cx) => { this.down = true; cx.stop_propagation(); this.pressed = this.over = e.click_count === 2 ? null : i; if (e.click_count === 2) run("tab.rename", { id: c.id }); })
        .on_mouse_up("left", () => {
          const from = this.pressed; this.pressed = null; this.over = null;
          if (from !== null && from !== i) run("tab.move", { id: shown[from].id, index: space.tabs.findIndex(x => x.id === c.id) + 1 });
          else run("tab.select", { id: c.id });
        })
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .when(Boolean(program?.icon), el => el.child(program.tint ? svg(program.icon).size(14).text_color(t.muted) : image(program.icon).size(14)))
        .child(div().max_w(170).truncate().child(c.zoomed ? `${name} Z` : name))
        .when(c.status === "working", el => el.child(winActive
          ? svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)
          : div().size(6).rounded(3).bg(t.working)))
        .when(c.status === "blocked" || c.status === "done", el => el.child(div().size(6).rounded(3).bg(t[c.status])))
        .when(c.active, el => el.child(div().id(`close-${c.id}`).text_color(t.dim).on_mouse_down("left", stop).on_click((_e, cx) => { cx.stop_propagation(); run("tab.close", { id: c.id }); }).child(svg("mods/pane/close.svg").size(12))));
    };
    const root = layout(), sidebar = find(root, "sidebar");
    // Old saved rails and a dragged-narrow sidebar can be smaller than the window buttons.
    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? Math.max(10, (root.traffic_lights[0] + 64) / settings().zoom - (sidebar?.hidden ? 0 : sidebar?.size?.px ?? 0))
      : 10;
    const panel = find(root, "panel"), body = find(root, "panel-body");
    const enabled = shared("workspace.panels") ?? ["files", "changes"];
    this.syncPanel(space, panel, body, enabled);
    const panelButton = (id, label, icon) => {
      const on = panel && !panel.hidden && body?.active === id;
      return h_flex().id(`panel-${id}`).h(26).px(8).gap(5).flex_none().items_center().rounded(6)
        .text_size(12).bg(on ? t.selected : t.chrome).text_color(on ? t.foreground : t.muted)
        .hover(s => s.bg(t.hover)).on_mouse_down("left", stop)
        .on_click(() => {
          if (on) run("layout.hide", { id: "panel" });
          else { run("layout.select", { stack: "panel-body", child: id }); run("layout.show", { id: "panel" }); }
        }).child(svg(icon).size(14)).child(label);
    };
    return h_flex().id("tab-bar").size_full().min_w(0).px(10).pl(lightsPadding).gap(3).items_center().bg(t.chrome).border_b(1).border_color(t.border)
      .on_mouse_down("left", () => { this.down = true; })
      .on_mouse_up("left", (_e, cx) => {
        // A release with no press in the bar: a pane dragged up by the app's grip. Its drop here
        // cancels in the app, so the bar makes the focused pane its own tab.
        // shortcut: the grip's pane is not exposed, so this takes the focused pane, and a text
        // selection released on the bar counts too; use the app's own event when it gets one.
        const f = focused();
        if (!this.down && this.pressed === null && !shared("tab-drop.move") && f?.terminal && panes().filter(p => p.tab === f.tab).length > 1) {
          run("terminal.park", { terminal: f.terminal });
          setShared("tab-drop.move", { terminal: f.terminal, place: "tab", swap: null, until: Date.now() + 5000 });
        }
        this.down = false; this.pressed = null; this.over = null; cx.notify();
      })
      .on_hover((hovered, cx) => { if (!hovered && this.pressed !== null) this.drag(space, cx); if (!hovered) this.down = false; })
      .on_scroll_wheel(e => this.wheel(e))
      .child(h_flex().id("tab-scroll").flex_1().min_w(0).h_full().items_center().gap(3).overflow_x_scrollbar().track_scroll(this.scroll)
        .on_size_change((_size, cx) => { if (active >= 0) { this.scroll.scroll_to_item(active); cx.notify(); } })
        .children(shown.map(item)))
      .child(button("tab-new", "+", () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 })))
      .when(enabled.includes("files"), el => el.child(panelButton("files", "Files", "mods/files/file.svg")))
      .when(enabled.includes("changes"), el => el.child(panelButton("changes", "Changes", "mods/changes/changes.svg")))
      .when(w?.buttons, el => el.child(button("minimize", w.platform === "windows" ? svg("mods/tabs-dnd/win-min.svg").size(16) : "−", () => run("window.minimize")))
        .child(button("maximize", w.platform === "windows" ? svg(`mods/tabs-dnd/${w.maximized ? "win-restore" : "win-max"}.svg`).size(16) : "□", () => run("window.maximize")))
        .child(button("close-window", w.platform === "windows" ? svg("mods/tabs-dnd/win-close.svg").size(16) : svg("mods/pane/close.svg").size(13), () => run("window.close"))));
  }
}
