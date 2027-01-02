"""Antigravity. Its hooks can see a question but not answer it, so the answer is typed into the terminal."""
from ask import option, question, shown

HOOKS = ("~/.gemini/config/hooks.json", {"PreToolUse": [{"matcher": "^ask_question$", "hooks": [{"type": "command", "timeout": 10}]}]})
START = ["agy"]
TELL = "Use the ask_question tool once"


def read(payload):
    return {"by": "keys", "questions": [
        question(q["question"], [option(o) for o in q["options"]], multi=q.get("is_multi_select", False), other=True)
        for q in payload["toolCall"]["args"]["questions"]]}


def keys(ask, screen):
    return []


def steps(ask, n, picked):
    q = ask["questions"][n]
    at = [o["label"] for o in q["options"]]
    own = [p for p in picked if p not in at]
    if not q["multi"]:
        return [[str(len(at) + 1)], own[0]] if own else [[str(at.index(picked[0]) + 1)]]
    if own:  # how a write-in mixes with ticked boxes is not known
        raise ValueError("a typed answer with several choices goes into the terminal")
    return [[str(at.index(p) + 1)] for p in picked] + [["enter"]]
