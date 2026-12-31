# Drag tabs and panes

Drag a tab along the tab bar to put it in a new place. Drag a tab down onto the pane area to split the shown tab with it. Drag a pane up to the tab bar to give it a tab of its own. Drag a tab or a pane header onto the Spaces sidebar to move it to another space on the same machine.

![The server tab dragged over the right half of the pane area. The right half lights up, and the sidebar lists the spaces it can move to](../preview.png)

In the picture, the `server` tab is dragged over the pane area. Let go, and it splits the shown tab on the right. Let go over `website` or `docs` in the sidebar, and it moves to that space.

[Navigator](../README.md) has the steps to add it.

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

## Known limits

- **Grip drop on the tab bar.** The app does not tell mods which pane its grip carries. So the tab bar moves the focused pane. A text selection that you let go over the tab bar also triggers it. No highlight shows during a grip drag. The header drag has none of these faults, so use the header when you can.
- **A pane alone in its tab** cannot be dragged out to a new tab on the tab bar (it already has one), though you can drag its header onto another space on the same machine.
- **Space moves stay on the same machine.** A terminal cannot cross machines, so the `"Move to space"` drop zone lists only other spaces on the dragged terminal's machine. Compatible with `spaces`, `spaces-machines`, or any layout block with `"id": "spaces"`.
- **A move must finish within 10 seconds (5 seconds for pane splits).** The tab bar finishes each move one step at a time. It drops a move that takes longer.
