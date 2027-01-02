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


def on_lines(code):
    """The command as the terminal shows it: it may break a line anywhere, but every space and line break is there."""
    def part(text):
        if not text.isspace():
            return r"(?: *\n\s*)?".join(map(re.escape, text))
        return r"\s*\n\s*" if "\n" in text else r"\s+" if "\t" in text else r"(?:%s| *\n\s*)" % text
    return "".join(map(part, re.findall(r"\s+|\S+", code.strip())))


def shown(q, screen):
    """A command must be all that the prompt shows, from its $ to the first choice. Another may start or end the same."""
    if "code" not in q:
        return base.shown(q, screen)
    prompts = screen.split("Would you like to run the following command?")
    if len(prompts) != 2:  # a command can print the heading too
        return False
    found = re.search(r"^\s*\$ (.*)^\s*› 1\. Yes", prompts[1], re.M | re.S)
    return bool(found and re.fullmatch(on_lines(q["code"]), found[1].strip()))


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
