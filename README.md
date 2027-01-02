# Herdr Mods

Mods for the [Herdr](https://herdr.dev) desktop app. Click a picture to read about the feature and how to add it.

## Navigator

> **Navigator used to be called `tab-drag`.** If you have `tab-drag`, [update to Navigator](navigator/README.md#update-from-tab-drag). It adds floating agent windows and Back and Forward.

### Floating agent windows

When an agent names another terminal, such as `t7` or `build-box/t7`, Cmd-click the address. That agent opens in a window over your tab, and you can read it and type in it there. Resize, zoom, minimize and close it as you do any window on a Mac.

[![A floating window over a tab. The agent under it named the address t2, and t2 asks a question in the window. Another window is minimized in the status bar](navigator/docs/floating-windows.png)](navigator/docs/floating-windows.md)

### Back and Forward

Two arrows in the tab bar, and two keys, take you through the panes you looked at, as in a web browser.

[![The tab bar with the Back and Forward arrows before the first tab](navigator/docs/back-and-forward.png)](navigator/docs/back-and-forward.md)

### Drag tabs and panes

Drag a tab or a pane to reorder it, split the shown tab with it, give it a tab of its own, or move it to another space.

[![The server tab dragged over the right half of the pane area. The right half lights up, and the sidebar lists the spaces it can move to](navigator/preview.png)](navigator/docs/drag.md)

## Agent Bell

A bell in the tab bar counts the agents that need you, on every machine. Click it to see what each one asks, and answer from the list. It works with Claude Code, Codex and Antigravity, and the agents need no new instruction.

[![The list under the bell. One agent asks which session store to use and shows three choices. Three more agents wait under it](agent-bell/preview.png)](agent-bell/README.md)

## Prefix Keys

A `ctrl-b` prefix, as in tmux. Press `ctrl-b`, then one key to split, move, zoom or close panes, switch tabs, open a second window, or send a pane to another space, as in the picture.

[![The list that ctrl-b m opens, with the spaces a pane can move to](prefix-keys/preview.png)](prefix-keys/README.md)

## Machine Switch

A switch on each machine's row in the Spaces sidebar. Switch a machine off and its spaces fold away. Its agents keep running, and one click brings it back.

[![A sidebar with one machine switched off and two on](machine-switch/preview.png)](machine-switch/README.md)

## Agent Revive

### Restart a machine

One button asks every agent on a machine to tidy up, and a light for each turns green when it is ready. When all are green, the machine is safe to take down.

[![An agent that has just tidied up, beside the panel with a light for each agent on three machines](agent-revive/docs/restart-a-machine.png)](agent-revive/docs/restart-a-machine.md)

### Resume after a restart

After a reboot or a power cut, each Claude Code, Codex and Antigravity agent comes back in its own terminal and session, and is told to go on. macOS and Linux.

[![An agent that is back after a restart and goes on from its own note, beside the panel with the lights of three machines](agent-revive/docs/resume-after-a-restart.png)](agent-revive/docs/resume-after-a-restart.md)

## TUI Bridge

See and prompt the agents that still run in the herdr terminal app (the TUI), on this computer and on every machine saved in `herdr machine list`.

[![Three agents on two machines, the screen of the selected one, and a prompt for it](tui-bridge/preview.png)](tui-bridge/README.md)

## Add a mod

Each folder is one entry in the Herdr mod gallery. Each entry works alone. To add one, ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/<entry>
```

Put `navigator`, `agent-bell`, `prefix-keys`, `machine-switch`, `agent-revive` or `tui-bridge` in place of `<entry>`.

## License

Apache License 2.0. See [LICENSE](LICENSE). `tabs-dnd`, `pane-dnd` and `spaces-machines` are changed copies of mods that ship with Herdr. See [NOTICE](NOTICE).
