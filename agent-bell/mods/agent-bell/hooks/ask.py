"""The one shape every harness's question is turned into. The list in Herdr knows only this.

  ask       {"v": 1, "id", "app", "by": "hook" | "keys", "async"?, "at", "questions": [question]}
            by hook: the harness's own hook gives it the answer. by keys: the answer is typed into its terminal.
            async: the agent works on while it waits.
  question  {"text", "head"?, "code"? (a command, always whole), "multi", "other", "options": [{"label", "detail"?}]}
            other: the person may type an answer of their own.
  answers   one list of strings for each question

An adapter (claude.py, codex.py, agy.py) has:
  HOOKS          the settings file and the hooks to add to it, without the command
  read(payload)  an ask, Answered, or None when the list should leave it to the terminal. It may also
                 raise: a payload it does not know must never turn into a guess.
  reply(payload, answers)  by hook: what the hook prints
  shown(q, screen, width)  by keys: is this question on the screen?
  keys(ask, screen), steps(ask, n, picked)  by keys: lists are keys to press, strings are text to type
  START, TELL    for `agent-bell check`
"""
import unicodedata


class Answered(list):
    """(call id, question number) of each question that got an answer in the terminal."""


def words(value, most=2000):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("expected text, got %s" % type(value).__name__)
    return value if len(value) <= most else value[:most] + "…"


def option(label, detail=None):
    return {"label": words(label, 300), **({"detail": words(detail)} if detail else {})}


def command(given, known):
    """A command to allow. The person must see all that they allow, so anything else in it raises."""
    if set(given) - {"command", *known}:
        raise ValueError("a command with more to it: %s" % ", ".join(sorted(set(given) - {"command", *known})))
    if len(given["command"]) > 2000:
        raise ValueError("a command too long to show")
    if any(c not in "\n " and unicodedata.category(c)[0] in "CMZ" for c in given["command"]):
        raise ValueError("a command with characters that do not show as they are")
    return words(given["command"])


def question(text, options, head=None, code=None, multi=False, other=False):
    if not options or not isinstance(multi, bool):
        raise ValueError("a question without options")
    return {"text": words(text), **({"head": words(head, 60)} if head else {}), **({"code": code} if code else {}),
            "multi": multi, "other": other, "options": options}


def flat(text):
    return "".join(text.split())


def shown(q, screen, width):
    """A question with numbered options. Some have a box before the name."""
    seen = flat(screen)
    first = flat(q["options"][0]["label"])[:30]
    return flat(q["text"])[:40] in seen and ("1." + first in seen or "1.[]" + first in seen)
