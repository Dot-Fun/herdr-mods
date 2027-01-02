# Agent Revive

One line in the status bar that counts the saved agents, and a panel that takes a machine through a restart: ask every agent to tidy up, see who is ready, see who came back.

![Agent Revive](preview.png)

## What you see

**The line**, 28px high and 190px wide at the right end of the status bar: `chrome` background, 1px `border` on top, 14px side padding, right-aligned, 11.8px.

- `↻ 23 agents saved` in `dim` at rest.
- `studio: 15/22 ready` or `studio: 15/22 back` in `working` while a run is under way.
- `● studio: safe to restart` or `● studio: all 22 back` in `ansi2` (green) when it is done.
- `agent check failed` in `blocked` when the last `tick` on this Mac ended with an error. The tooltip has the last line of the error. The next `tick` that works clears it.

**The panel**, a 460 by 440 window titled `Restart a machine`. One section for each machine: its name (13.5px, semibold), a status line (12px), and one button, `Prepare to restart` or `Call it off`. Under it, one 10px ring for each agent, 6px apart. `ansi2` with a filled centre: reported. `working`, empty: tidying up or starting. `blocked`, filled: needs you. `dim`, empty: waits for its turn. Below, a 12px row for each agent that has not reported: an 8px ring like its light, the name, and the reason in the color of the ring. Red rows first, then yellow, then grey. A click on the machine's name lists the ready ones too.

## How it behaves

- The centre of a light fades in over 400 ms. Nothing moves at rest.
- When the last light turns green there is one notification and the `done` sound, once for all windows.
- A machine that is down keeps its lights and says `Down. 22 agents come back with it.`
- An agent that got the message and stopped without a report shows `stopped, no answer` after a minute. One that works a minute after it was ready shows `ready, but working again`. Both are red, and neither counts as ready.
- A click on a light or a row goes to that agent (`agent.focus`). The tooltip of a light has the name and the state. The panel opens again after an app restart.

## Built from

- **`hc-revive`** (Python 3, standard library): all the work, the same file on every machine. State in `~/.local/state/hc-revive/`:
  - `snapshot.json`: `{version, epoch: {boot, holders}, agents: {address: {agent, session, cwd, flags, path, title, …}}}`.
  - `notes/<terminal>.md`: what each agent wrote for itself before a planned restart. A new `drain` empties the folder.
  - `run.json`: the maintenance (`kind: "drain"`) or the revive (`kind: "revive"`) under way, with a state for each agent and the time of its last change (`since`): `waiting`, `asked`, `ready`, or `lost`, `starting`, `told`, `back`, and `blocked`, `failed`, `gone`. `done` is set when all are `ready`, `back` or `gone`.
- **`tick`**: compares the boot ID and the core's holder processes with the snapshot. When they changed, the snapshot becomes a revive. Otherwise it saves.
- **A revive** writes one script for each agent to `go/<terminal>` and types its path into the terminal's shell. The script goes to the folder, restores the `PATH` (Linux), and starts the agent with its old flags, its session ID and the message as first prompt.
- **`ready` and `back`**: the agents run these. They change their own row in `run.json`. The message has the full command with the terminal in it: `hc-revive ready t7 "<note>"`.
- **`main.js`**: one `View` for both. With `props().overlay` it is the panel. It only reads the two JSON files, with `readTextFile(path, { on })`.
- **Timer**: the line runs `tick` every two minutes on macOS. On Linux a systemd user timer does.

## Watch out

- `hc keep` decides what comes back. A terminal without it, such as an agent started with `hc run --bg`, ends as `stopped_by_restart`. With it, the address, the name and the parent stay the same.
- Never choose a session by folder and file time. Agents that share a folder get each other's sessions.
- A Claude session resumes only from the folder that its transcript folder is named after. The agent may have moved since.
- "No, exit" is preselected at the trust question. Read the screen, and press enter only when the marker is on the yes line.
- After a boot, the core's `PATH` can miss `node`. Save the one that worked.
- Write the state to disk before `hc send`, so that a crash cannot send twice.
- An agent cannot set its own goal. Type `/goal <text>` into its terminal, without `HC_TERMINAL_ID` in the environment: `hc` signs what an agent sends, and a signed command is only a message.
- Claude restores an open goal on resume by itself, but an open goal keeps an agent from waiting before the restart. Clear it, and save it first. In the transcript, the last `goal_status` tells: `met: false` is open, `met: true` with `sentinel` is cleared, `met: true` alone is reached.
- A resumed Claude keeps its model and loses its effort. A resumed Codex loses its effort and writes the default over the saved one. Read both before the start: the last `assistant` record of the Claude transcript, and `threads` in `~/.codex/state_*.sqlite`.
- Agents like to write notes in `/tmp` or a session scratchpad, and a reboot can clear those. Name the file in the message.
- List every agent in `run.json` before you ask the first one. An empty list has nobody left to wait for, so it looks all clear.
- The light, the row and the count come from one function, `look`. When each decides for itself, they disagree.
- A transcript can be hundreds of megabytes. Search it from the end.
- Agents write `run.json` while a revive runs. Hold its lock only for one read and write.
- Codex can run commands in a process outside its terminal, without `HC_TERMINAL_ID`. So the command names the terminal.
- Codex refuses a flag that it gets twice, and asks about updates at start. Drop the flags that a launcher adds, and pass `-c check_for_update_on_startup=false`.
- Antigravity marks the selected answer with `>`, Claude with `❯`.
- Read each machine on its own. One that does not answer must not hold up the lights of the others.
- Every Herdr window runs the mod, and each app folder has its own copy. Update all of them together.
- On macOS, one `ps` or `lsof` call costs the same for one process as for fifty.
- `transition` does not support `background`, and `herdr-app check` does not tell. Fade a child's `opacity`.
- `kern.boottime` moves when the clock is set. `kern.bootsessionuuid` does not.

## Done when

- `python3 test-hc-revive.py` and `herdr-app check mods/agent-revive` pass.
- In a separate `HC_SESSION`, with two agents in one folder and one background agent: `drain` ends with all `ready`. Kill the core and its holder with `kill -9`, start the core, and run `tick`. All report `back`, and each still knows a codeword you gave it before.
- With an open goal and an effort that is not the default, both are back after the restart, and the agent stayed quiet between `ready` and the restart.
- An agent in the home folder, where Claude always asks for trust, comes back without help.
- `time hc-revive tick` stays near 0.1 seconds when nothing changed.
