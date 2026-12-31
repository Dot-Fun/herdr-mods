// Back and forward through the panes you looked at, as in a web browser. No timers: a pane becomes
// a step when you leave it, if you stayed at least STAY ms.

const STAY = 500;
const MAX = 50;

export class Trail {
  constructor() {
    this.steps = []; // pane ids, oldest first
    this.at = -1; // the step you are on, or the last one before a pane that is not a step yet
    this.pane = null; // the pane that has focus now
    this.since = 0;
  }

  // The focused pane, on every render.
  see(pane, now) {
    if (!pane || pane === this.pane) return;
    if (now - this.since >= STAY) this.keep();
    this.pane = pane;
    this.since = now;
  }

  // Makes the current pane a step. A new step drops everything forward of it.
  keep() {
    if (!this.pane || this.pane === this.steps[this.at]) return;
    this.steps.splice(this.at + 1, Infinity, this.pane);
    if (this.steps.length > MAX) this.steps.shift();
    this.at = this.steps.length - 1;
  }

  // Index of the nearest step in a direction (-1 back, 1 forward) that can still be shown, or -1.
  find(dir, open) {
    const settled = this.pane === this.steps[this.at];
    if (dir > 0 && !settled) return -1;
    for (let i = settled ? this.at + dir : this.at; i >= 0 && i < this.steps.length; i += dir) {
      if (this.steps[i] !== this.pane && open(this.steps[i])) return i;
    }
    return -1;
  }

  // Takes one step and returns the pane to focus, or null.
  go(dir, open, now) {
    this.keep();
    const i = this.find(dir, open);
    if (i < 0) return null;
    this.at = i;
    this.pane = this.steps[i];
    this.since = now;
    return this.pane;
  }
}
