// Independent scalar reference. No job input from any network.
const mask = (1n << 128n) - 1n,
  MASK64 = (1n << 64n) - 1n;
const hex = (x, n = 16) =>
  x
    .toString(16)
    .padStart(n * 2, "0")
    .match(/../g)
    .reverse()
    .join("");
const le = (s) => BigInt("0x" + s.match(/../g).reverse().join(""));
const bases = K.base.map((row) => row.map(BigInt)),
  rc = K.rc.map((row) => row.map(BigInt));
const matrices = [K.full, K.partial].map((m) =>
  m.map((row) => row.map(BigInt)),
);
function change(a, inv = 0) {
  let r = 0n;
  for (let i = 0; a > 0n; i++, a >>= 1n) if (a & 1n) r ^= bases[inv][i];
  return r;
}
function xtime(a) {
  return ((a << 1n) & mask) ^ ((a >> 127n) * 135n);
}
function gf(a, b) {
  let x = 0n;
  for (; b; b >>= 1n) {
    if (b & 1n) x ^= a;
    a = xtime(a);
  }
  return x;
}
function sbox(x) {
  let y = gf(x, x),
    z = gf(x, y);
  return gf(x, gf(z, z));
}
function mix(a, kind) {
  return matrices[kind].map((row) =>
    row.reduce((s, c, j) => s ^ (c === 1n ? a[j] : gf(a[j], c)), 0n),
  );
}
function perm(s) {
  s = mix(s, 0);
  for (let i = 0; i < 66; i++) {
    const partial = +(i >= 4 && i < 62);
    for (let j = 0; j < (partial ? 1 : 4); j++) s[j] = sbox(s[j] ^ rc[j][i]);
    s = mix(s, partial);
  }
  return s;
}
function prepare(v) {
  const [name, raw, base, expected, threshold] = v;
  const fields = raw.match(/.{32}/g).map((x) => change(le(x)));
  let s = [0n, 0n, ...K.iv.map(BigInt)];
  for (let i = 0; i < 10; i += 2) {
    s[0] ^= fields[i];
    s[1] ^= fields[i + 1];
    s = perm(s);
  }
  const start = le(base);
  return {
    name,
    base,
    start,
    expected,
    threshold,
    pre: s,
    last: fields.slice(11),
  };
}
function hash(job, n) {
  let s = job.pre.slice();
  const tail = [change(n), ...job.last];
  for (let i = 0; i < 6; i += 2) {
    s[0] ^= tail[i];
    s[1] ^= tail[i + 1];
    s = perm(s);
  }
  return hex(change(s[0], 1)) + hex(change(s[1], 1));
}
function nonce(job, offset) {
  return (job.start & ~MASK64) | ((job.start + BigInt(offset)) & MASK64);
}
function check(job, s) {
  return s === job.expected && (!job.threshold || le(s) < le(job.threshold));
}
