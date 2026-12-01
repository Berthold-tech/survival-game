// Deterministic screenshot staging: ?shot=start|day|night|craft sets the game to a
// fixed, readable scene for the entry's screenshots. The simulation is frozen in
// these scenes so the render is identical every time the page loads.
import { nearestResource } from './world.js';
import { createWolf } from './enemies.js';

function stockInventory(player, items) {
  for (const [k, v] of Object.entries(items)) player.inventory[k] = v;
}

function placeNearTrees(state) {
  // Put the survivor beside a tree and a bush, in daylight, for the day shot.
  const tree = state.world.resources.find((r) => r.kind === 'tree');
  const bush = state.world.resources.find((r) => r.kind === 'bush');
  if (tree) {
    state.player.x = tree.x + 96;
    state.player.y = tree.y + 64;
  }
  return { tree, bush };
}

export function applyShot(state, name) {
  const p = state.player;
  state.frozen = true;
  if (name === 'start') {
    state.screen = 'title';
    state.timeInDay = 20;
    return;
  }
  state.screen = 'play';
  if (name === 'day') {
    state.day = 1;
    state.timeInDay = 22; // mid-morning
    placeNearTrees(state);
    stockInventory(p, { wood: 6, stone: 4, berry: 3, fiber: 2 });
    p.equipped = 'axe';
    p.health = 100;
    p.hunger = 88;
    p.gathered = 6;
    // A half-chopped tree shows gathering in progress.
    const tree = nearestResource(state.world, p.x, p.y, 200);
    if (tree && tree.kind === 'tree') tree.hp = 1;
    state.messages.push({ text: 'Chopped a pine — +2 Wood', at: state.now });
    state.objective = 'Gather wood and stone — build a campfire before dark';
  } else if (name === 'night') {
    state.day = 2;
    state.timeInDay = 82; // deep night
    placeNearTrees(state);
    stockInventory(p, { wood: 4, stone: 2, berry: 5, fiber: 3, meat: 2, spear: 1 });
    p.equipped = 'spear';
    p.health = 82;
    p.hunger = 55;
    p.gathered = 12;
    state.campfires.push({ x: p.x - 90, y: p.y - 40, fuel: 96, maxFuel: 120, flicker: 0 });
    // Two wolves closing in from the dark, just inside the firelight.
    state.wolves.push(createWolf(p.x - 165, p.y - 95));
    state.wolves.push(createWolf(p.x + 145, p.y + 65));
    state.wolves[0].facing = -1;
    state.wolves[1].facing = -1;
    state.messages.push({ text: 'Night falls — wolves hunt!', at: state.now });
    state.objective = 'Night 2 — hold the fire, drive the wolves off';
  } else if (name === 'craft') {
    state.day = 2;
    state.timeInDay = 48; // late afternoon
    placeNearTrees(state);
    stockInventory(p, { wood: 9, stone: 6, berry: 5, fiber: 4, meat: 2, spear: 1 });
    p.equipped = 'axe';
    p.health = 94;
    p.hunger = 71;
    p.gathered = 14;
    p.crafted = 1;
    state.campfires.push({ x: p.x - 110, y: p.y + 50, fuel: 88, maxFuel: 120, flicker: 0 });
    state.craftOpen = true;
    state.messages.push({ text: 'Crafted a Wooden Spear', at: state.now });
    state.objective = 'Craft what you need — night comes soon';
  }
  state.score = (state.day - 1) * 1000 + p.gathered * 10 + p.kills * 150 + p.crafted * 50;
}
