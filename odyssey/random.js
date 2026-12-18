export function rng(s) {
  return () =>
    ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
