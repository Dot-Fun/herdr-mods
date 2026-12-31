# Floating agent windows

When an agent names another terminal, such as `t7` or `build-box/t7`, Cmd-click the address. That agent opens in a window over your tab. You can read it and type in it there, and you do not leave your tab.

![Two floating windows over a tab. The agent under them named the addresses build-box/t1 and t6](floating-windows.png)

In the picture, the agent in the tab named `build-box/t1` and `t6`, and a click on each opened its window. `build-box/t1` has a tab of its own, so its button is **Go to**. `t6` is a helper without one, so its button is **Keep**.

[Navigator](../README.md) has the steps to add it.

## Use it

Cmd-click (Ctrl-click on Linux and Windows) a live terminal address in any terminal, or click a helper in the Agents list. Herdr would show its peek, a dialog that covers the tab. `tabs-dnd` closes the peek and opens a floating window instead.

- Click in the window to type in it. Drag it by its title bar. It stays open until you close it, and it stays when you change tabs. Herdr remembers its spot.
- The title bar shows the agent's space and tab, its address and its status. If you use the `pokemon-agents` mod, it also shows the Pokémon the agent has there.
- **Go to** shows the agent in its own tab. A helper without a pane has **Keep**, which gives it a tab. Both close the window.
- **Go to** is dim for a machine that is off in [Machine Switch](../../machine-switch/README.md), because that sidebar would send you back.
- A second click on the same address brings its window to the front.

## Known limits

- **Addresses only.** Herdr makes a link of a live terminal address. An agent's name, and the address of a finished terminal, are not links. A mod cannot change that, and it cannot open a window on hover.
- **One click before you type.** Herdr does not give a floating window the keyboard when it opens.
- **One size at a time.** A terminal has one size. While a floating window shows it, its own pane shows it at the smaller size. The pane's size comes back when you close the window or click in the pane.
- **Right-click in a floating window.** If the window does not have the keyboard yet, the first right-click can close its own menu. Click in the window first.
