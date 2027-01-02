# Agent Bell

A bell in the tab bar of the [Herdr](https://herdr.dev) desktop app counts the agents that need you, on every machine. Click it to see what each one asks, and answer from the list.

![The list under the bell. One agent asks which session store to use and shows three choices. Three more agents wait under it](preview.png)

The agents and machines in the picture are made up. The first agent asks a question with three choices, and a click on one answers it. The second has three questions, the third wants to run a command, and the fourth said what it needs. The red number counts all four.

The agents need no new instruction. They ask as they always do.

## Use it

- **Choose an answer.** One question goes out with the click. With more questions, go through them and press **Send answers**. Some questions take several choices, and most take an answer of your own.
- **Allow once** or **Deny** a command.
- **Reply** to an agent that said something. The text goes to it as a message.
- **Answer in its terminal** opens the agent's own terminal over your tab. Every kind of prompt can be answered there. You see this button when the list has no choices for a prompt.
- **Click a row** to go to that agent.
- **✓** puts away something an agent said. It moves to **Earlier** for a day. It goes there too when you visit the agent.

You can still answer in the terminal, and the request then leaves the list.

An agent that only finished is not on the list. With [Machine Switch](../machine-switch/README.md), agents on a machine that is off are not either. With [Navigator](../navigator/README.md), the terminal opens in a floating window, and Back takes you to where you were before you went to an agent.

## What works with which agent

| Agent | Choices in the list | Everything else |
| --- | --- | --- |
| Claude Code | questions, permission to run a command | its terminal |
| Codex | questions, permission to run a command | its terminal |
| Antigravity | questions | its terminal |
| Any other agent that tells Herdr it is blocked | none | its terminal |

Codex works on while its question is open, so Herdr does not show it as blocked. The bell counts it all the same.

## Add it

**Before you add it:** the mod runs `hc`, `env`, `test` and `python3`. Its script, `hooks/agent-bell`, is Python 3 without other dependencies. `install` copies it to `~/.local/share/agent-bell/` and adds hooks to `~/.claude/settings.json`, `~/.codex/hooks.json` and `~/.gemini/config/hooks.json`, if those folders exist. It keeps your own hooks and saves each old file beside the new one as `<file>.before-agent-bell`. What an agent asks is kept as a label on its terminal, so anyone who can use that `hc` can read it. For Codex and Antigravity, an answer is typed into the terminal. The mod uses no network except Herdr's own connections to your machines.

On the computer with the Herdr app, ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/agent-bell
```

Or by hand:

1. `git clone https://github.com/Dot-Fun/herdr-mods.git`
2. `cp -R herdr-mods/agent-bell/mods/agent-bell ~/.config/herdr-app/mods/`. If you use more than one app folder (`HERDR_APP_HOME`), copy it to each.
3. Herdr's own layouts are read-only. If you use one, clone it first: `herdr-app do layout.clone '{"name":"main","as":"my-main"}'`.
4. In your layout, put the `tabs` block and the bell in a row. The row takes the `size` that `tabs` had. Use `"line": true` if your tab bar has a line under it.

   ```json
   { "id": "tabs-row", "type": "row", "size": { "px": 42 }, "resizable": false,
     "children": [
       { "id": "tabs", "type": "block", "content": { "mod": "tabs" }, "size": { "weight": 1 }, "window_drag": true },
       { "id": "agent-bell", "type": "block", "content": { "mod": "agent-bell", "props": { "line": true } }, "size": { "px": 56 } } ] }
   ```

5. Add the hooks here, and on each machine that runs agents:

   ```sh
   A=~/.config/herdr-app/mods/agent-bell/hooks/agent-bell
   python3 $A install
   python3 $A install --on my-server
   ```

6. Codex asks you once on each machine to review the new hooks. It does not run them before that.

Without step 5 the bell still counts blocked agents, and you answer in their terminals. Agents that were already running may need a restart to get the hooks. `uninstall` takes the hooks out again.

## After an update of an agent

```sh
python3 ~/.local/share/agent-bell/agent-bell check
```

This starts a throwaway Claude Code, Codex and Antigravity, has each ask two questions, answers them, and looks at what the agent got. It takes about two minutes and uses a little of your plan. If one fails, its adapter needs a change: `hooks/claude.py`, `hooks/codex.py` or `hooks/agy.py`. Until then, a question that the adapter does not know shows **Answer in its terminal**. The reason is in `~/.local/state/agent-bell/errors.log`.

## What an agent says

Any script can put a sentence on the bell for the agent that runs it:

```sh
hc label "$HC_TERMINAL_ID" "bell.say=Photo upload: I need access to the storage account." "bell.said=$(date +%s)000"
```

## Known limits

- Plans to approve, edits, sign-ins, and the question whether to trust a folder have no choices in the list. Nor has a command that the list cannot show whole and exactly as it is.
- An agent that ends its turn with a question in plain text looks finished to Herdr. It is not on the list.
- If you skip a Codex question in its terminal, it stays on the list until you press ✓.
- An agent outside Herdr, or on a machine that Herdr cannot reach, is not on the list.

## License

Apache License 2.0. See [LICENSE](../LICENSE).
