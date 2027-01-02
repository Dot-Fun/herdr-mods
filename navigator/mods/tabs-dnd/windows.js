// Opens the floating windows. Herdr can move an open window, but not resize it. So a window that
// changes size is opened again over itself, and the earlier one closes once the new one is drawn.
// A frame is { x, y, w, h } in the pixels of Herdr's window. Sizes inside a mod are divided by the zoom.
import { openOverlay, settings, shared, focused } from "herdr";

const BAR = 38, EDGE = 5, LINE = 1; // title bar, grab strip, and the line Herdr draws around; agent-window has them too
const CHIP = { w: 230, h: 28 }; // a minimized window, over the empty middle of the status bar
const view = () => globalThis.window.viewport_size();
const others = (terminal) => Object.values(shared("agent-window.open") ?? {}).filter((o) => o.terminal !== terminal);

// The front window: the one with the keyboard, else the one last opened, resized or pressed.
export function front() {
  const all = others(null).filter((o) => !o.small), f = focused();
  return all.find((o) => f && !f.pane && o.terminal === f.terminal) ?? all.sort((a, b) => b.touched - a.touched)[0];
}

// As large as the peek, and in its place, until the person gives a window another size or place.
export function first(terminal) {
  const { width: vw, height: vh } = view();
  const f = shared("agent-window.frame") ?? { x: vw * 0.1, y: vh * 0.1, w: vw * 0.8, h: vh * 0.8 };
  // Beside other open windows, it sits a little lower and to the right, so none hides another.
  const shift = (others(terminal).filter((o) => !o.small).length % 3) * 30;
  return { ...f, x: f.x + shift, y: f.y + shift };
}

// want: { terminal, frame, old, back, small, peek }. old: the overlay it takes the place of. back: the
// frame before it was zoomed. small: minimized, only its title bar, at the bottom. No frame: zoomed.
export function show({ terminal, frame, old, back, small, peek }) {
  const { width: vw, height: vh } = view(), z = settings().zoom || 1, px = Math.round;
  frame ??= { x: 8, y: 8, w: vw - 16, h: vh - 16 };
  // Herdr's window may be smaller than it was: keep the title bar and its buttons in reach.
  const w = Math.min(frame.w, vw), h = Math.min(frame.h, vh);
  frame = { w, h, x: Math.max(0, Math.min(frame.x, vw - w)), y: Math.max(0, Math.min(frame.y, vh - h)) };
  let at = frame;
  if (small) {
    const taken = others(terminal).map((o) => o.small), w = CHIP.w * z, h = (CHIP.h + 2 * LINE) * z;
    for (small = 1; taken.includes(small);) small++;
    at = { x: vw * 0.38 + (small - 1) * (w + 6), y: vh - h - 2, w, h };
  }
  const part = (name, more) => ({ mod: "agent-window", props: { terminal, part: name, ...more } });
  const strip = (name) => ({ type: "block", size: { px: EDGE }, content: part(name) });
  const bar = { type: "block", size: { px: small ? CHIP.h : BAR }, content: part("bar", { old, peek, frame, back, small }) };
  openOverlay({ kind: "window", at: { x: px(at.x), y: px(at.y) }, width: px(at.w / z), height: px(at.h / z),
    // Not resizable: Herdr's own divider handles would cover our strips, and do nothing in a window.
    layout: { type: "column", resizable: false, children: small ? [bar] : [bar,
      { type: "row", resizable: false, children: [strip("left"), { type: "block", content: { terminal } }, strip("right")] },
      strip("bottom")] } });
}
