// ECHO is a playful, protective onboard computer. Urgent instructions stay short.
const messages = {
  arkDeparture: () => "Silent Ark is in quarantine orbit. Let's find out why she went quiet.",
  arkArrival: () => "Whoa. Two point four kilometres of retired freighter. Stay on the service corridor, Commander.",
  arkRegistry: () => "Registry recovered. Ark zero seven. She carried whole mining settlements out here.",
  arkThermal: () => "Thermal log recovered. A damaged radiator forced the reactor offline. No engine can run without cooling.",
  arkRecorder: () => "Recorder recovered. All crew evacuated to Haven. Good. Nobody was left behind. Let's go home.",
  arkReturn: () => "All three records secure. Leaving the quarantine corridor.",
  arkSuccess: () => "Archive delivered. Ark zero seven has a story again, Commander.",
  nacreDeparture: () => "Nacre is a long way from home. Engaging our fictional transfer. Science awaits!",
  nacreArrival: () => "There is Aureon! See those rings? We are over Nacre's south pole. Let's sample that plume.",
  nacreSpectrum: () => "Water vapour signature acquired. Next, ice grains. Tiny snowflakes, huge discovery!",
  nacreSample: () => "Both observations secured! Head to the transfer beacon. Haven will want our data.",
  nacreReturn: () => "Transfer corridor clear. Homeward bound!",
  nacreDock: () => "Haven in sight. Ease us into the docking corridor.",
  nacreSuccess: () => "Research delivered! We just did a little bit of Cassini-style science, Commander.",
  ignition: () => "Hey, Commander! All systems green. Clamps releasing. Ooh, here we go!",
  launch: ({ destination }) => `Haven cleared! Next stop, ${destination}. Ready when you are!`,
  chase: () => "Ooh, Emerald Wake! Three signals from one very suspicious comet. I like a good mystery.",
  orbit: () => "Nice, orbit locked! Follow the mint arc. I will tell you when to reverse.",
  reversal: () => "Polarity reversed! Switch direction now.",
  returning: () => "Hold full! Nice work, Commander. Let's head home to Haven, and brake before docking.",
  resume: () => "Approach Amethyst to resume extraction.",
  collision: () => "Watch out! Debris ahead. Strafe to dodge!",
  pull: ({ touch }) => touch ? "Strong pull. Steer away and boost." : "Strong pull. Steer away and use Shift.",
  dock: () => "Dock within 75 m and below 51 m/s. Easy does it.",
  hit: ({ reason, hull }) => `${reason}. Hull ${hull}. ${hull<=1?"Critical. Seek repairs.":"Oof! That rock came out of nowhere, huh?"}`,
  repaired: () => "Ahh, much better! Hull repaired. Boost refilled. Let's keep it that way.",
  relay: () => "Echo relay log recovered. You have 35 extra seconds. You're welcome.",
  sample: ({count}) => [null,"Ooh! Our first sample! Look at us, doing science.","Two samples! Halfway there, buddy.","Three already! Just one more. No, we cannot take the whole asteroid."][count],
  heat: () => "Whoa, cutter overheated. Release the beam and let it cool.",
  signal: ({count}) => [null,"Signal one recovered. That's our ship ID. Curious.","Second signal acquired. Timestamp: tomorrow. Well, that's unsettling.","We got them all! Head back to Haven. I have SO many questions."][count],
  success: () => "We made it! Docking confirmed. Nice flying, Commander.",
  cometSuccess: () => "Docking confirmed. Recording secured. I recommend a long discussion with causality.",
  failure: ({reason}) => `${reason}. Flight terminated. We will do better next time.`,
  lowTime: () => "Thirty seconds remaining. Haven is waiting, Commander.",
  reroute: ({destination}) => `Course updated for ${destination}.`,
  test: () => "Hi, Commander! Echo here. Tiny robot, big galaxy. Ready for an adventure?",
  briefing: () => "All right, Commander! Let's see how we are doing.",
};
export function flightRadio(event, context = {}) {
  const line = messages[event]?.(context);
  return line ? `ECHO · ${line}` : "";
}
export const radioCases = ["arkDeparture","arkArrival","arkRegistry","arkThermal","arkRecorder","arkReturn","arkSuccess","nacreDeparture","nacreArrival","nacreSpectrum","nacreSample","nacreReturn","nacreDock","nacreSuccess","ignition","chase","orbit","reversal","returning","resume","collision","dock","repaired","relay","success","cometSuccess","lowTime","test","heat","briefing"].map(event=>[event,{}]);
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
