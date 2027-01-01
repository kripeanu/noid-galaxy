// Local game resources only. A heat trip destroys the current cut, never cargo.
export const fields = {
  1: { mineral:"Amethyst", spin:0.115, heat:0.34, color:0xd49aff },
  5: { mineral:"Titanium", spin:0.072, heat:0.27, color:0x70eaff },
  6: { mineral:"Iridium", spin:0.18, heat:0.50, color:0xffb551 },
};
export function cutter() {
  return {heat:0, trip:false, firing:false, cargo:[], veins:{}};
}
export function cut(tool, node, field, dt, expert) {
  tool.firing = !!node && !node.spent && !tool.trip && tool.cargo.length < 4;
  if (!tool.firing) {
    tool.heat = Math.max(0, tool.heat - dt*(tool.trip ? .32 : .54));
    if (!tool.heat) tool.trip = false;
    return;
  }
  tool.heat += dt*field.heat*(expert ? 1.18 : 1);
  if (tool.heat >= 1) {
    tool.trip = true;
    tool.firing = false;
    tool.heat = 1;
    node.progress = 0;
    return "trip";
  }
  node.progress += dt / (node.rich ? 2.4 : 1.45);
  if (node.progress >= 1) {
    node.spent = true;
    tool.firing = false;
    tool.cargo.push({name:field.mineral, units:node.rich ? 3 : 1});
    return "break";
  }
}
