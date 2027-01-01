// Offline, contextual flight computer. Captions always work independently of voice.
const messages = {
  launch: ({ destination }) => `Haven cleared. Course set for ${destination}, Commander.`,
  orbit: () => "Orbit locked. Follow the mint arc; I'll call the reversal.",
  reversal: () => "Polarity reversed. Switch direction now.",
  returning: () => "Hold full. Return to Haven and brake before docking.",
  resume: () => "Approach Amethyst to resume extraction.",
  collision: () => "Collision course. Evade with lateral thrust.",
  pull: ({ touch }) => touch ? "Strong pull. Steer away and boost." : "Strong pull. Steer away and use Shift.",
  dock: () => "Dock within 75 m and below 51 m/s. Easy does it.",
  hit: ({ reason, hull }) => `${reason}. Hull ${hull}. Let's keep the ship in one piece.`,
  repaired: () => "Caldera serviced your hull and refilled boost.",
  relay: () => "Echo relay log recovered. You have 35 extra seconds.",
  success: () => "Docking confirmed. Cargo delivered. Not bad, Commander.",
  failure: ({reason}) => `${reason}. Flight terminated. We will do better next time.`,
  lowTime: () => "Thirty seconds remaining. Haven is waiting, Commander.",
  reroute: ({destination}) => `Course updated for ${destination}.`,
  test: () => "ECHO online. Your ship, my questionable jokes.",
};
export function flightRadio(event, context = {}) {
  const line = messages[event]?.(context);
  return line ? `ECHO · ${line}` : "";
}
// Keep the moving-arc prompt available in text, not only in the canvas.
export function orbitCommand(error, touch = false) {
  if (Math.abs(error) < 0.11) return "On target";
  if (error > 0) return touch ? "Right · Clockwise" : "D · Clockwise";
  return touch ? "Left · Counterclockwise" : "A · Counterclockwise";
}
