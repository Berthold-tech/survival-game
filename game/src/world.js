// World generation and terrain queries for Emberfall.
// The world is a tile grid (grass, forest floor, sand, water) plus resource entities:
// trees to chop, rocks to mine, berry bushes to pick, grass tufts for fiber.
// All placement comes from the seeded RNG, so a seed rebuilds the same island.
import { TILE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { mulberry32, shuffleSeeded } from './random.js';

export const TILE_KIND = { GRASS: 0, FOREST: 1, SAND: 2, WATER: 3 };

export function generateWorld(seed) {
  const rand = mulberry32(seed);
  const tiles = new Uint8Array(WORLD_COLS * WORLD_ROWS);
  const resources = [];
  let id = 0;

  // Base: grass everywhere.
  tiles.fill(TILE_KIND.GRASS);

  // A pond in the north-west, ringed with sand.
  const pondCx = 9 + Math.floor(rand() * 4);
  const pondCy = 7 + Math.floor(rand() * 3);
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const d = Math.hypot(x - pondCx, y - pondCy);
      if (d < 3.4) tiles[y * WORLD_COLS + x] = TILE_KIND.WATER;
      else if (d < 4.6) tiles[y * WORLD_COLS + x] = TILE_KIND.SAND;
    }
  }

  // Forest patches: darker floor tiles where trees cluster.
  const patchCount = 7;
  for (let p = 0; p < patchCount; p++) {
    const cx = 4 + Math.floor(rand() * (WORLD_COLS - 8));
    const cy = 4 + Math.floor(rand() * (WORLD_ROWS - 8));
    const r = 3 + Math.floor(rand() * 3);
    for (let y = Math.max(0, cy - r); y <= Math.min(WORLD_ROWS - 1, cy + r); y++) {
      for (let x = Math.max(0, cx - r); x <= Math.min(WORLD_COLS - 1, cx + r); x++) {
        if (Math.hypot(x - cx, y - cy) <= r && tiles[y * WORLD_COLS + x] === TILE_KIND.GRASS) {
          tiles[y * WORLD_COLS + x] = TILE_KIND.FOREST;
        }
      }
    }
  }

  const tileAt = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return TILE_KIND.WATER;
    return tiles[ty * WORLD_COLS + tx];
  };
  const walkable = (tx, ty) => tileAt(tx, ty) !== TILE_KIND.WATER;

  // Scatter resource spots on walkable tiles, away from the spawn clearing.
  const spawnTx = Math.floor(WORLD_COLS / 2);
  const spawnTy = Math.floor(WORLD_ROWS / 2);
  const spots = [];
  for (let y = 2; y < WORLD_ROWS - 2; y++) {
    for (let x = 2; x < WORLD_COLS - 2; x++) {
      if (!walkable(x, y)) continue;
      if (Math.hypot(x - spawnTx, y - spawnTy) < 3) continue;
      spots.push([x, y]);
    }
  }
  const shuffled = shuffleSeeded(rand, spots);
  const place = (kind, count, needForest) => {
    let placed = 0;
    for (const [x, y] of shuffled) {
      if (placed >= count) break;
      if (needForest && tileAt(x, y) !== TILE_KIND.FOREST) continue;
      if (!needForest && tileAt(x, y) === TILE_KIND.FOREST) continue;
      if (resources.some((r) => r.tx === x && r.ty === y)) continue;
      const hp = kind === 'tree' ? 3 : kind === 'rock' ? 3 : kind === 'bush' ? 2 : 1;
      resources.push({ id: id++, kind, tx: x, ty: y, x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, hp, maxHp: hp, sway: rand() * Math.PI * 2 });
      placed++;
    }
  };
  place('tree', 46, true);
  place('tree', 10, false);
  place('rock', 20, false);
  place('bush', 16, false);
  place('grass', 34, false);

  return {
    seed, tiles, resources, spawnX: (spawnTx + 0.5) * TILE, spawnY: (spawnTy + 0.5) * TILE,
    tileAt, walkable,
    resourceAt(tx, ty) { return resources.find((r) => r.tx === tx && r.ty === ty) || null; },
  };
}

// Is a pixel position inside a walkable tile (and not inside a solid resource)?
export function isFree(world, x, y, radius) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (!world.walkable(tx, ty)) return false;
  for (const r of world.resources) {
    if (r.kind === 'tree' || r.kind === 'rock') {
      const dx = x - r.x;
      const dy = y - r.y;
      if (dx * dx + dy * dy < (radius + 13) * (radius + 13)) return false;
    }
  }
  return true;
}

// Nearest resource of any kind within range of a pixel position.
export function nearestResource(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const r of world.resources) {
    const dx = r.x - x;
    const dy = r.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}
