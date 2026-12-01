// The survivor: movement, health and hunger, inventory, and eating.
// Pure state and rules here; rendering lives in render.js.
import { PLAYER_RADIUS, PLAYER_SPEED, HUNGER_DRAIN_PER_S, HEALTH_REGEN_PER_S, STARVE_DAMAGE_PER_S, EAT_VALUES, WORLD_W, WORLD_H } from './config.js';
import { isFree } from './world.js';

export function createPlayer(world) {
  return {
    x: world.spawnX, y: world.spawnY, radius: PLAYER_RADIUS,
    vx: 0, vy: 0, facing: 1, moving: false,
    health: 100, maxHealth: 100, hunger: 100, maxHunger: 100,
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0, torch: 0, spear: 0, bandage: 0, 'roast-berry': 0, 'cook-meat': 0 },
    equipped: 'axe', // 'axe' | 'spear' | 'torch'
    lastHurtAt: -99, attackCooldown: 0, gatherCooldown: 0,
    gathered: 0, crafted: 0, kills: 0, eaten: 0,
  };
}

export function movePlayer(player, world, input, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    const step = PLAYER_SPEED * dt;
    const nx = player.x + dx * step;
    const ny = player.y + dy * step;
    if (isFree(world, nx, player.y, player.radius)) player.x = nx;
    if (isFree(world, player.x, ny, player.radius)) player.y = ny;
    player.x = Math.max(player.radius, Math.min(WORLD_W - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(WORLD_H - player.radius, player.y));
  }
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.gatherCooldown = Math.max(0, player.gatherCooldown - dt);
}

export function tickVitals(player, dt, now, nearFire) {
  player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN_PER_S * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - STARVE_DAMAGE_PER_S * dt);
  } else if (player.hunger > 60 && now - player.lastHurtAt > 5) {
    const regen = HEALTH_REGEN_PER_S * dt * (nearFire ? 2 : 1);
    player.health = Math.min(player.maxHealth, player.health + regen);
  }
}

export function eatItem(player, item) {
  const value = EAT_VALUES[item];
  if (!value) return false;
  if ((player.inventory[item] || 0) <= 0) return false;
  if (item === 'berry' || item === 'roast-berry' || item === 'cook-meat') {
    if (player.hunger >= player.maxHunger) return false;
  }
  player.inventory[item]--;
  player.hunger = Math.min(player.maxHunger, player.hunger + value);
  player.eaten++;
  return true;
}

export function useBandage(player) {
  if ((player.inventory.bandage || 0) <= 0) return false;
  if (player.health >= player.maxHealth) return false;
  player.inventory.bandage--;
  player.health = Math.min(player.maxHealth, player.health + 30);
  return true;
}

export function hurtPlayer(player, damage, now) {
  player.health = Math.max(0, player.health - damage);
  player.lastHurtAt = now;
  return player.health <= 0;
}

export function addItem(player, item, count = 1) {
  player.inventory[item] = (player.inventory[item] || 0) + count;
}

export function hasItems(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inventory[item] || 0) >= n);
}

export function takeItems(player, cost) {
  for (const [item, n] of Object.entries(cost)) player.inventory[item] -= n;
}
