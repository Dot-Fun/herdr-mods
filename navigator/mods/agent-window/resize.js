const MIN = { w: 360, h: 180 };

// The frame { x, y, w, h } after a drag of an edge or corner ("n", "se", …) by dx, dy. As on macOS:
// Option resizes both sides at once, and Shift keeps the proportions.
export function resize(f, edge, dx, dy, { alt, shift } = {}) {
  const has = (s) => edge.includes(s), both = alt ? 2 : 1;
  let w = f.w + (has("e") ? dx : has("w") ? -dx : 0) * both, h = f.h + (has("s") ? dy : has("n") ? -dy : 0) * both;
  if (shift) {
    const kw = w / f.w, kh = h / f.h; // the side that changed most leads
    const k = Math.max(Math.abs(kw - 1) > Math.abs(kh - 1) ? kw : kh, MIN.w / f.w, MIN.h / f.h);
    [w, h] = [f.w * k, f.h * k];
  }
  w = Math.max(w, MIN.w); h = Math.max(h, MIN.h);
  // The side across from the one in hand stays where it is, and the middle does if there is none.
  const x = !alt && has("w") ? f.x + f.w - w : !alt && has("e") ? f.x : f.x + (f.w - w) / 2;
  const y = !alt && has("n") ? f.y + f.h - h : !alt && has("s") ? f.y : f.y + (f.h - h) / 2;
  return { x, y: Math.max(0, y), w, h };
}
