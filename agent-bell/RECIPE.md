# Agent Bell

A bell beside the tab bar with the number of agents that need the person, and a list under it to answer them from.

![Agent Bell](preview.png)

## What you see

**The bell**, a 56px wide block right of the tab bar: `chrome` background, with a 1px `border` line under it if `props.line` is set. A 26px high button with 7px side padding and 6px corners holds a 16px bell. It is `muted` at rest. When someone waits it is `foreground`, and a 17px high pill in `blocked` with `chrome` text (11px) shows the number. The tooltip is `3 agents need you` or `Nobody needs you`.

**The list**, a popup 430px wide and at most 620px high, 8px from the right edge and 42px from the top. It is as high as its content. The title is `Waiting for you`, or `Requests` when nobody waits. `Mark all seen` shows when two or more agents said something. Newest first, one row for each agent:

- A 36px portrait from `pokemon-agents`, if that mod is there: the `Worried` face, and `Happy` once answered or seen. Else the program icon (18px) on a `raised` square.
- The label (`<space> / <tab>`, 12px semibold), the address and the time in `dim`. A helper without a pane has its parent's label and its own name.
- What it asks, 13px.
- Choices: a full-width button for each option, 8px corners, `raised` with an `input` outline that turns `accent` under the pointer. The name is 12.8px, the explanation under it 12px in `muted`. A question with several choices has 15px boxes and a button `Next` or `Send`. A command to allow is in a monospace box above the choices.
- Two or more questions: a pill for each, with its short title. `accent` for the one shown, `✓` for those with an answer. After the last one, a summary and `Send answers`.
- A text field and `Send`, where the person may write an answer.
- Only one row has its choices open. The others have a button: `Answer`, `Answer 3 questions` or `Reply`. A blocked agent without choices has `Answer in its terminal`.

Seen messages are under `Earlier`, in `muted`. An empty list shows a sleeping Snorlax from `pokemon-agents`, or the bell, with `All quiet` and `Nobody needs you.`

## How it behaves

- The bell swings once (four pictures, 110 ms each) when an agent is added. When the pointer comes over it, it rocks once and comes to rest: 9 degrees to one side, 6 to the other, 3 back (14 pictures, 45 ms each). A new agent's swing takes over from a rock. Both run in one task from `init`: Herdr ends a task that starts in `render` at its first wait. It is still otherwise, and makes no sound.
- After an answer the row shows `✓ Sent: Redis` for 1.6 seconds and leaves. If the agent still asks 6 seconds later, or the answer could not be given, the row says why and offers its terminal.
- Text goes only to the question it was typed for. If that agent moves on, the field is emptied.
- A message counts as seen when the person moves to that agent, replies, presses `✓`, or answers the agent in its terminal so that it works again.
- A click on a row closes the list and runs `agent.focus`. `Answer in its terminal` runs `terminal.peek`.

## Built from

- **`requests.js`**: makes the rows from `terminals()`. No imports, so `node agent-bell/test-requests.mjs` can test it. It leaves out the machines in shared `machines.hidden`.
- **`main.js`**: the bell and the list (`props.part: "list"`). One `InputState`, made in `init`.
- **Labels on the agent's terminal.** They reach every window and every machine, and nothing else is stored:
  - `bell.ask`: the question as JSON. `hooks/ask.py` describes its shape.
  - `bell.answer`: `{id, answers}`, for a harness whose hook takes the answer.
  - `bell.done.<n>`: the id of the ask whose question `n` was answered in the terminal.
  - `bell.say`, `bell.said`, `bell.seen`: a message, its time, and the last time that was seen, in milliseconds.
- **`hooks/agent-bell`** (Python 3, standard library): `install`, `uninstall`, `hook <harness>`, `answer <terminal> <json>`, `check`.
- **An adapter for each harness**, `hooks/claude.py`, `codex.py` and `agy.py`. Only these know how a harness asks:
  - Claude Code: a `PermissionRequest` hook runs beside the prompt. It waits for `bell.answer` and returns it. It follows `hc events`, so it does not poll, and it ends when the prompt is gone.
  - Codex: a `PreToolUse` hook on `^request_user_input.*` and a `PermissionRequest` hook write down the question. The answer is typed: shift+left opens the questions, then the number of the option. A command takes `y` or esc. `UserPromptSubmit` brings each answer given in the terminal.
  - Antigravity: a `PreToolUse` hook on `ask_question` writes down the question. The answer is typed.
- **Never a guess.** A payload that an adapter does not know gives no choices, only the terminal. Before a key is pressed, the ask must still have the same id, and its question and first option must be on the screen. A command must be all that the prompt on the screen shows, space for space. A line break that is not in the command counts only at the end of a full row. A command has no choices if it has settings that the list does not show, or characters that do not show as they are, such as ones that turn the text around.
- Tests: `python3 agent-bell/test-agent-bell.py` and `node agent-bell/test-requests.mjs`. With real agents: `agent-bell check`.
