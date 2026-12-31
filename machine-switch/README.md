# Machine Switch

A switch on each machine's row in the Spaces sidebar of the [Herdr](https://herdr.dev) desktop app. Switch a machine off and its spaces fold away. The machine stays in the list, drawn dim, and one click on the switch brings it back.

![Machine Switch: one machine off, two machines on](preview.png)

The machines in the picture are made up. `build-box` is off: its row is dim, its two spaces are gone from the list, and the knob of its switch is grey and on the left. `gpu-server` and `staging` are on: their knobs are green and on the right, and their spaces show. The Agents list still shows the agents on `build-box` (see Hide the machine's agents too).

Use it when you have many machines and want to see only some of them. Nothing is disconnected. A machine that is off stays connected, and its terminals and agents keep running.

The entry has one mod, `mods/spaces-machines`. It is a changed copy of Herdr's `spaces` mod.

**Before you add it:** the mod runs the same programs as Herdr's `spaces` mod: `hc` (herdr-core) to list machines, and `git` to read each space's branch. It also runs `sh` to write two small files in `~/.config/herdr-shared/`. It does not use the network.

## Add it

Ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/machine-switch
```

To add it by hand:

1. Clone the repository: `git clone https://github.com/Dot-Fun/herdr-mods.git`.
2. Copy the mod: `cp -R herdr-mods/machine-switch/mods/spaces-machines ~/.config/herdr-app/mods/`.
3. Herdr's own layouts are read-only. If you use one, clone it first: `herdr-app do layout.clone '{"name":"main","as":"my-main"}'`.
4. In your layout file, change the sidebar block's `"mod": "spaces"` to `"mod": "spaces-machines"`.
5. Check the mod: `herdr-app check ~/.config/herdr-app/mods/spaces-machines`.

## Use it

| Where | What to do |
| --- | --- |
| Wide sidebar | Click the switch on a machine's row. It sits between the machine's name and its `+`. |
| Narrow sidebar (the icon rail) | Right-click the machine's icon. |

"This computer" has no switch. It always shows.

To change the order of the machines, drag a machine's row onto another machine's row. A line shows where the machine lands. Release outside the sidebar to cancel.

## All windows stay the same

Every Herdr window on one computer shows the same machines on and off, in the same order. Switch a machine in one window and the other windows follow in a few seconds.

Each window has its own shared state, so the mod also keeps both lists in files: `~/.config/herdr-shared/machines-hidden.json` and `~/.config/herdr-shared/machines-order.json`. Each file holds a JSON array of machine names. You can edit a file by hand and the windows follow.

## Hide the machine's agents too

The mod stores the names of the machines that are off in shared state, under the key `machines.hidden`, and their order under `machines.order`. Any mod can read them. The sidebar's spaces list reads it. Herdr's `agents` mod does not, so agents on a machine that is off still show in the Agents list.

To hide them, clone the mod that lists your agents and filter its list. An agent on another machine has an address such as `build-box/t7`.

```js
const off = shared("machines.hidden") ?? [];
const list = agents().filter(a => !off.includes(a.address.split("/").slice(0, -1)[0]));
```

[Navigator](../navigator/README.md) follows the same key. Its Back and Forward skip panes on a machine that is off, and **Go to** in its floating windows is dim for an agent there.

With no `machines.hidden` value, nothing is hidden. The filter is safe in a mod that runs without Machine Switch.

## Keys that skip hidden machines

The mod listens for commands that ignore machines switched off:

- `spaces-machines.space_new` — opens a new space on the focused visible machine (falling back to "This computer" if focus ever lands on a machine that is off).
- `spaces-machines.space_next` and `spaces-machines.space_prev` — step through visible spaces only, in sidebar order.
- `spaces-machines.space_select_1` through `spaces-machines.space_select_9` — jump to the Nth visible space.

Bind them in `keys.json` in place of `space.new`, `space.next`, `space.prev`, and `space.select:1..9`. If a machine is switched off while one of its spaces is active (or closing a space lands on a machine that is off), focus moves back to a visible space automatically.

## Known limits

- The status bar still counts the agents of every machine.
- Herdr's shipped `picker` (`Cmd+P`) still lists spaces and `+ new space on <machine>` for machines that are off unless cloned and filtered on `machines.hidden`.
- Herdr's own sound and toast for an agent that needs you still come from a machine that is off.
- The green status dot on remote machine rows is gone. The switch sits in its place. A machine that is not connected still shows its state as text.
- The mod is a copy of `spaces` from Herdr 0.1.16. It does not get Herdr's later changes to `spaces`.

## License

Apache License 2.0. See [LICENSE](../LICENSE). `spaces-machines` is a changed copy of a mod that ships with Herdr. See [NOTICE](../NOTICE).
