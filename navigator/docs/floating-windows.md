# Floating agent windows

When an agent names another terminal, such as `t7` or `build-box/t7`, Cmd-click the address. That agent opens in a window over your tab. You can read it and type in it there, and you do not leave your tab.

![A floating window over a tab. The agent under it named the address t2, and t2 asks a question in the window. Another window is minimized in the status bar](floating-windows.png)

In the picture, the agent in the tab named `t2`, and a click on it opened the window. `t2` is a helper without a tab of its own, so its button is **Keep**. An agent with a tab has **Go to** there. The window of `website` is minimized, at the bottom.

[Navigator](../README.md) has the steps to add it.

## Use it

Cmd-click (Ctrl-click on Linux and Windows) a live terminal address in any terminal, or click a helper in the Agents list. Herdr would show its peek, a dialog that dims the window until you close it. `tabs-dnd` puts a floating window in its place.

The window works like a window on a Mac:

| To | Do this |
| --- | --- |
| Type in it | Click in it. The three buttons get their colors when the window has the keyboard. |
| Move it | Drag the title bar. |
| Resize it | Drag any edge or corner. Hold Option to resize both sides at once, or Shift to keep the proportions. |
| Make it as large as Herdr, and back | Double-click the title bar, or press the green button. |
| Minimize it | Press the yellow button, or Cmd+M. Its title bar stays in the status bar with the agent's status. Click it to open the window again. |
| Close it | Press the red button, or Cmd+W. The agent keeps running. |

![A drag of the bottom right corner. An outline shows how large the window will be](floating-windows-resize.png)

While you drag an edge, an outline shows the new size. The window takes it when you let go.

- A window stays open until you close it, and it stays when you change tabs. The next one opens with the last size and place you gave a window. The first one opens in the middle, at 80% of the width and height. With others open, it opens a little lower and to the right.
- A second click on the same address brings its window to the front, or back from the status bar.
- **Go to** shows the agent in its own tab. A helper without a pane has **Keep**, which gives it a tab. Both close the window.
- **Go to** is dim for a machine that is off in [Machine Switch](../../machine-switch/README.md), because that sidebar would send you back.
- The title bar shows the agent's space and tab, its address and its status. If you use the `pokemon-agents` mod, it also shows the Pokémon the agent has there.

Cmd+W and Cmd+M need the two lines `cmd-w` and `cmd-m` from this entry's [`keys.json`](../keys.json). With them, the keys act on the front floating window, and do what they always did when none is open. **Without them, Cmd+W closes the pane under the window, and ends the agent in it.**

## Known limits

- **Addresses only.** Herdr makes a link of a live terminal address. An agent's name, and the address of a finished terminal, are not links. A mod cannot change that, and it cannot open a window on hover.
- **A short dim.** Herdr draws its peek for a frame or two before the window takes over. Until you give a window another size or place, it has those of the peek, so that the text does not jump.
- **One click before you type.** Herdr does not give a floating window the keyboard when it opens. A window that you resize, zoom or open again is a new one for Herdr, so click in it before you go on typing. Until then, what you type goes to the pane under it.
- **Resized when you let go.** The window does not change while you drag. Each change makes the agent draw its whole screen again, which would flicker.
- **Cmd+W and Cmd+M need the tab bar.** In a layout without `tabs-dnd`, the two keys do nothing.
- **One size at a time.** A terminal has one size. While a floating window shows it, its own pane shows it at the smaller size. The pane's size comes back when you close the window or click in the pane.
- **Right-click in a floating window.** If the window does not have the keyboard yet, the first right-click can close its own menu. Click in the window first.
