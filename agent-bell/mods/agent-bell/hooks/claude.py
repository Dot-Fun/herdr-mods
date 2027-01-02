"""Claude Code. Its PermissionRequest hook runs beside the prompt in the terminal, and may answer it."""
from ask import option, question, words

# A day: the hook waits as long as the question does.
HOOKS = ("~/.claude/settings.json", {"PermissionRequest": [{"matcher": "", "hooks": [{"type": "command", "timeout": 86400}]}]})
START = ["claude", "--model", "haiku"]
TELL = "Call the AskUserQuestion tool once"
ALLOW, DENY = "Allow once", "Deny"


def read(payload):
    tool, given = payload["tool_name"], payload["tool_input"]
    if tool == "AskUserQuestion":
        return {"by": "hook", "questions": [
            question(q["question"], [option(o["label"], o.get("description")) for o in q["options"]],
                     head=q.get("header"), multi=q.get("multiSelect", False), other=True) for q in given["questions"]]}
    if tool == "ExitPlanMode":  # a plan is too long for a list
        return None
    detail = next((given[k] for k in ("command", "file_path", "url") if k in given), None)
    return {"by": "hook", "questions": [question(f"Allow {words(tool)}?", [option(ALLOW), option(DENY)], code=words(detail))]}


def reply(payload, answers):
    given = payload["tool_input"]
    if payload["tool_name"] == "AskUserQuestion":
        picked = {q["question"]: ", ".join(a) for q, a in zip(given["questions"], answers)}
        decision = {"behavior": "allow", "updatedInput": {**given, "answers": picked}}
    elif answers == [[ALLOW]]:
        decision = {"behavior": "allow"}
    else:
        decision = {"behavior": "deny", "message": "The user said no."}
    return {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": decision}}
