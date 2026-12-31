# Floating agent windows

When an agent names another terminal, such as `t7` or `build-box/t7`, Cmd-click the address. That agent opens in a window over your tab. You can read it and type in it there, and you do not leave your tab.

![A floating window over a tab. The agent under it named the address t2, and t2 asks a question in the window](floating-windows.png)

In the picture, the agent in the tab named `t2` on the last line, and a click on it opened the window. `t2` is a helper without a tab of its own, so its button is **Keep**. An agent with a tab has **Go to** there.

[Navigator](../README.md) has the steps to add it.

## Use it

Cmd-click (Ctrl-click on Linux and Windows) a live terminal address in any terminal, or click a helper in the Agents list. Herdr would show its peek, a dialog that dims the window until you close it. `tabs-dnd` puts a floating window in its place.

- Click in the window to type in it. Drag it by its title bar. It stays open until you close it, and it stays when you change tabs.
- The title bar shows the agent's space and tab, its address and its status. If you use the `pokemon-agents` mod, it also shows the Pokémon the agent has there.
- **Go to** shows the agent in its own tab. A helper without a pane has **Keep**, which gives it a tab. Both close the window.
- **Go to** is dim for a machine that is off in [Machine Switch](../../machine-switch/README.md), because that sidebar would send you back.
- A window opens in the middle, at 80% of the width and height. With others open, it opens a little lower and to the right.
- A second click on the same address brings its window to the front, back in the middle.

## Known limits

- **Addresses only.** Herdr makes a link of a live terminal address. An agent's name, and the address of a finished terminal, are not links. A mod cannot change that, and it cannot open a window on hover.
- **A short dim.** Herdr draws its peek for a frame or two before the window takes over. The window has the same place and size as the peek, so that the text does not jump. That is also why it does not open where you last dropped it.
- **One click before you type.** Herdr does not give a floating window the keyboard when it opens.
- **One size at a time.** A terminal has one size. While a floating window shows it, its own pane shows it at the smaller size. The pane's size comes back when you close the window or click in the pane.
- **Right-click in a floating window.** If the window does not have the keyboard yet, the first right-click can close its own menu. Click in the window first.
