"""Codex. Its hooks can see a question but not answer it, so the answer is typed into the terminal.
It keeps working while a question is open, so Herdr does not call it blocked."""
import json, re
from ask import Answered, option, question, words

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
    return {"by": "keys", "questions": [question("Allow this command?", [option(ALLOW), option(DENY)], code=words(payload["tool_input"]["command"]))]}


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
