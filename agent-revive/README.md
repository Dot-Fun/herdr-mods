# Agent Revive

Take a machine down, bring it back, and find every agent where you left it. For [Herdr](https://herdr.dev), on macOS and Linux.

- **[Restart a machine](docs/restart-a-machine.md)**: one button asks every agent on a machine to tidy up, and a light for each turns green when it is ready.
- **[Resume after a restart](docs/resume-after-a-restart.md)**: after a reboot or a power cut, each agent comes back in its own terminal and session, and goes on.

[![Each agent has a light that turns green when it is ready](docs/restart-a-machine.png)](docs/restart-a-machine.md)

It works for Claude Code, Codex and Antigravity.

## Add it

**Before you add it:** the mod runs `hc-revive`, a Python 3 script without other dependencies. It runs `hc`, `ps`, and on macOS `lsof` and `sysctl`. It reads `~/.claude/sessions/`, the names of the folders in `~/.claude/projects/`, and the first line of open Codex session files. It writes to `~/.local/state/hc-revive/` and copies itself to `~/.local/bin/hc-revive`. It types into terminals with `hc send`, turns on `hc keep` for agent terminals, and presses keys only at the question whether to trust a folder. It uses no network except Herdr's own connections to your machines.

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

## License

Apache License 2.0. See [LICENSE](../LICENSE).
