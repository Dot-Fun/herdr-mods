#!/usr/bin/env python3
"""A throwaway Herdr window for pictures: its own home, core, app copy and made-up machines. macOS only.

  demo_window.py up <entry> [machine...]  start it with that entry's mods and layout, and made-up remote machines
  demo_window.py agent <state> <file>     print the --argv of a made-up agent that shows a text file
                                          (state: working, blocked, done, idle, or none for a plain program)
  demo_window.py helper <parent> <name> <state> <file>
                                          start a made-up helper of an agent, without a pane
  demo_window.py app <args...>            herdr-app in the demo window; draws a frame after each `do`
  demo_window.py hc <args...>             hc on the demo core
  demo_window.py shot <file.png>          save the picture, unless a terminal or title names you or this computer
  demo_window.py down                     stop and delete all of it
"""
import getpass, json, os, plistlib, shutil, signal, socket, stat, subprocess, sys, time

# Short, because a Unix socket path has a limit of about 100 characters. /private/tmp is the real path
# of /tmp, which Herdr needs to show the home folder as ~.
ROOT = "/private/tmp/herdr-demo"
MARK = f"{ROOT}/.herdr-demo"
APP = f"{ROOT}/HerdrDemo.app"
BUNDLE = "herdr-mods.demo"
STATES = ("working", "blocked", "done", "idle", "none")
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.realpath(__file__)), *[os.pardir] * 4))


def env(home, session):
    """Only what programs need to start: no credentials, and nothing that leads to the person's own Herdr."""
    keep = {k: os.environ[k] for k in ("PATH", "LANG", "LC_ALL", "TERM", "TMPDIR", "USER", "LOGNAME", "SHELL") if k in os.environ}
    # The folder of the real hc and herdr-app: with another HOME, ~/.local/bin is somewhere else.
    path = os.pathsep.join(filter(None, [f"{home}/bin", os.path.dirname(shutil.which("hc") or ""), os.path.dirname(shutil.which("herdr-app") or ""), keep.get("PATH")]))
    return {**keep, "PATH": path, "HOME": home, "ZDOTDIR": home, "HC_SESSION": session, "HERDR_APP_HOME": f"{home}/.config/herdr-app",
            "HERDR_APP_NO_UPDATE": "1", "HERDR_TELEMETRY": "0"}


DEMO = env(f"{ROOT}/home", "demo")


def run(*cmd, env=DEMO, check=True, timeout=30):
    p = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=timeout, cwd="/")
    if check and p.returncode:
        sys.exit(f"{' '.join(cmd[:4])}: {(p.stderr or p.stdout).strip()}")
    return p.stdout


def made_by_me():
    """Every account can write in /private/tmp, and programs in this folder run: trust it only if this account made it."""
    try:
        root, mark = os.lstat(ROOT), os.lstat(MARK)
    except OSError:
        return False
    return stat.S_ISDIR(root.st_mode) and not root.st_mode & 0o022 and root.st_uid == mark.st_uid == os.getuid()


def make_home(home):
    for folder in ("bin", ".config"):  # a program in bin stands in for the real one of that name
        os.makedirs(f"{home}/{folder}", exist_ok=True)
    with open(f"{home}/.zshrc", "w") as f:  # a plain prompt; without this file zsh asks to make one
        f.write("PROMPT='$ '\nunsetopt PROMPT_SP\nPATH=$HOME/bin:$PATH\n")


def app_pids():
    out = subprocess.run(["pgrep", "-f", f"^{APP}/Contents/MacOS/"], capture_output=True, text=True).stdout
    return [int(p) for p in out.split()]


def frame():
    """A covered window draws nothing by itself, and mods act when they draw. A shot forces a frame."""
    time.sleep(0.3)
    run("herdr-app", "shot", f"{ROOT}/frame.png", check=False)
    time.sleep(0.3)


def up(entry, *machines):
    source = os.path.join(REPO, entry)
    if not os.path.isdir(f"{source}/mods"):
        sys.exit(f"{entry}: no such entry in {REPO}")
    if os.path.exists(ROOT):
        sys.exit(f"{ROOT} exists: another agent may be using it. If it is yours, run `down` first")
    real = next((p for p in (os.path.expanduser("~/Applications/Herdr.app"), "/Applications/Herdr.app") if os.path.isdir(p)), None)
    if not real:
        sys.exit("Herdr.app is not in ~/Applications or /Applications")
    os.mkdir(ROOT, 0o700)
    open(MARK, "w").close()
    make_home(DEMO["HOME"])
    home = DEMO["HERDR_APP_HOME"]
    shutil.copytree(f"{source}/mods", f"{home}/mods")
    layouts = sorted(os.listdir(f"{source}/layouts")) if os.path.isdir(f"{source}/layouts") else []
    if layouts:
        shutil.copytree(f"{source}/layouts", f"{home}/layouts")
    os.makedirs(f"{home}/layouts", exist_ok=True)
    with open(f"{home}/settings.json", "w") as f:
        json.dump({"sounds": {"enabled": False}}, f)
    with open(f"{home}/shared.json", "w") as f:
        json.dump({"frame.welcomed": "finished", "layout": layouts[0][:-5] if layouts else "main"}, f)
    version = run("herdr-app", "--version").split()[-1]
    with open(f"{home}/update-notes.json", "w") as f:  # no "Updated to" notice in the picture
        json.dump({"last_run": version, "presented": [version]}, f)
    # A copy with its own bundle id, so App Nap (it stops a covered window) can be off for this copy alone.
    run("cp", "-Rc", real, APP)
    plist = f"{APP}/Contents/Info.plist"
    with open(plist, "rb") as f:
        info = plistlib.load(f)
    info["CFBundleIdentifier"] = BUNDLE
    with open(plist, "wb") as f:
        plistlib.dump(info, f)
    run("codesign", "--force", "--deep", "-s", "-", APP)
    run("defaults", "write", BUNDLE, "NSAppSleepDisabled", "-bool", "YES", env=None)
    run("hc", "server", "start")
    for name in machines:  # before the window: its sidebar looks for new machines only every 15 seconds
        machine(name)
    extra = [a for k in ("HOME", "ZDOTDIR", "PATH", "HC_SESSION", "HERDR_APP_HOME", "HERDR_APP_NO_UPDATE", "HERDR_TELEMETRY") for a in ("--env", f"{k}={DEMO[k]}")]
    run("open", "-g", "-n", "-a", APP, *extra)  # -g: stays behind the person's windows
    for _ in range(40):
        time.sleep(0.5)
        if '"layout"' in run("herdr-app", "status", check=False):
            break
    else:
        sys.exit("the demo window did not answer")
    frame()
    print(f"demo window is up. Its app home: {home}\nIts home: {DEMO['HOME']} (a folder in it shows as ~/...)")


def machine(name):
    home = f"{ROOT}/m/{name}"
    make_home(home)
    session = "demo"
    via = f"{home}/reach.sh"
    e = env(home, session)
    with open(via, "w") as f:  # stands in for ssh: runs the line it gets in the other core's environment
        f.write("#!/bin/sh\n" + "".join(f"export {k}='{e[k]}'\n" for k in ("HOME", "ZDOTDIR", "PATH", "HC_SESSION")))
        f.write("unset HC_TERMINAL_ID HC_TERMINAL_SOCKET HC_SCOPE HC_SOCKET\ncd \"$HOME\"\nexec /bin/sh -c \"$*\"\n")
    os.chmod(via, 0o700)
    run("hc", "machine", "add", "--name", name, "--session", session, "--via", via)
    for _ in range(30):
        if any(m["name"] == name and m["state"] == "connected" for m in json.loads(run("hc", "machine", "ls", "--json"))["machines"]):
            return
        time.sleep(0.5)
    sys.exit(f"{name} did not connect")


def agent(state, path):
    if state not in STATES:
        sys.exit(f"state: one of {', '.join(STATES)}")
    path = os.path.abspath(path)
    if not os.path.isfile(path):
        sys.exit(f"{path}: no such file")
    report = "" if state == "none" else f"printf '\\033]7501;state={state}:app=claude-code\\033\\\\'; "
    # printf %b: the file can hold \033[36m colors. The text has no newline at its end, so the cursor stays on its last line.
    return ["/bin/sh", "-c", report + 'printf %b "$(cat "$0")"; exec cat', path]


def helper(parent, name, state, path):
    print(run("hc", "run", "--bg", "--no-notify", "--parent", parent, "--name", name, "--cwd", DEMO["HOME"], "--", *agent(state, path)).strip())


def leaks(text, names=None):
    """Names in the text that point at the person or this computer."""
    if names is None:
        git = [subprocess.run(["git", "config", key], capture_output=True, text=True).stdout.strip() for key in ("user.name", "user.email")]
        names = {getpass.getuser(), os.path.expanduser("~"), socket.gethostname().split(".")[0], *git}
    return sorted(n for n in names if len(n) > 2 and n.lower() in text.lower())


def shot(path):
    path = os.path.abspath(path)
    terminals = [t["address"] for t in json.loads(run("hc", "ls", "--json"))["terminals"]]
    found = leaks("\n".join([run("herdr-app", "ls")] + [run("hc", "read", "--lines", "0", t) for t in terminals]))
    if found:
        sys.exit(f"not saved: the window shows {', '.join(found)}")
    frame()
    print(run("herdr-app", "shot", path).strip())


def down():
    if not os.path.exists(ROOT):
        return
    if not made_by_me():
        sys.exit(f"{ROOT} was not made by this script and account: look at it and remove it by hand")
    for pid in app_pids():
        os.kill(pid, signal.SIGTERM)
    machines = f"{ROOT}/m"
    cores = [DEMO] + [env(f"{machines}/{m}", "demo") for m in (os.listdir(machines) if os.path.isdir(machines) else [])]
    for e in reversed(cores):
        out = run("hc", "ls", "--json", env=e, check=False)
        for t in json.loads(out)["terminals"] if out.startswith("{") else []:
            if "/" not in t["address"]:
                run("hc", "kill", t["address"], env=e, check=False)
        run("hc", "server", "stop", env=e, check=False)
    run("defaults", "delete", BUNDLE, env=None, check=False)
    run("/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister", "-u", APP, env=None, check=False)
    time.sleep(1)
    shutil.rmtree(ROOT)


def main(argv):
    commands = {"up": (up, 1), "agent": (agent, 2), "helper": (helper, 4), "shot": (shot, 1), "down": (down, 0)}
    name, args = (argv[0], argv[1:]) if argv else ("", [])
    if name in ("app", "hc"):
        if not made_by_me():
            sys.exit("no demo window: run `up <entry>` first")
        code = subprocess.run(["herdr-app" if name == "app" else "hc", *args], env=DEMO, cwd=DEMO["HOME"]).returncode
        if name == "app" and args[:1] == ["do"]:
            frame()
        sys.exit(code)
    if name not in commands or (len(args) < 1 if name == "up" else len(args) != commands[name][1]):
        sys.exit(__doc__)
    if name in ("helper", "shot") and not made_by_me():
        sys.exit("no demo window: run `up <entry>` first")
    result = commands[name][0](*args)
    if name == "agent":
        print(json.dumps(result))


if __name__ == "__main__":
    main(sys.argv[1:])
