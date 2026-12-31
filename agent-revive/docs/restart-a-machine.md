# Restart a machine

Ask every agent on a machine to tidy up, and see when it is safe to take that machine down.

![An agent that has just tidied up, beside the panel with a light for each agent on three machines](restart-a-machine.png)

Each machine has one light for each agent. Green: the agent says it is ready. Yellow: it is still tidying up. Red: it needs you, and it is listed by name with the reason. Here `studio` waits for five agents, `build-box` can go down now, and nobody has asked the agents on `media-server` yet.

## Use it

1. Click the line at the right end of the status bar, for example `↻ 23 agents saved`.
2. Press **Prepare to restart** on a machine. Every agent there gets a message: finish or stop the step you are on, write down what you need to pick it up again and everything you have running, stop it, and report.
3. Go to the agents in red. Click a name to open it.
4. When the machine says **All clear. Safe to restart.**, restart it. A sound and a notice tell you too.

The agents [come back by themselves](resume-after-a-restart.md).

**Call it off** tells the agents to go on. A click on a machine's name lists all its agents.

The same from a terminal on that machine:

```sh
hc-revive drain     # ask every agent to tidy up
hc-revive status    # who is ready, and the note each one left
hc-revive cancel    # call it off
```

## The notes

An agent in the middle of work writes a file for itself, `~/.local/state/hc-revive/notes/<terminal>.md`: what it was doing, what comes next, and each server, watcher or job it had running, with the command to start it. After the restart its message points to that file. A reboot does not clear the folder. The next **Prepare to restart** does.

## Good to know

- The panel does not restart the machine. You do.
- An agent that waits for a permission or an answer from you cannot hear the message. It turns red, and is asked again every two minutes.
- An agent that stops without a report shows `stopped, no answer` after a minute. Open it to see why.
- An agent that starts while you wait is asked too.
- It covers the agents of your user on that machine, not those of other users.
