---
name: mod-screenshots
description: Take the screenshots for this repo's docs in a throwaway Herdr window with made-up agents and machines. Use when a mod is added or changes how it looks, when a docs page needs a picture, or when asked for screenshots of a mod.
---

# Mod screenshots

The result is a picture that explains the feature to someone who has never seen it, taken from the real mod, with nothing real in it, and on the page where `AGENTS.md` says it goes.

The script runs a second Herdr with its own home folder, core and copy of the app, behind the person's windows. Their windows, agents and settings stay as they are. It works on macOS. On another system, say in the pull request that the picture still has to be taken.

```sh
D=.agents/skills/mod-screenshots/scripts/demo_window.py   # run it without arguments for its commands
T=/private/tmp/herdr-demo/home                            # the demo's home folder
```

Set `D` and `T` again in each shell call.

## 1. Plan the picture

Write one sentence: "After this picture, the reader knows that ...". Choose the moment that proves it: the list open, the zone lit, the row selected, the window over the tab. A window at rest seldom explains a feature.

## 2. Set the scene

```sh
$D up navigator build-box            # the entry you changed, then any made-up remote machines
mkdir -p $T/shop $T/text             # a folder in $T shows as ~/shop
printf '\n\033[2m❯\033[0m Is the release ready?\n\n\033[32m●\033[0m Almost. The tests run in \033[36mbuild-box/t1\033[0m.\n\n\033[2m❯\033[0m ' > $T/text/lead
printf '\n\033[32m●\033[0m 41 of 48 tests passed\n\n\033[2m❯\033[0m ' > $T/text/tests
$D app do space.new --name shop --folder $T/shop --tab checkout --argv "$($D agent working $T/text/lead)"
$D app do space.new --name payments --machine build-box --tab tests --argv "$($D agent working $T/text/tests)" --focus false
$D app do terminal.peek --terminal build-box/t1
$D app status                        # "errors" must be empty
```

- `$D app ls` lists the spaces, tabs, panes and terminals with their ids. `$D app commands` lists every command.
- Give each agent text that fits the feature: a small shop with ordinary work, in plain words. Keep lines under 70 characters, so they do not wrap in a split.
- An agent's state is `working`, `blocked`, `done` or `idle`. Use `none` for a plain program, such as a dev server.
- A helper of an agent, without a pane: `$D helper t1 reviewer blocked $T/text/review`.
- An entry without a layout starts on Herdr's `main`. If its mod needs a place in a layout, copy `navigator/layouts/main-dnd.json` to `$T/.config/herdr-app/layouts/demo.json`, put the mod in it, and run `$D app do layout.switch --name demo`.
- **A state that needs the pointer or a key** (a drag, a hover, a selected row): set it in the demo's copy of the mod, in `$T/.config/herdr-app/mods/`. For example, give the view its hovered side in `init`. Set only the state. What draws it must be the code in the repo. The window loads a mod again when you save it.
- **A mod that runs a program** (`herdr`, a cloud CLI): put an executable script of that name, which prints made-up answers, in `$T/bin`. It comes first in the demo's `PATH`.

## 3. Take it and look at it

`$D shot <entry>/docs/<feature>.png` (or `<entry>/preview.png`), then open the file and look at it. It is done when all of these are true:

- Your sentence from step 1 is true for someone who sees only the picture.
- The part that matters is in plain view: no window covers the text it refers to, and no notice or loading text is in the way.
- Every name, path, branch and machine in it is made up. `shot` refuses text that names the person or this computer, but it reads terminals and titles only. Read the rest of the picture yourself, the sidebar most of all.

For a small control, cut the picture down to it: `sips --cropToHeightWidth 460 1300 --cropOffset 0 536 in.png --out out.png` (height and width, then top and left).

## 4. Put it on its page

Follow "Where docs go" in `AGENTS.md`. The alt text says what the picture shows. A line under the picture explains anything the reader cannot work out. Then run `python3 scripts/check_docs.py`.

## 5. Clean up

`$D down` when you finish, also after a failure. If `up` said that the folder exists, the demo is not yours: wait, or ask the person. `down` stops the demo and deletes `/private/tmp/herdr-demo`, so copy your pictures out first.
