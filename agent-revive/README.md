# Agent Revive

Take a machine down, bring it back, and find every agent where you left it. For [Herdr](https://herdr.dev), on macOS and Linux.

![Agent Revive: one light for each agent, green when it is ready](preview.png)

After a reboot, a power cut or a crash, Herdr gives each terminal an empty shell. Agent Revive puts each agent back in its own terminal, in its own session, answers Claude's "Trust this folder?" question, and tells the agent that the machine restarted and that it should go on.

Before a planned restart, one button asks every agent on a machine to tidy up. Each agent has a light. It turns green when that agent says it is ready. When all are green, the machine is safe to take down. After the restart the lights turn green again as the agents report back.

It resumes Claude Code, Codex and Antigravity, also the ones that other agents started in the background.

## Use it

Click the line at the right end of the status bar, for example `↻ 23 agents saved`. The panel lists your machines.

1. Press **Prepare to restart** on a machine. Every agent there gets a message.
2. Wait for **All clear. Safe to restart.** Agents that hold it up are listed by name. Click one to go to it.
3. Restart the machine. The agents come back by themselves, four at a time.

**Call it off** tells the agents to go on.

The same from a terminal on that machine:

```sh
hc-revive drain     # ask every agent to tidy up
hc-revive status    # who is ready, who is back
hc-revive cancel    # call it off
```

If a machine goes down without a warning, there is nothing to do. The agents come back in the same way.

## Add it

**Before you add it:** the mod runs `hc-revive`, a Python 3 script without other dependencies. It runs `hc`, `ps`, and on macOS `lsof` and `sysctl`. It reads `~/.claude/sessions/`, the names of the folders in `~/.claude/projects/`, and the first line of open Codex session files. It writes to `~/.local/state/hc-revive/` and copies itself to `~/.local/bin/hc-revive`. It types into terminals with `hc send`, turns on `hc keep` for agent terminals, and presses keys only at Claude's trust question. It uses no network except Herdr's own connections to your machines.

On the Mac with the Herdr app, ask your Herdr agent:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/Dot-Fun/herdr-mods/agent-revive
```

Or by hand:

1. `git clone https://github.com/Dot-Fun/herdr-mods.git`
2. `cp -R herdr-mods/agent-revive/mods/agent-revive ~/.config/herdr-app/mods/`. If you use more than one app folder (`HERDR_APP_HOME`), copy it to each.
3. Herdr's own layouts are read-only. If you use one, clone it first: `herdr-app do layout.clone '{"name":"main","as":"my-main"}'`.
4. Put the mod in a block of your layout. It only runs while a layout shows it. For example, replace the `status` block with this row:

   ```json
   { "id": "status-row", "type": "row", "size": { "px": 28 }, "resizable": false,
     "children": [
       { "id": "status", "type": "block", "content": { "mod": "workspace-status" }, "size": { "weight": 1 } },
       { "id": "agent-revive", "type": "block", "content": { "mod": "agent-revive" }, "size": { "px": 190 } } ] }
   ```

5. Add Herdr to your login items, so that it opens after a restart.

On each Linux machine, for each user that runs agents:

```sh
scp hc-revive my-server: && ssh my-server 'python3 hc-revive install && rm hc-revive'
```

This enables a user timer, and `herdr-core.service` if there is none. The user needs `loginctl enable-linger`. The machine then shows in the panel.

## What it costs

There is no background process. A check runs every two minutes and takes about 0.1 seconds. It looks through the processes only when a terminal, a session or a turn changed, or every ten minutes. The panel reads other machines only while it is open, or while one of them is under way.

## Good to know

- An agent that starts less than two minutes before a power cut can be missed.
- An agent you quit less than five minutes before a restart comes back too.
- A session is never guessed. It comes from the process that ran in that terminal.
- An agent whose folder was deleted, or that does not start, shows in red with the reason. The command to try is in `~/.local/state/hc-revive/go/<terminal>`.
- Programs that are not agents, such as a dev server, do not come back. The message tells each agent to check what it had running.
- Closing one agent with `kill -9` does not bring it back. Only the loss of the machine or of Herdr Core does.
- Each agent that comes back runs one short turn, to report and to look at its work.

## License

Apache License 2.0. See [LICENSE](../LICENSE).
