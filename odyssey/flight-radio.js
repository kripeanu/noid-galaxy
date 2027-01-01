// ECHO is a playful, protective onboard computer. Urgent instructions stay short.
const messages = {
  ignition: () => "Systems green. Clamps releasing. Try not to scratch the station, Commander.",
  launch: ({ destination }) => `Haven cleared. Course set for ${destination}, Commander.`,
  chase: () => "Emerald Wake ahead. Three signals, one very suspicious comet.",
  orbit: () => "Orbit locked. Follow the mint arc; I'll call the reversal.",
  reversal: () => "Polarity reversed. Switch direction now.",
  returning: () => "Hold full. Return to Haven and brake before docking. Snacks are not included.",
  resume: () => "Approach Amethyst to resume extraction.",
  collision: () => "Collision course. Evade with lateral thrust.",
  pull: ({ touch }) => touch ? "Strong pull. Steer away and boost." : "Strong pull. Steer away and use Shift.",
  dock: () => "Dock within 75 m and below 51 m/s. Easy does it.",
  hit: ({ reason, hull }) => `${reason}. Hull ${hull}. ${hull<=1?"Critical. Seek repairs.":"That was not a docking manoeuvre."}`,
  repaired: () => "Caldera serviced your hull and refilled boost. Please keep the receipt.",
  relay: () => "Echo relay log recovered. You have 35 extra seconds. You're welcome.",
  sample: ({count}) => [null,"Sample one secured. Look at us, doing science.","Two samples. The cargo hold is developing a personality.","Three secured. One more; resist the urge to collect the entire asteroid."][count],
  heat: () => "Cutter overheated. Release the beam and let it cool.",
  signal: ({count}) => [null,"Signal one recovered. That's our ship ID. Curious.","Second signal acquired. Timestamp: tomorrow. Well, that's unsettling.","All signals recovered. Return to Haven. I have questions."][count],
  success: () => "Docking confirmed. Cargo delivered. Not bad, Commander.",
  cometSuccess: () => "Docking confirmed. Recording secured. I recommend a long discussion with causality.",
  failure: ({reason}) => `${reason}. Flight terminated. We will do better next time.`,
  lowTime: () => "Thirty seconds remaining. Haven is waiting, Commander.",
  reroute: ({destination}) => `Course updated for ${destination}.`,
  test: () => "ECHO online. Sarcasm module operational. Obviously.",
  briefing: () => "Flight report ready. My confidence in our landing is cautiously optimistic.",
};
export function flightRadio(event, context = {}) {
  const line = messages[event]?.(context);
  return line ? `ECHO · ${line}` : "";
}
export const radioCases = ["ignition","chase","orbit","reversal","returning","resume","collision","dock","repaired","relay","success","cometSuccess","lowTime","test","heat","briefing"].map(event=>[event,{}]);
for (const destination of ["Haven","Amethyst","Caldera","Echo","Frostline","Ember","Emerald Wake"]) radioCases.push(["launch",{destination}],["reroute",{destination}]);
for (const touch of [false,true]) radioCases.push(["pull",{touch}]);
for (const reason of ["Rock strike","Core impact","Comet impact"]) for(let hull=0;hull<=4;hull++) radioCases.push(["hit",{reason,hull}]);
for (const reason of ["Hull breached","Flight time expired","Lost beyond the horizon"]) radioCases.push(["failure",{reason}]);
for(let count=1;count<=3;count++)radioCases.push(["sample",{count}],["signal",{count}]);
export function orbitCommand(error, touch = false) {
  if (Math.abs(error) < 0.11) return "On target";
  if (error > 0) return touch ? "Right · Clockwise" : "D · Clockwise";
  return touch ? "Left · Counterclockwise" : "A · Counterclockwise";
}
