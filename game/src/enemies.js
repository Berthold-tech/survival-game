// Wolves: the night threat. They spawn at the world's edge after dusk, chase the
// survivor when close, and attack on contact. Dawn sends them running home.
// A wolf that comes too close to a burning campfire keeps its distance.
import { WOLF_HP, WOLF_SPEED, WOLF_DAMAGE, WOLF_ATTACK_COOLDOWN_S, WOLF_SIGHT } from './config.js';

export function createWolf(x, y) {
  return {
    x, y, hp: WOLF_HP, maxHp: WOLF_HP, speed: WOLF_SPEED,
    attackTimer: 0, state: 'hunt', // 'hunt' | 'flee'
    growlTimer: 2 + Math.random() * 4, anim: Math.random() * 10,
  };
}

export function spawnNightWolves(state) {
  const count = Math.min(2 + state.day, 5);
  const edge = [];
  for (let i = 0; i < count; i++) {
    const side = i % 4;
    const m = 60;
    let x = 0;
    let y = 0;
    if (side === 0) { x = m + Math.random() * (state.worldW - 2 * m); y = m; }
    if (side === 1) { x = m + Math.random() * (state.worldW - 2 * m); y = state.worldH - m; }
    if (side === 2) { x = m; y = m + Math.random() * (state.worldH - 2 * m); }
    if (side === 3) { x = state.worldW - m; y = m + Math.random() * (state.worldH - 2 * m); }
    edge.push(createWolf(x, y));
  }
  return edge;
}

export function updateWolves(wolves, player, campfires, dt, now, isNight) {
  for (const w of wolves) {
    w.anim += dt * 8;
    w.attackTimer = Math.max(0, w.attackTimer - dt);
    w.growlTimer -= dt;
    if (!isNight) { w.state = 'flee'; }
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    w.facing = dx >= 0 ? 1 : -1;
    // A burning campfire holds wolves at bay.
    let nearFire = false;
    for (const f of campfires) {
      if (f.fuel > 0 && Math.hypot(f.x - w.x, f.y - w.y) < 110) { nearFire = true; break; }
    }
    if (w.state === 'flee') {
      w.x += (w.x - player.x) / dist * w.speed * dt;
      w.y += (w.y - player.y) / dist * w.speed * dt;
      continue;
    }
    if (dist < WOLF_SIGHT && !nearFire) {
      w.x += (dx / dist) * w.speed * dt;
      w.y += (dy / dist) * w.speed * dt;
      if (dist < 30 && w.attackTimer <= 0) {
        w.attackTimer = WOLF_ATTACK_COOLDOWN_S;
        return { hit: true, damage: WOLF_DAMAGE, wolf: w };
      }
    } else if (dist >= WOLF_SIGHT) {
      // Prowl slowly toward the survivor's camp.
      w.x += (dx / dist) * w.speed * 0.35 * dt;
      w.y += (dy / dist) * w.speed * 0.35 * dt;
    }
  }
  return null;
}

// Melee attack: returns the wolves hit (for damage + knockback + drops).
export function attackWolves(wolves, player, damage, range) {
  const hit = [];
  for (const w of wolves) {
    const dx = w.x - player.x;
    const dy = w.y - player.y;
    const dist = Math.hypot(dx, dy);
    const facingOk = player.facing === 0 || Math.sign(dx) === player.facing || Math.abs(dx) < 20;
    if (dist < range + 14 && facingOk) {
      w.hp -= damage;
      const push = 26;
      w.x += (dx / (dist || 1)) * push;
      w.y += (dy / (dist || 1)) * push;
      hit.push(w);
    }
  }
  return hit;
}
