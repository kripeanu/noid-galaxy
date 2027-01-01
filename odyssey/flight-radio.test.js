import test from "node:test";
import assert from "node:assert/strict";
import { flightRadio, orbitCommand } from "./flight-radio.js";

test("ECHO flight computer distinguishes the Echo relay and gives actionable calls", () => {
  assert.match(flightRadio("launch", {destination: "Amethyst"}), /ECHO · Haven cleared.*Amethyst/);
  assert.match(flightRadio("relay"), /ECHO · Echo relay.*35 extra seconds/);
  assert.match(flightRadio("reversal"), /Switch direction/);
  assert.match(flightRadio("returning"), /brake/);
  assert.match(flightRadio("dock"), /75 m.*51 m\/s/);
  assert.match(flightRadio("hit", {reason: "Rock strike", hull: 2}), /Hull 2/);
  assert.equal(flightRadio("unknown"), "");
});
test("Orbital commands follow signed error, and adapt to keyboard or touch", () => {
  assert.equal(orbitCommand(0.02), "On target");
  assert.equal(orbitCommand(0.3), "D · Clockwise");
  assert.equal(orbitCommand(-0.3), "A · Counterclockwise");
  assert.equal(orbitCommand(0.3, true), "Right · Clockwise");
  assert.equal(orbitCommand(-0.3, true), "Left · Counterclockwise");
});
