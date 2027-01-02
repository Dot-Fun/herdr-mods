"""Claude Code. Its PermissionRequest hook runs beside the prompt in the terminal, and may answer it."""
from ask import command, option, question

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
    if tool != "Bash":  # a plan, an edit and so on need more room than the list has
        return None
    code = command(given, ("description", "timeout", "run_in_background"))
    return {"by": "hook", "questions": [question("Allow this command?", [option(ALLOW), option(DENY)], code=code)]}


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
