# Herdr Mods

Mods for the Herdr desktop app. This repository is public, and `<entry>/` is one entry in the Herdr mod gallery.

## A change ships with its docs and its picture

A change that a person can see or use is done when the same pull request or push has all of these:

1. The feature's page says what it does now, and its limits.
2. The picture on that page shows it as it looks now. Take it with the `mod-screenshots` skill (`.agents/skills/mod-screenshots/SKILL.md`). For an entry's main feature, that is also `<entry>/preview.png`.
3. `RECIPE.md` matches the code. An agent rebuilds the mod from it, so sizes, colors, commands and shared keys must be right.
4. `README.md` at the top and `<entry>/README.md` still describe it. The one at the top shows the picture from the feature's page that explains it best.
5. `python3 scripts/check_docs.py` prints `docs ok`.

A change that nobody can see, such as a speed fix, needs only step 3 and step 5.

## Where docs go

- `README.md`: the index. Each feature has a heading, one to three sentences, and one picture that links to the feature's page: `[![what it shows](picture.png)](page.md)`. Steps, options and limits go on the pages.
- `<entry>/README.md`: what the entry holds, what it runs, how to add it, and limits of the whole entry. If the entry has one feature, this is also that feature's page.
- `<entry>/docs/<feature>.md`, with `<feature>.png` beside it, or `../preview.png` for the main feature: one page for each feature, once an entry has two or more. Order: what it does, the picture, what the picture shows, how to use it, known limits.
- `<entry>/RECIPE.md`: how it looks, how it behaves, what it is built from, for an agent.
- `<entry>/preview.png`: the gallery shows this one. It is the picture of the entry's main feature.

A feature is something a person would look for by name. When an entry gets its second one, move the first to `docs/` too, and make `<entry>/README.md` link to both.

Name an entry for all it does. When you rename or remove one, change every link, the gallery path in its `README.md`, and `NOTICE`, and leave a note with the old name and the steps to update. Keep the names of the folders in `mods/`: the code and installed copies use them.

## Before you push

- Run `herdr-app check <entry>/mods/<mod>` for each mod you changed.
- Pictures and examples use made-up names: no real person, machine, client, path or conversation.
- A copy of a mod that ships with Herdr is listed in `NOTICE`, with what changed.
- Other agents work here too. Use a worktree in `.worktrees/`, and fetch before you push.
