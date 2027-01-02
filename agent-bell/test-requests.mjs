// Tests for the list of agent-bell. Run: node agent-bell/test-requests.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { requests, waiting, ago } from "./mods/agent-bell/requests.js";

const now = 1_000_000_000;
const ask = (more) => JSON.stringify({ v: 1, id: "q1", at: now - 5000, questions: [{ text: "Which color?", options: [{ label: "Red" }] }, { text: "Which size?", options: [{ label: "Small" }] }], ...more });
const t = (address, more) => ({ address, state: "live", status: "idle", labels: {}, ...more });
const list = (...x) => requests(x, { now });

test("a blocked agent is listed, with buttons only when its question is known", () => {
  const rows = list(t("t1", { status: "blocked", report: { msg: "Trust this folder?" } }), t("box/t2", { status: "blocked", labels: { "bell.ask": ask(), where: "shop / cart" } }), t("t3", { status: "done" }));
  assert.deepEqual(rows.map((r) => [r.address, r.kind, r.text, r.label]), [["t1", "blocked", "Trust this folder?", "t1"], ["box/t2", "ask", "Which color?", "shop / cart"]]);
});

test("an old question of an agent that went on is not shown", () => {
  assert.equal(list(t("t1", { status: "working", labels: { "bell.ask": ask() } })).length, 0);
  assert.equal(list(t("t1", { status: "blocked", labels: { "bell.ask": "{broken" } }))[0].kind, "blocked");
  assert.equal(list(t("t1", { status: "blocked", labels: { "bell.ask": ask({ v: 2 }) } }))[0].kind, "blocked");
});

test("a question beside the work stays until each part is answered or it is put away", () => {
  const labels = { "bell.ask": ask({ async: true }), "bell.done.0": "q1" };
  const [row] = list(t("t1", { status: "working", labels }));
  assert.deepEqual([row.text, row.left], ["Which size?", [1]]);
  assert.equal(list(t("t1", { status: "working", labels: { ...labels, "bell.done.1": "q1" } })).length, 0);
  assert.equal(list(t("t1", { status: "working", labels: { ...labels, "bell.seen": String(now) } })).length, 0);
});

test("what an agent said waits until it is seen, and leaves after a day", () => {
  const said = (at, seen) => t("t1", { labels: { "bell.say": "Done.", "bell.said": String(at), "bell.seen": String(seen) } });
  assert.equal(waiting(list(said(now - 1000, 0))).length, 1);
  assert.equal(waiting(list(said(now - 1000, now - 1000))).length, 0);
  assert.equal(list(said(now - 1000, now - 1000)).length, 1);
  assert.equal(list(said(now - 90000000, 0)).length, 0);
});

test("a helper goes by its parent, and a machine that is off is left out", () => {
  const rows = requests([t("box/t1", { labels: { where: "shop / cart" } }), t("box/t2", { parent: "box/t1", name: "tests", status: "blocked" }), t("off/t1", { status: "blocked" })], { hidden: ["off"], now });
  assert.deepEqual(rows.map((r) => r.label), ["shop / cart · tests"]);
});

test("ago", () => assert.deepEqual([0, 61000, 7300000].map((ms) => ago(now - ms, now)), ["just now", "1 min ago", "2 h ago"]));
