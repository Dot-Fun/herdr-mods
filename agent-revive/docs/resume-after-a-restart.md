# Resume after a restart

After a reboot, a power cut or a crash, each agent comes back in its own terminal and its own session, and goes on with its work.

![An agent that is back after a restart and goes on from its own note, beside the panel with the lights of three machines](resume-after-a-restart.png)

A light turns green when an agent has reported that it is back. Here everyone on `studio` is back, and three agents on `build-box` are still on their way.

## What happens

1. Herdr gives each terminal a new shell, at the same address.
2. Agent Revive starts the agent in it, four at a time, so that a cold machine is not overloaded.
3. If the agent asks whether to trust the folder it worked in before, Agent Revive answers yes.
4. The agent gets a message: the machine restarted, check what was cut off, start again everything you had running, and continue. After a [planned restart](restart-a-machine.md) the message points to the notes that the agent wrote before.
5. The agent reports back, and its light turns green.

## What comes back

| | Claude Code | Codex | Antigravity |
|---|---|---|---|
| Terminal, address, tab, parent agent | yes | yes | yes |
| Session, folder, flags | yes | yes | yes |
| Model and effort, also when changed during the session | yes | yes | the flags only |
| Open goal | yes | yes, as its goal mode | not checked |
| Session name, jobs made with `CronCreate` | yes | | |
| Servers, watchers, loops, subagents | the agent starts them again | the agent starts them again | the agent starts them again |
| Text typed but not sent | no | no | no |
| Messages still in an agent's queue | not checked | not checked | not checked |

There is nothing to press. This works for Claude Code, Codex and Antigravity, and for agents that another agent started in the background.

`hc-revive status` shows who is back, and why an agent is not.

## Good to know

- On a Mac, log in after the restart. Herdr must open at login, because its mod starts the check.
- If the line says `agent check failed`, the last check on this Mac ended with an error. Point at it to read the error. The next check is two minutes later. A failed check on another machine does not show there.
- A session is never guessed. It comes from the process that ran in that terminal.
- An agent that starts less than two minutes before a power cut can be missed.
- An agent you quit less than five minutes before a restart comes back too.
- Each agent that comes back runs one short turn, also one that had nothing left to do.
- An agent whose folder is gone, or that does not start, turns red with the reason. The command to try is in `~/.local/state/hc-revive/go/<terminal>`.
- Programs that are not agents, such as a dev server, do not come back by themselves. The agent that ran them starts them again. After a power cut there are no notes, so it goes by its own conversation.
- One agent that you end with `kill -9` stays gone. Only the loss of the machine or of Herdr Core brings agents back.
