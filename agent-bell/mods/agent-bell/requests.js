// Who needs the person, from what Herdr knows about each terminal. No imports, so node can test it.
// Labels on a terminal: bell.ask (see hooks/ask.py), bell.done.<n> (a question answered in the terminal),
// bell.say and bell.said (what an agent spoke, and when, in ms), bell.seen (the last time that was seen).

const DAY = 86400000;

function parse(text) {
  try {
    const ask = JSON.parse(text);
    return ask?.v === 1 && Array.isArray(ask.questions) && ask.questions.length ? ask : null;
  } catch { return null; }
}

// The machine of an address: null for this computer. A machine can be behind another: "a/b/t7".
export const machineOf = (address) => (address.includes("/") ? address.slice(0, address.lastIndexOf("/")) : null);

// One row for each agent: { address, key, label, kind, text, at, ask, seen }. kind: "ask" has buttons,
// "blocked" has to be answered in its terminal, "said" spoke. key changes with each new request.
export function requests(terminals, { hidden = [], since = new Map(), now = Date.now() } = {}) {
  const byAddress = new Map(terminals.map((x) => [x.address, x]));
  const where = (x) => {
    for (let at = x, i = 0; at && i < 20; at = byAddress.get(at.parent), i++) {
      if (at.labels?.where) return at === x ? at.labels.where : `${at.labels.where} · ${x.name ?? x.title ?? "helper"}`;
    }
    return x.name ?? x.title ?? x.address;
  };
  const rows = [];
  for (const x of terminals) {
    if (x.state !== "live" || hidden.includes(machineOf(x.address))) continue;
    const labels = x.labels ?? {}, blocked = x.status === "blocked", seen = Number(labels["bell.seen"]) || 0;
    const base = { address: x.address, label: where(x), status: x.status };
    const ask = parse(labels["bell.ask"]);
    if (ask && x.status && (blocked || ask.async)) {
      const left = ask.questions.map((_, n) => n).filter((n) => labels[`bell.done.${n}`] !== ask.id);
      // Herdr does not see when a question beside the work is skipped, so the person can put it away.
      if (left.length && !(ask.async && seen >= ask.at)) {
        rows.push({ ...base, kind: "ask", key: `${x.address} ${ask.id}`, text: ask.questions[left[0]].text, at: ask.at, ask, left });
        continue;
      }
    }
    if (blocked) {
      rows.push({ ...base, kind: "blocked", key: `${x.address} blocked`, text: x.report?.msg || "It is waiting for you.", at: since.get(x.address) ?? null });
      continue;
    }
    const said = Number(labels["bell.said"]) || 0;
    if (labels["bell.say"] && said && now - said < DAY) {
      rows.push({ ...base, kind: "said", key: `${x.address} ${said}`, text: labels["bell.say"], at: said, seen: seen >= said });
    }
  }
  return rows.sort((a, b) => (b.at ?? now) - (a.at ?? now));
}

export const waiting = (rows) => rows.filter((r) => !r.seen);

export function ago(at, now = Date.now()) {
  const min = Math.floor((now - at) / 60000);
  return at == null ? "" : min < 1 ? "just now" : min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ago`;
}
