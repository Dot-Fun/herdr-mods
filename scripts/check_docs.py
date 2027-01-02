#!/usr/bin/env python3
"""Checks that the docs follow the layout in AGENTS.md. Run: python3 scripts/check_docs.py"""
import glob, os, re, subprocess, sys

LINK = re.compile(r"\]\(([^)#\s]+)[^)]*\)")


def links(path):
    """The files a page links to or shows, from the repo's root."""
    with open(path) as f:
        found = LINK.findall(f.read())
    return {os.path.normpath(os.path.join(os.path.dirname(path), x)) for x in found if "://" not in x}


def problems():
    entries = sorted(os.path.dirname(os.path.dirname(p)) for p in glob.glob("*/mods/"))
    index = links("README.md")
    for page in ["README.md", *glob.glob("*/README.md"), *glob.glob("*/RECIPE.md"), *glob.glob("*/docs/*.md")]:
        for target in sorted(links(page)):
            if not os.path.exists(target):
                yield f"{page}: links to {target}, which does not exist"
    for entry in entries:
        for name in ("README.md", "RECIPE.md", "preview.png"):
            if not os.path.exists(f"{entry}/{name}"):
                yield f"{entry}: has no {name}"
        features = sorted(glob.glob(f"{entry}/docs/*.md"))
        for page in features or [f"{entry}/README.md"]:
            if not os.path.exists(page):
                continue
            pictures = {x for x in links(page) if x.endswith(".png")}
            if not pictures:
                yield f"{page}: a feature page without a picture"
            elif not pictures & index:
                yield f"README.md: does not show a picture from {page}"
            if page not in index:
                yield f"README.md: does not link to {page}"
            if features and page not in links(f"{entry}/README.md"):
                yield f"{entry}/README.md: does not link to {page}"
    shown = set().union(*(links(p) for p in ["README.md", *glob.glob("*/*.md"), *glob.glob("*/docs/*.md")]))
    for picture in sorted(glob.glob("*/*.png") + glob.glob("*/docs/*.png")):
        if picture not in shown:
            yield f"{picture}: no page shows it"


def unwritten():
    """Entries whose mods changed on this branch while none of their docs did."""
    base = subprocess.run(["git", "merge-base", "origin/main", "HEAD"], capture_output=True, text=True).stdout.strip() or "HEAD"
    out = subprocess.run(["git", "diff", "--name-only", base], capture_output=True, text=True).stdout.split("\n")
    out += subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], capture_output=True, text=True).stdout.split("\n")
    code = {p.split("/")[0] for p in out if "/mods/" in p}
    return sorted(code - {p.split("/")[0] for p in out if p.endswith((".md", ".png"))})


if __name__ == "__main__":
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir))
    found = list(problems())
    for entry in unwritten():
        print(f"note: {entry}/mods changed and its docs did not. Fine only if nobody can see the change.")
    print("\n".join(found) or "docs ok")
    sys.exit(bool(found))
