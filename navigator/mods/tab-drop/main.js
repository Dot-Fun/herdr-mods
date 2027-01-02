import { View, div } from "gpui-kit";
import { props, layout, theme, run, closeOverlay, shared, setShared, settings, spaces, panes } from "herdr";

// The drop zones for a dragged tab or pane header (tabs-dnd or pane-dnd opens
// this over the whole window until the release). It lays out the shown layout's
// own tree, so the sidebar, pane area and tab bar sit where the window has them.
// Over the pane area it shows the half the terminal would take; over the spaces
// sidebar it offers other spaces on the same machine; over the tab bar it hands
// the drag back (or accepts a multi-pane header breakout when out: true).
// props: { bar: the tab bar's mod, terminal: the one to split or break out (null if
// none), target: the shown tab's focused pane, movers: terminal ids to move on drop
// onto a space, tabName: custom name to preserve when moving a tab to a space,
// out: true when started from pane-dnd }.
const MARK = { ansi6: "#22a99a", ansi3: "#e3814f", ansi4: "#5b8def", ansi5: "#8b7cf6", ansi2: "#3fae6a", ansi1: "#d9649a" };

const EMOJI = /^(?:[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}{2}|(?:\p{Emoji_Presentation}|(?=[\u{1F000}-\u{1FFFF}])\p{Extended_Pictographic}|\p{Extended_Pictographic}(?=\uFE0F)|\p{Emoji_Modifier_Base}(?=\p{Emoji_Modifier}))\uFE0F?[\p{Emoji_Modifier}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)(?![\p{Grapheme_Extend}\p{Emoji_Modifier}\u200D])/u;
const spaceAvatar = (name) => EMOJI.exec(name)?.[0] ?? ([...name][0]?.toUpperCase() ?? "?");

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const isSpacesBlock = (n) =>
  n.type === "block" && (n.id === "spaces" || n.content?.mod === "spaces" || n.content?.mod === "spaces-machines");

export default class TabDrop extends View {
  init(_p, cx) {
    this.side = null;
    this.space = null;
    // The overlay is only as tall as its content: give it the window's height, in mod px (zoomed).
    cx.spawn(async (cx) => { this.height = globalThis.window.viewport_size().height / settings().zoom; cx.notify(); });
    this.done = false;
  }

  end(drop) {
    if (this.done) return;
    this.done = true;
    const { overlay, terminal, target, movers, tabName } = props() ?? {};
    if (drop && this.space && movers?.length) {
      // tabs-dnd relabels them once parked: they land in that space as one new tab.
      for (const x of movers) run("terminal.park", { terminal: x });
      setShared("tab-drop.move", {
        terminals: movers,
        space: this.space,
        tab: `tbdrag${Date.now().toString(36)}`,
        name: tabName ?? null,
        until: Date.now() + 10000,
      });
      closeOverlay(overlay);
      return;
    }
    if (drop && this.side && terminal) {
      // tabs-dnd finishes it once the park lands: keep beside target, swap for left/up.
      run("terminal.park", { terminal });
      const after = this.side === "left" || this.side === "top";
      setShared("tab-drop.move", { terminal, place: this.side === "tab" ? "tab" : this.side === "left" || this.side === "right" ? "right" : "down", swap: after ? target : null, until: Date.now() + 5000 });
    }
    closeOverlay(overlay);
  }

  node(n, row, t) {
    if (!n || n.hidden) return null;
    const { bar, terminal, out, movers } = props() ?? {};
    const pad = Array.isArray(n.padding) ? n.padding : [n.padding ?? 0, n.padding ?? 0];
    // Plain flex: h_flex centers its items, the layout's nodes stretch.
    let el = div().flex().when(n.type === "row", e => e.flex_row()).when(n.type !== "row", e => e.flex_col()).id(`n-${n.id}`).relative().min_w(0).min_h(0)
      .py(pad[0]).px(pad[1]).gap((n.gap ?? 0) + (n.divider?.width ?? 0));
    el = n.size?.px != null ? (row ? el.w(n.size.px) : el.h(n.size.px)).flex_none() : el.flex_grow(n.size?.weight ?? 1).flex_basis(0);
    if (n.type === "row" || n.type === "column") return el.children((n.children ?? []).map(c => this.node(c, n.type === "row", t)).filter(Boolean));
    // Over the spaces list: the other spaces of the same machine, as drop targets (a terminal
    // cannot leave its machine). Drawn here, since a mod cannot see the sidebar's own rows.
    if (isSpacesBlock(n) && movers?.length) {
      const all = spaces(), tab = panes().find(p => p.terminal === movers[0])?.tab;
      const from = all.find(s => s.tabs.some(x => x.id === tab));
      const targets = all.filter(s => from && (s.machine ?? null) === (from.machine ?? null) && s.id !== from.id);
      const counts = {};
      for (const s of targets) counts[s.name] = (counts[s.name] ?? 0) + 1;
      const colors = shared("space.colors") ?? {};
      const narrow = (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;
      return el.bg(t.chrome).p(narrow ? 4 : 8).gap(2).overflow_hidden()
        .on_hover((hovered, cx) => { if (!hovered && this.space) { this.space = null; cx.notify(); } })
        .child(div().flex_none().px(narrow ? 4 : 8).py(4).text_size(11).text_color(t.dim).truncate().child("Move to space"))
        .child(div().id("tab-drop-spaces").flex_1().min_h(0).flex().flex_col().gap(2).overflow_y_scrollbar()
          .children(targets.length
            ? targets.map(s => {
                const color = colors[s.id] ?? "ansi6";
                const fill = color.startsWith("#") ? color : (MARK[color] ?? t[color] ?? t.accent);
                const rawBranch = s.branch && s.branch !== "main" && s.branch !== "master" && s.branch.toLowerCase() !== s.name.toLowerCase() ? s.branch : "";
                const tail = rawBranch || (counts[s.name] > 1 && s.folder ? s.folder.replace(/\/+$/, "").split("/").pop() : "");
                return div().id(`sp-${s.id}`).flex_none().px(narrow ? 4 : 8).h(28).flex().flex_row().items_center().gap(7).rounded(6).text_size(13)
                  .text_color(this.space === s.id ? t.foreground : t.muted)
                  .when(this.space === s.id, e => e.bg(`${t.accent.slice(0, 7)}33`).border(1).border_color(t.accent))
                  .on_mouse_move((_e, cx) => { if (this.space !== s.id || this.side !== null) { this.space = s.id; this.side = null; cx.notify(); } })
                  .child(div().size(16).flex_none().rounded(4).bg(fill).flex().items_center().justify_center().text_size(10).font_bold().text_color("#ffffff").child(spaceAvatar(s.name)))
                  .child(div().min_w(0).flex_initial().truncate().child(s.name))
                  .when(Boolean(tail) && !narrow, e => e.child(div().min_w(0).flex_1().truncate().text_size(11).text_color(t.dim).child(tail)));
              })
            : [div().flex_none().px(8).py(6).text_size(12).text_color(t.dim).child("No other spaces on this machine")]));
    }
    if (n.content?.mod === bar && out) {
      if (!terminal) return el;
      return el
        .on_mouse_move((_e, cx) => { if (this.side !== "tab" || this.space !== null) { this.side = "tab"; this.space = null; cx.notify(); } })
        .on_hover((hovered, cx) => { if (!hovered && this.side) { this.side = null; cx.notify(); } })
        .when(this.side === "tab", e => e.child(div().absolute().top(0).bottom(0).left(0).right(0).rounded(6).border(2).border_color(t.accent).bg(`${t.accent.slice(0, 7)}33`)));
    }
    if (n.content?.mod === bar) return el.on_mouse_move((e) => {
      // A few px in, so the bar has the pointer too before it gets the drag back.
      if (e.local_position.y < e.bounds.height - 4 && !this.done) { run(`${bar}.resume`); this.end(false); }
    });
    if (n.content?.tab !== "active" || !terminal || out) return el;
    return el
      .on_mouse_move((e, cx) => {
        const x = e.local_position.x / e.bounds.width, y = e.local_position.y / e.bounds.height;
        const side = [["left", x], ["right", 1 - x], ["top", y], ["bottom", 1 - y]].reduce((a, b) => b[1] < a[1] ? b : a)[0];
        if (side !== this.side || this.space !== null) { this.side = side; this.space = null; cx.notify(); }
      })
      .on_hover((hovered, cx) => { if (!hovered && this.side) { this.side = null; cx.notify(); } })
      .when(Boolean(this.side), el => el.child(div().absolute().rounded(10).border(2).border_color(t.accent).bg(`${t.accent.slice(0, 7)}33`)
        .when(this.side === "left" || this.side === "right", z => z.top(0).bottom(0).w_1_2())
        .when(this.side === "top" || this.side === "bottom", z => z.left(0).right(0).h_1_2())
        .when(this.side !== "right", z => z.left(0)).when(this.side === "right", z => z.right(0))
        .when(this.side !== "bottom", z => z.top(0)).when(this.side === "bottom", z => z.bottom(0))));
  }

  render() {
    return (this.node(layout(), true, theme()) ?? div().id("tab-drop")).w_full().when(this.height, el => el.h(this.height))
      .on_mouse_up("left", () => this.end(true))
      .on_mouse_down("left", () => this.end(false));
  }
}
