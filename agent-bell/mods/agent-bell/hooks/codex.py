"""Codex. Its hooks can see a question but not answer it, so the answer is typed into the terminal.
It keeps working while a question is open, so Herdr does not call it blocked."""
import json, re
import ask as base
from ask import Answered, command, option, question

# A matcher of plain letters is an exact name to Codex, and the tool may have a suffix.
HOOKS = ("~/.codex/hooks.json", {
    "PreToolUse": [{"matcher": "^request_user_input.*", "hooks": [{"type": "command", "timeout": 10}]}],
    "PermissionRequest": [{"hooks": [{"type": "command", "timeout": 10}]}],
    "UserPromptSubmit": [{"hooks": [{"type": "command", "timeout": 10}]}]})
START = ["codex", "--no-daemon", "-c", "model_reasoning_effort=low"]
TELL = "Call the request_user_input tool once, and wait for the answers"
ALLOW, DENY = "Allow once", "Deny"
REPLY = re.compile(r"<send_user_message_question_reply>(.*)</send_user_message_question_reply>", re.S)


def read(payload):
    event = payload["hook_event_name"]
    if event == "UserPromptSubmit":  # an answer comes back as a prompt
        found = REPLY.search(payload["prompt"])
        if not found:
            return Answered([])
        ids = [json.loads(r["questionItemId"]) for r in json.loads(found[1])]
        return Answered([(call, n) for _, call, n in ids])
    if event == "PreToolUse":
        return {"by": "keys", "id": payload["tool_use_id"], "async": True, "questions": [
            question(q["title"], [option(o) for o in q["options"]], other=True) for q in payload["tool_input"]["questions"]]}
    if payload["tool_name"] != "Bash":  # the other approval prompts have other keys
        return None
    given = payload["tool_input"]
    code = command(given, ("description", "sandbox_permissions"))
    text = "Allow this command outside the sandbox?" if given.get("sandbox_permissions") else "Allow this command?"
    return {"by": "keys", "questions": [question(text, [option(ALLOW), option(DENY)], code=code)]}


def same(code, rows, width):
    """Are these rows the whole command? A row may end where the command has a line break, or where it is full.

    shortcut: a full row that ends in a real line break looks the same as a wrapped one, and passes for a space.
    The ask id must match too. Ask Codex for the id of its prompt when it gives one.
    """
    at, last = 0, 0
    for n, (left, row) in enumerate(rows):
        if n:
            rest = code[at:].lstrip(" ")
            gap = len(code) - at - len(rest)
            word = re.match(r"\S+", row)
            full = bool(word) and last + gap + len(word[0]) > width - 2
            if full == rest.startswith("\n"):  # a break too many, or one that could be either
                return False
            at += gap + (not full)
        if not code.startswith(row, at):
            return False
        at, last = at + len(row), left + len(row)
    return at == len(code)


def shown(q, screen, width):
    """A command must be all that the prompt shows, from its $ to the first choice. Another may start or end the same."""
    if "code" not in q:
        return base.shown(q, screen, width)
    prompts = screen.split("Would you like to run the following command?")
    if len(prompts) != 2:  # a command can print the heading too
        return False
    rows = prompts[1].split("\n")
    first = next((n for n, r in enumerate(rows) if r.lstrip(" ").startswith("$ ")), None)
    end = max((n for n, r in enumerate(rows) if r.startswith("› 1. Yes")), default=0)
    if first is None or end <= first:
        return False
    left = rows[first].index("$")
    if left > 2 or any(r[:left].strip() for r in rows[first:end]):  # not where Codex draws it: the reason can hold a $ too
        return False
    given = [(left + 2, rows[first][left + 2:].rstrip())] + [(left, r[left:].rstrip()) for r in rows[first + 1:end]]
    while given and not given[-1][1]:
        given.pop()
    return same(re.sub(r" +(?=\n)", "", q["code"].strip()), given, width)


def keys(ask, screen):
    """Before the first answer: open the questions, unless they are open already."""
    return [["shift+left"]] if ask.get("async") and "to answer" in screen() else []


def steps(ask, n, picked):
    q = ask["questions"][n]
    if not ask.get("async"):
        return [["y"] if picked == [ALLOW] else ["esc"]]
    at = [o["label"] for o in q["options"]]
    if picked[0] in at:
        return [[str(at.index(picked[0]) + 1)]]
    return [[str(len(at) + 1)], picked[0]]
