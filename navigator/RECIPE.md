# Navigator

Herdr's `main` window with tabs and panes you can drag. A tab dragged along the bar moves to a new place. A tab dragged onto the pane area splits the shown tab with its terminal. A pane dragged up by its header to the tab bar gets a tab of its own. A tab or pane header dragged onto the Spaces sidebar moves to another space on the same machine. A Cmd-click on a terminal address opens that terminal in a floating window. Back and Forward arrows in the tab bar go through the panes you looked at.

![Navigator](preview.png)

## What you see

The window is Herdr's `main` layout at app version 0.1.16, with two blocks changed:

- **Sidebar**, 268px (min 44, max 480, `chrome` background, not resizable): `workspace-chrome` 46px, then `spaces` and `agents` (weight 1 each, min 90), then `workspace-chrome` with `props: { footer: true }` 69px.
- **Tab bar**, 42px, `window_drag: true`, mod `tabs-dnd`. It looks the same as Herdr's `tabs`, with two arrows added at the left: tabs 29px high, 10px side padding, 7px gap, 7px corners, 12.8px text, names at most 170px wide. The active tab has a `border` outline on `raised`. A `+`, then Files and Changes buttons, sit on the right.
- **Back and Forward arrows**, before the first tab: 26px buttons, 6px corners, a 16px chevron in `muted`, `hover` fill and `foreground` on hover, `selected` fill while pressed. The tooltip is `Back to <space> / <tab>` or `Forward to <space> / <tab>`. With nowhere to go, the arrow is `dim` at 35% opacity with no tooltip and no hover. The opacity changes over 140ms.
- **Work body**, a row with 8px padding and 8px gap: the active tab, and a hidden 368px panel (min 280, max 900) that stacks `files` and `changes`.
- **Pane frames**: `background` fill, 1px `border` outline, 1px `accent` outline on focus, 10px corners, 8px gap, `lone: true`. Each pane has a 30px header at the top, mod `pane-dnd`, `reveal: "always"`.
- **Pane header**: 10px side padding, 8px gap, 12px text, a 1px `border` line under it. From left: the program icon (14px), the name (medium weight, at most 260px), the folder in `dim` with the home folder shown as `~`, and the status. On hover, four 14px buttons: split right, split down, zoom (or unzoom) and close.
- **Status bar**, 28px, `workspace-status`.

![Floating windows](docs/floating-windows.png)

A **floating window** is 80% of the window wide and high, and opens 10% from the left and the top: the size and place of Herdr's peek. After the person moved or resized a window, it opens with that size and place. With one other open it opens 30px lower and further right, with two 60px, then from the start again. It is at least 360 by 180. Its title bar is 38px, `surface`, with a 1px `border` line under it, 12px side padding, 8px gap and 12.5px text. From left:

- Three 12px round buttons, 8px apart: close `#ff5f57`, minimize `#febc2e`, zoom `#28c840`. They are `input` (grey) unless the window has the keyboard or the pointer is over them. Under the pointer they show ×, − and +, 11px bold in black at 60%.
- The agent's portrait from `pokemon-agents` (26px, 6px corners) if there is one, else the program icon (14px).
- The name, semibold: the pane's name, or `<space> / <tab>`. For a helper without a pane, its terminal name.
- The address in `dim`. For a helper, then ` · helper of <space> / <tab>`.
- A 6px dot and a word in the status color: `working`, `needs you`, `finished` or `idle`.
- **Go to**, or **Keep** without a pane: 24px high, `raised` fill. It is `dim` at 50% opacity for a machine in shared `machines.hidden`, and its tooltip says why.

Around the terminal, left, right and below, is a 5px strip in `background`, so it looks like padding. The window's outer 5px resize it, with the pointer for that direction. The corners are 14px long. During a drag, a 2px `accent` outline with 10px corners and `accent` at 13% (`22`) shows the size to come.

**Minimized**, only a title bar of 230 by 28 is left: the buttons, the icon, the name and the status dot. The first sits at 38% of the width, 2px above the bottom edge, over the empty middle of the status bar. Each next one is 6px to the right.

While you drag:

- **Tab reorder**: the dragged tab fades to 50%. A 2px `accent` line shows on the target tab, on its right edge when you move right and on its left edge when you move left.
- **Tab onto the pane area**: a full-window overlay (`tab-drop`) draws the layout's own tree, so the zones sit where the window has them. The half of the pane area nearest the pointer gets a 2px `accent` border, 10px corners and `accent` at 20% alpha (`33`).
- **Header onto the tab bar**: the same overlay (only when the tab has 2+ panes). The tab bar gets a 2px `accent` border, 6px corners and the same 20% fill.
- **Tab or header onto the Spaces sidebar**: the spaces block (`id === "spaces"` or `mod` in `{"spaces", "spaces-machines"}`) becomes a scrollable `"Move to space"` list showing each other space on the same machine with its color avatar and branch/folder tail (when duplicate names exist). The hovered space row gets a 1px `accent` border, `accent` at 20% alpha (`33`), and `foreground` text. If the machine has no other spaces, a dim `"No other spaces on this machine"` note appears.

## How it behaves

- **Agent status** shows as in Herdr's own mods. On a tab: `working` is a 12px spinner (`working`, one turn per 900ms), `blocked` and `done` are a 6px dot in that color. On a pane header: `working` is the same spinner, `blocked` is a "Needs you" badge (18px high, 10.5px semibold, `blocked` text on `blocked` at 15% alpha), `done` is a 7px `done` dot. `idle` shows nothing.
- **Tab click** shows the tab. **Double-click** renames it (`tab.rename`). **Right-click** opens Herdr's `menu` for the tab. The wheel switches tabs. Each space remembers its open side panel.
- **Tab reorder**: press a tab, move over another tab and let go. This runs `tab.move { id, index }` with the target's one-based place.
- **Tab to split**: press a tab and leave the bar. `tabs-dnd` opens `tab-drop` as a popup with `frame: "none"`, `at: {x: 0, y: 0}`, `width: 1`, `height: 1`, passing `movers` (all terminals in the dragged tab) and `tabName` (its custom name if `tab.named`). The moving terminal for a split is the dragged tab's focused pane, or its first pane. The target is the focused pane of the shown tab. If the dragged tab is the shown tab, nothing can drop on the pane area, though it can still drop onto another space. Over the pane area, the nearest edge (left, right, top or bottom) picks the zone and clears any hovered space. Back over the tab bar, more than 4px above its bottom edge, the overlay closes and the drag goes on as a reorder.
- **Tab or pane to another space**: drop onto a space row in the `"Move to space"` overlay. `tab-drop` parks every terminal in `movers` (`terminal.park`) and writes shared `tab-drop.move` as `{ terminals, space, tab, name, until }` (`tab`: `tbdrag` + base36 timestamp; `until`: now plus 10000ms). Hovering a space row clears `this.side`; hovering outside the spaces block clears `this.space`.
- **The drop (pane split / breakout)**: `tab-drop` runs `terminal.park` on the moving terminal and writes shared `tab-drop.move` as `{ terminal, place, swap, until }`. `place` is `right` for the left and right zones and `down` for the top and bottom zones. For left and top, `swap` is the target pane. `until` is now plus 5000ms.
- **Finishing the move**: `tabs-dnd` runs one step each time it draws (skipped when `checking()` is true).
  - For a space move (`m.space`): once none of `m.terminals` appear in `panes()`, it runs `hc(["label", x, "herdr.space=" + spaceId, "herdr.tab=" + m.tab])` (stripping any `<machine>/` prefix from `m.space`) for each terminal so the target space adopts them into one new tab. If `m.name` is set, it marks `labeled: true` and waits for the adopted tab (matching any `<machine>/` prefix from `m.space`) to appear in `spaces()`, then runs `tab.rename { id, name: m.name }` and clears the move; otherwise it clears the move immediately.
  - For a split or breakout: when the terminal has no pane, it runs `terminal.keep { terminal, place }` and marks the move `kept`. When the terminal has a pane again, it runs `pane.swap { pane, target: swap }` if `swap` is set, and clears the move. A move older than `until` is cleared.
- **Header drag**: press a pane header and leave it. If the pane has a terminal and either its tab has 2+ panes or its machine has another space, `pane-dnd` opens `tab-drop` with `out: true`, `terminal` (only when 2+ panes), `movers: [p.terminal]`, and `tabName` (when lone and `tab.named`). Multi-pane tabs can drop on either the tab bar (`place: "tab"`) or another space; lone panes can drop only on another space (the tab bar stays inert when `!terminal`).
- **Grip drag**: the app's own grip moves panes inside a tab. A release over the tab bar is a cancel to the app. `tabs-dnd` sees a mouse-up with no press in the bar, and then parks the focused terminal with `place: "tab"`. This happens only if the focused pane's tab has two or more panes and no move is running.
- A press anywhere on the overlay, or a release outside a zone, ends the drag with no change.

- **Floating window**: a peek (`terminal.peek`, which a Cmd-click on an address runs) takes the keyboard, so `panes()` has no focused pane and `focused()` gives a `terminal` with `pane: null`. `tabs-dnd` sees this in `render` and opens `{ kind: "window" }`, without a key, right over the peek: a 38px `agent-window` block, then a row of a strip, the `{ terminal }` block and a strip, then a strip. 16ms after its first layout (`on_size_change`), `agent-window` runs `overlay.close`, which closes the peek. So there is no frame without the terminal, and the terminal is resized once.
- **Click in a floating window**: it looks the same as a peek. `agent-window` keeps the open windows in shared `agent-window.open` (`{ <address>: { terminal, overlay, frame, back, small, touched } }`, added in `init`, removed in `close`). For an address in it, `tabs-dnd` runs `overlay.close` first and looks at `focused()` at once and then every 4ms, five times. If the focus moved, it was a peek: open a new window with the prop `old`, the id of the earlier one, which `agent-window` closes after the peek. If the focus stayed, do nothing.
- **Resize**: Herdr moves a window, but cannot resize it, so a resized window is a new one. A press on a strip opens `agent-window` with `part: "outline"` as a full-window popup, which follows the pointer. On release it writes shared `agent-window.want`: `{ terminal, frame, old, back, small }`. `tabs-dnd` reads that in `render` and calls `show()` in `windows.js`, which opens the new window over the old one. The new one closes `old` once it is drawn. Zoom, minimize and open again go the same way. `back` is the frame before a zoom, `small` the slot of a minimized window from 1, and no `frame` means as large as Herdr with 8px around it.
- **Where a window is**: Herdr does not tell. `agent-window` works it out from the `bounds` in each press, and after a move from how far the pointer went. The last frame is in shared `agent-window.frame`.
- **Cmd+W and Cmd+M**: `tabs-dnd.close` and `tabs-dnd.minimize` act on the window with the keyboard, else on the one last opened, resized or pressed. With no window open, or only minimized ones, they run `pane.close` and `window.minimize`.
- **Back and forward**: `nav.js` keeps up to 50 pane ids. `render` gives it the focused pane. A pane becomes a step when you leave it after 500ms or more, or when you press an arrow. The arrows, and the commands `tabs-dnd.back` and `tabs-dnd.forward`, run `pane.focus { pane }`. Steps without a pane in `panes()`, and steps on a machine in shared `machines.hidden`, are skipped.

## Built from

- **Layout** `layouts/main-dnd.json`: Herdr's `main` 0.1.16 (`cloned_from: { name: "main", version: "0.1.16" }`). Root row, `titlebar: "none"`, `traffic_lights: [12, 16]`, `terminal_padding: [14, 12]`, `canvas` background, 1px `border` dividers. The `tabs` block has `content: { mod: "tabs-dnd" }`. The `main` block has `content: { tab: "active", pane: { header: { content: { mod: "pane-dnd" }, reveal: "always", height: 30, position: "top" }, ... } }`.
- **`mods/tabs-dnd`**: a `mod.clone` of the shipped `tabs` at 0.1.16. `mod.json`: `place: "none"`, `title: "Tabs"`, `cloned_from: { name: "tabs", version: "0.1.16" }`. Added: `drag()`, `step()` (including `hc label` adoption + `tab.rename` on space drops, guarded by `checking()`), the reorder fade and line, the bar's mouse-up for the grip, the arrows, `go()`, `canShow()`, `watchPeek()`, the windows in `windows.js`, the history in `nav.js`, and a `nextCommand()` loop that takes `resume`, `back`, `forward`, `close` and `minimize`. Window icons `win-close.svg`, `win-max.svg`, `win-min.svg`, `win-restore.svg` (Windows only).
- **`mods/pane-dnd`**: a `mod.clone` of the shipped `pane` at 0.1.16. `mod.json`: `place: "none"`, `title: "Pane header"`, `cloned_from: { name: "pane", version: "0.1.16" }`. Added: `drag()` (passing `movers` and `tabName` for both split and lone panes) and the header's mouse-down and mouse-up. Icons `close.svg`, `split-right.svg`, `split-down.svg`, `zoom.svg`, `unzoom.svg`.
- **`mods/agent-window`**: new, with `keepSpace` from the shipped `peek`. `mod.json`: `place: "none"`, `title: "Agent window"`. Props: `terminal`, `part` (`bar`, `left`, `right`, `bottom` or `outline`), and `overlay` from the app. The bar also gets `frame`, `back`, `small`, `peek` (it took the place of a peek, so it closes that) and `old` (the id of the window it takes the place of). `resize.js` has the arithmetic of a drag. Reads `agents()`, and the longer `terminals()`, `panes()` and `spaces()` only for a terminal that is not an agent with a pane. Optional: shared `pokemon-agents` and `pokemon-agents.portraits`.
- **`mods/tab-drop`**: new. `mod.json`: `place: "none"`, `title: "Tab drop zones"`. Props: `bar` (the tab bar's mod name), `terminal`, `target`, `movers`, `tabName`, and `out`. Matches the spaces sidebar via `isSpacesBlock` (`id === "spaces"`, `mod === "spaces"`, or `mod === "spaces-machines"`) and renders a scrollable `"Move to space"` target list. Sets its height to `window.viewport_size().height / settings().zoom`.
- **Keys** `keys.json`: `cmd-ctrl-left` runs `tabs-dnd.back`, `cmd-ctrl-right` `tabs-dnd.forward`, `cmd-w` `tabs-dnd.close` and `cmd-m` `tabs-dnd.minimize`. Add them to the `global` section of the person's own `keys.json`. Do not replace the file.
- **herdr functions**: `agents`, `terminals`, `spaces`, `panes`, `focused`, `run`, `hc`, `checking`, `openOverlay`, `closeOverlay`, `shared`, `setShared`, `layout`, `theme`, `settings`, `window`, `props`, `home`, `nextCommand`.
- **Commands**: `tab.move`, `tab.select`, `tab.rename`, `tab.close`, `terminal.park`, `terminal.keep`, `pane.swap`, `pane.focus`, `pane.split`, `pane.zoom`, `pane.close`, `space.select`, `overlay.close`, and the panel commands `layout.select`, `layout.show`, `layout.hide`.
- **Shipped art and mods used**: `mods/pane/close.svg`, `mods/workspace-chrome/chevron-left.svg`, `mods/workspace-chrome/chevron-right.svg`, `mods/workspace-chrome/spinner.svg`, `mods/files/file.svg`, `mods/changes/changes.svg`, and the `menu` and `new-menu` overlays.
- Reads no files, uses no network; runs `hc label` only when dropping onto another space.

## Watch out

- `overlay.close` without an id closes the top dialog or popup and leaves windows alone. The names in `herdr-app status` `overlays` are not ids.
- Do not read `focused()` on every render. It also changes on every text selection. Read it only when `panes()` has no focused pane.
- A mod cannot stop the first frame of the peek. Herdr opens it and draws it in one step, and `link_handlers` get web links and file paths, not terminal addresses. Hide the change: same place, same size, and close the peek only after the window is drawn. If you close it first, the window blinks and the agent is resized three times.
- Do not give the floating window a `key`. Herdr would open it where it was last dropped, whatever `at` says, and a window that replaces another by key loses the keyboard too.
- Set `resizable: false` on the window's column and row. Else Herdr's own divider handles cover the strips, and in a window they do nothing.
- A window cannot take its size from a mod in it, and `layout.resize` does not reach it. Do not open it again during the drag either: each time the agent draws its whole screen again, and the window blinks.
- Mods cannot import from each other's folders. That is why `agent-window` asks `tabs-dnd` for a window through a shared value.
- `pane.close` with a floating window active closes the pane under it, and ends the agent there. So `cmd-w` must go through `tabs-dnd.close`.
- A popup with `at: {x: 0, y: 0}` sits 8px from the corner. Take its place from the event's `bounds`.
- Herdr draws nothing while its window is covered, so a peek or an old window stays in `overlays` until it shows again.
- `focused().agent` is the agent the sidebar marks. It is also set while a peek is open.
- `setTimeout` never fires in a mod. Use `cx.sleep`.
- Do not wait for the next render to learn that the peek closed. A covered window can draw late. Use a short `cx.sleep` loop.
- Do not animate the `agent-window` bar. A redraw of any mod redraws the whole window.
- Mods get no drag and drop events. A drag here is a press on one element and a release on another. A press that leaves its element (`on_hover(false)` while pressed) opens the overlay. The overlay then gets the release.
- The overlay is only as tall as its content. Set its height from the viewport, divided by the zoom, or the lower half of the window has no zones.
- Relabeling or keeping a terminal that still has a pane does nothing. Park first, then wait until `panes()` no longer lists the terminal, then `terminal.keep` or `hc label`. `terminal.keep` only places right of or under the focused pane, so left and top need a `pane.swap` after it.
- Labels written with `hc label` must strip any `<machine>/` prefix from remote space ids (`m.space.split("/").pop()`), while looking up the newly adopted tab in `spaces()` must preserve that `<machine>/` prefix.
- Matching the spaces sidebar by `isSpacesBlock(n)` (`n.id === "spaces" || n.content?.mod === "spaces" || n.content?.mod === "spaces-machines"`) ensures `"Move to space"` works alongside `machine-switch` (`spaces-machines`) or cloned spaces mods.
- In `tab-drop`, keep `n.content?.mod === bar && out` guarded ahead of `n.content?.mod === bar`, returning inert `el` when `!terminal`, so lone-pane drags do not trigger `tabs-dnd.resume`.
- `tabs-dnd` finishes moves from its render, so the move needs the tab bar on screen.
- The app does not tell mods which pane its grip carries. The grip fallback moves the focused pane. A text selection released on the bar triggers it too. No highlight shows during a grip drag.
- The names are fixed in the code: `bar: "tabs-dnd"` in `tabs-dnd` and `pane-dnd`, the commands `tabs-dnd.resume`, `tabs-dnd.back` and `tabs-dnd.forward`, the mod name `agent-window` in `windows.js`, the icon paths `mods/tabs-dnd/` and `mods/pane-dnd/`, and the shared keys `tab-drop.move`, `agent-window.open`, `agent-window.want` and `agent-window.frame`. A rename must change all of them.
- `tabs-dnd` and `pane-dnd` stay at 0.1.16. They miss later changes to the shipped `tabs` and `pane`.

## Done when

- `herdr-app do terminal.peek --terminal <address>` ends with one floating window and no dialog, and the terminal gets one resize at most. A second run adds no window.
- A drag of each edge and corner changes only the sides it should, also with the app zoomed in. After a double-click on the title bar twice, the window has its old size and place.
- With a floating window active, `herdr-app do tabs-dnd.close` closes it, and `hc ls` still lists every terminal.
- After visits to three panes, `herdr-app do tabs-dnd.back` twice and `tabs-dnd.forward` once shows the second pane.
- `herdr-app check` passes for `mods/tabs-dnd`, `mods/agent-window`, `mods/tab-drop` and `mods/pane-dnd`.
- `herdr-app do layout.switch --name main-dnd` shows the window, and `herdr-app status` shows `errors: []`.
- A tab pressed and released on another tab moves there, and `herdr-app ls` shows the new order.
- A tab that is not shown, dropped on the right half of the pane area, appears as a pane right of the focused pane. Dropped on the left half, it appears left of it.
- In a tab with two panes, a pane header dragged to the tab bar becomes a new tab, and the old tab keeps one pane.
- A header drag that ends outside the tab bar or a space row changes nothing.
- Dragging a tab or a pane header (split or lone) over the Spaces sidebar (with `spaces` or `spaces-machines`) opens the `"Move to space"` list, and releasing over another space on the same machine moves it there as one new tab (preserving any custom tab name).
