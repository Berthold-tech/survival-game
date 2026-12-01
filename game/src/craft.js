// Gathering and crafting: the gather → craft loop that makes it a survival game.
// Gathering hits a resource until it breaks and drops its yield; crafting spends
// inventory on recipes (some need a burning campfire nearby).
import { RECIPES } from './config.js';
import { addItem, hasItems, takeItems } from './player.js';

const YIELDS = { tree: 'wood', rock: 'stone', bush: 'berry', grass: 'fiber' };

export function gatherHit(state, resource) {
  if (!resource) return null;
  resource.hp -= 1;
  if (resource.hp > 0) return { broke: false, item: null, kind: resource.kind };
  const item = YIELDS[resource.kind];
  const count = resource.kind === 'tree' ? 2 : resource.kind === 'bush' ? 3 : 1;
  addItem(state.player, item, count);
  state.player.gathered += count;
  // Remove the spent resource from the world.
  const i = state.world.resources.indexOf(resource);
  if (i >= 0) state.world.resources.splice(i, 1);
  // Bushes grow back at dawn; trees and rocks leave stumps/rubble behind as a trace.
  if (resource.kind === 'bush') state.regrow.push({ kind: 'bush', tx: resource.tx, ty: resource.ty, atDay: state.day + 1 });
  return { broke: true, item, count, kind: resource.kind };
}

export function regrowAtDawn(state) {
  for (const r of state.regrow.splice(0)) {
    if (r.atDay <= state.day) {
      state.world.resources.push({ id: state.world.resources.length + 1000, kind: r.kind, tx: r.tx, ty: r.ty, x: (r.tx + 0.5) * 40, y: (r.ty + 0.5) * 40, hp: 2, maxHp: 2, sway: 0 });
    } else {
      state.regrow.push(r);
    }
  }
}

export function nearBurningFire(state) {
  return state.campfires.some((f) => f.fuel > 0 && Math.hypot(f.x - state.player.x, f.y - state.player.y) < 130);
}

export function canCraft(state, recipe) {
  if (!hasItems(state.player, recipe.cost)) return false;
  if (recipe.needsFire && !nearBurningFire(state)) return false;
  return true;
}

export function craftItem(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraft(state, recipe)) return null;
  takeItems(state.player, recipe.cost);
  state.player.crafted++;
  if (recipeId === 'campfire') {
    state.campfires.push({ x: state.player.x + 44 * state.player.facing, y: state.player.y + 10, fuel: 120, maxFuel: 120, flicker: 0 });
    return { built: 'campfire' };
  }
  addItem(state.player, recipeId, 1);
  return { built: recipeId };
}

export function feedCampfire(state) {
  const fire = state.campfires.find((f) => Math.hypot(f.x - state.player.x, f.y - state.player.y) < 90);
  if (!fire) return false;
  if ((state.player.inventory.wood || 0) <= 0) return false;
  if (fire.fuel >= fire.maxFuel) return false;
  state.player.inventory.wood--;
  fire.fuel = Math.min(fire.maxFuel, fire.fuel + 60);
  return true;
}
