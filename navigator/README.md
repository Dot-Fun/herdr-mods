# Navigator

Move tabs and panes, open agents over your tab, and go back and forward in the [Herdr](https://herdr.dev) desktop app. It is a tab bar and pane headers with three features:

- [Drag tabs and panes](docs/drag.md): put a tab or a pane somewhere else with the pointer.
- [Floating agent windows](docs/floating-windows.md): Cmd-click an address such as `t7` to open that agent over your tab, in a window you can resize, zoom and minimize as on a Mac.
- [Back and Forward](docs/back-and-forward.md): go through the panes you looked at.

![The server tab dragged over the right half of the pane area. The right half lights up, and the sidebar lists the spaces it can move to](preview.png)

The entry has a layout and four mods:

- `layouts/main-dnd.json`: Herdr's own `main` layout (app version 0.1.16) with the tab bar set to `tabs-dnd` and the pane headers set to `pane-dnd`.
- `mods/tabs-dnd`: a copy of Herdr's `tabs` mod with tab drag, Back and Forward, and floating windows added.
- `mods/agent-window`: the title bar and edges of a floating window.
- `mods/pane-dnd`: a copy of Herdr's `pane` header mod with header drag added.
- `mods/tab-drop`: the drop zones that cover the window while you drag.

The mods read no files and use no network. Dragging onto another space runs `hc label` via herdr-core to move the terminal; every other gesture runs only Herdr commands.

## Add it

Ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/navigator
```

To add it by hand:

1. Clone the repository: `git clone https://github.com/Dot-Fun/herdr-mods.git`.
2. Copy the four mod folders: `cp -R herdr-mods/navigator/mods/* ~/.config/herdr-app/mods/`.
3. Copy the layout: `cp herdr-mods/navigator/layouts/main-dnd.json ~/.config/herdr-app/layouts/`.
4. Check each mod: `herdr-app check ~/.config/herdr-app/mods/tabs-dnd`, then the same for `agent-window`, `tab-drop` and `pane-dnd`.
5. Show the layout: `herdr-app do layout.switch --name main-dnd`.
6. Add the four lines in this entry's `keys.json` to the `global` section of `~/.config/herdr-app/keys.json`, in place of the `cmd-w` and `cmd-m` lines there. They are for Back and Forward, and to close and minimize a floating window. Do not replace the whole file.

`ctrl-shift-l` switches back to your old layout. To remove the entry, delete the layout file, the four mod folders and the two Back and Forward keys, and set `cmd-w` back to `pane.close` and `cmd-m` to `window.minimize`.

### Update from `tab-drag`

This entry used to be called `tab-drag`. Nothing in an installed copy breaks, because the mod folders and the layout keep their names. Ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md. My tab-drag mod is now called navigator. Update it from herdr.dev/mods/Dot-Fun/herdr-mods/navigator, and keep my own changes to the main-dnd layout.
```

To update by hand, do steps 1, 2, 4 and 6 above. In a clone you already have, run `git pull`: the `tab-drag` folder is now `navigator`. Skip step 3 if you changed the layout, because it would replace your changes.

### In a layout of your own

1. Set the tab bar block to `{ "mod": "tabs-dnd" }`.
2. Set the pane header to `"header": { "content": { "mod": "pane-dnd" } }` in the block that shows the active tab.
3. Leave `tab-drop` and `agent-window` out of the layout. The other two mods open them.

Keep the four folder names. The code names `tabs-dnd`, `pane-dnd`, `tab-drop` and `agent-window` in several places.

## Known limits

- **Clones of shipped mods.** `tabs-dnd` and `pane-dnd` are copies of Herdr's `tabs` and `pane` mods at app version 0.1.16 (see `cloned_from` in each `mod.json`). The layout is a copy of `main` at 0.1.16. They do not get the changes that later app versions make to `tabs`, `pane` and `main`.
- The mods use art from Herdr's shipped `pane`, `workspace-chrome`, `files` and `changes` mods. Those ship with the app.

Each feature page has the limits of that feature.

## License

Apache License 2.0. See [LICENSE](../LICENSE) and [NOTICE](../NOTICE).
