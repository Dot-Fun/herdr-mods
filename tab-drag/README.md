# Tab Drag

Drag tabs and panes in the [Herdr](https://herdr.dev) desktop app. Drag a tab along the tab bar to put it in a new place. Drag a tab down onto the pane area to split the shown tab with it. Drag a pane up to the tab bar to give it a tab of its own. Drag a tab or pane header onto the Spaces sidebar to move it to another space on the same machine.

It also opens agents in floating windows. When an agent names another terminal, such as `t7` or `build-box/t7`, Cmd-click the address. That terminal opens in a window over your tab, and you can read it and type in it there. Back and Forward buttons in the tab bar take you through the panes you looked at, as in a web browser.

![Tab Drag: a split tab with pane headers, three tabs, and the Back and Forward arrows before them](preview.png)

The entry has a layout and four mods:

- `layouts/main-dnd.json`: Herdr's own `main` layout (app version 0.1.16) with the tab bar set to `tabs-dnd` and the pane headers set to `pane-dnd`.
- `mods/tabs-dnd`: a copy of Herdr's `tabs` mod with tab drag, Back and Forward, and floating windows added.
- `mods/agent-window`: the title bar of a floating window.
- `mods/pane-dnd`: a copy of Herdr's `pane` header mod with header drag added.
- `mods/tab-drop`: the drop zones that cover the window while you drag.

The mods read no files and use no network. Dragging onto another space runs `hc label` via herdr-core to move the terminal; every other gesture runs only Herdr commands.

## Add it

Ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/tab-drag
```

To add it by hand:

1. Clone the repository: `git clone https://github.com/Dot-Fun/herdr-mods.git`.
2. Copy the four mod folders: `cp -R herdr-mods/tab-drag/mods/* ~/.config/herdr-app/mods/`.
3. Copy the layout: `cp herdr-mods/tab-drag/layouts/main-dnd.json ~/.config/herdr-app/layouts/`.
4. Check each mod: `herdr-app check ~/.config/herdr-app/mods/tabs-dnd`, then the same for `agent-window`, `tab-drop` and `pane-dnd`.
5. Show the layout: `herdr-app do layout.switch --name main-dnd`.
6. For the Back and Forward keys, add the two lines in this entry's `keys.json` to the `global` section of `~/.config/herdr-app/keys.json`. Do not replace the whole file.

`ctrl-shift-l` switches back to your old layout. To remove the entry, delete the layout file, the four mod folders and the two keys.

### In a layout of your own

1. Set the tab bar block to `{ "mod": "tabs-dnd" }`.
2. Set the pane header to `"header": { "content": { "mod": "pane-dnd" } }` in the block that shows the active tab.
3. Leave `tab-drop` and `agent-window` out of the layout. The other two mods open them.

Keep the four folder names. The code names `tabs-dnd`, `pane-dnd`, `tab-drop` and `agent-window` in several places.

## Gestures

| Gesture | Where you let go | What happens |
| --- | --- | --- |
| Press a tab and move along the bar | Another tab | The tab moves to that place. A 2px line shows where it lands, and the dragged tab fades. |
| Press a tab and move off the bar | The pane area | The tab's terminal splits the shown tab. The half nearest the pointer lights up. |
| Press a tab and move off the bar | Another space in the Spaces sidebar | The tab moves to that space as a new tab (all its panes stay together, and custom tab names are kept). Same machine only. |
| Press a tab, move off the bar and come back | The tab bar | The drag goes on as a reorder. |
| Press a pane header and move off it | The tab bar | The pane leaves its tab and gets a new tab (split tabs only). The tab bar lights up. |
| Press a pane header (split or lone) and move off it | Another space in the Spaces sidebar | The pane moves to that space as a new tab (preserving a lone tab's custom name). Same machine only. |
| Press the app's own grip at the top of a pane | The tab bar | The focused pane gets a new tab. See Known limits. |
| Any drag | Anywhere else | Nothing changes. |

Click, double-click and right-click on tabs work as in Herdr's own tab bar. So do the pane header buttons: split right, split down, zoom and close.

### Where the split goes

The pane area has four drop zones: left, right, top and bottom. The zone is the edge of the whole pane area nearest the pointer. The new pane goes beside the pane that has focus in the shown tab, not beside the pane under the pointer:

- Right or bottom: the new pane goes right of, or under, the focused pane.
- Left or top: the new pane goes right of, or under, the focused pane, and then swaps places with it.

Only one terminal moves when splitting: the dragged tab's focused pane, or its first pane. Other panes in the dragged tab stay where they are. A drop of the shown tab onto itself does nothing on the pane area. (Dragging a tab to another space moves all of its panes together.)

## Floating windows

Cmd-click (Ctrl-click on Linux and Windows) a live terminal address in any terminal, or click a helper in the Agents list. Herdr would show its peek, a dialog that covers the tab. `tabs-dnd` closes the peek and opens a floating window instead.

![Two floating windows over a tab. The agent under them named the addresses build-box/t1 and t6](floating-windows.png)

In the picture, the agent in the tab named `build-box/t1` and `t6`, and a click on each opened its window. `build-box/t1` has a tab of its own, so its button is **Go to**. `t6` is a helper without one, so its button is **Keep**.

- Click in the window to type in it. Drag it by its title bar. It stays open until you close it, and it stays when you change tabs. Herdr remembers its spot.
- The title bar shows the agent's space and tab, its address and its status. If you use the `pokemon-agents` mod, it also shows the Pokémon the agent has there.
- **Go to** shows the agent in its own tab. A helper without a pane has **Keep**, which gives it a tab. Both close the window.
- **Go to** is dim for a machine that is off in Machine Switch, because that sidebar would send you back.
- A second click on the same address brings its window to the front.

## Back and Forward

The arrows are at the left of the tab bar, as in the first picture on this page. A tooltip names the place each one goes to. `cmd-ctrl-left` and `cmd-ctrl-right` do the same.

- A pane becomes a step if you stay on it for half a second.
- A new move after Back clears the steps forward of it.
- Closed panes, and panes on a machine that is off, are skipped.
- Each Herdr window keeps its own last 50 steps, until it closes or the mod reloads.

## Known limits

- **Addresses only.** Herdr makes a link of a live terminal address. An agent's name, and the address of a finished terminal, are not links. A mod cannot change that, and it cannot open a window on hover.
- **One click before you type.** Herdr does not give a floating window the keyboard when it opens.
- **One size at a time.** A terminal has one size. While a floating window shows it, its own pane shows it at the smaller size. The pane's size comes back when you close the window or click in the pane.
- **Right-click in a floating window.** If the window does not have the keyboard yet, the first right-click can close its own menu. Click in the window first.

- **Grip drop on the tab bar.** The app does not tell mods which pane its grip carries. So the tab bar moves the focused pane. A text selection that you let go over the tab bar also triggers it. No highlight shows during a grip drag. The header drag has none of these faults, so use the header when you can.
- **Clones of shipped mods.** `tabs-dnd` and `pane-dnd` are copies of Herdr's `tabs` and `pane` mods at app version 0.1.16 (see `cloned_from` in each `mod.json`). The layout is a copy of `main` at 0.1.16. They do not get the changes that later app versions make to `tabs`, `pane` and `main`.
- **A pane alone in its tab** cannot be dragged out to a new tab on the tab bar (it already has one), though you can drag its header onto another space on the same machine.
- **Space moves stay on the same machine.** A terminal cannot cross machines, so the `"Move to space"` drop zone lists only other spaces on the dragged terminal's machine. Compatible with `spaces`, `spaces-machines`, or any layout block with `"id": "spaces"`.
- **A move must finish within 10 seconds (5 seconds for pane splits).** The tab bar finishes each move one step at a time. It drops a move that takes longer.
- The mods use art from Herdr's shipped `pane`, `workspace-chrome`, `files` and `changes` mods. Those ship with the app.

## License

Apache License 2.0. See [LICENSE](../LICENSE) and [NOTICE](../NOTICE).
