// Check the browser's scalar implementation against all six published vectors.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const K = require("./constants.json");
const context = vm.createContext({ K });
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "cpu.js"), "utf8"),
  context,
);
assert.equal(K.tests.length, 6);
for (const vector of K.tests) {
  const job = context.prepare(vector);
  const digest = context.hash(job, job.start);
  assert.equal(digest, job.expected, job.name);
  assert.ok(context.check(job, digest), job.name + " target");
  console.log("OK", job.name);
}
