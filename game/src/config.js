// Emberfall configuration: every tunable number for the survival game lives here,
// so balance changes are one edit away from the systems that use them.
export const TILE = 40;
export const WORLD_COLS = 48;
export const WORLD_ROWS = 36;
export const WORLD_W = WORLD_COLS * TILE;
export const WORLD_H = WORLD_ROWS * TILE;

export const VIEW_W = 1280;
export const VIEW_H = 720;

// One full day: 55 s daylight, 15 s dusk, 30 s night.
export const DAY_LENGTH = 100;
export const DAY_PHASE = 55;
export const DUSK_PHASE = 70;
export const WIN_DAY = 6; // dawn of day 6 = survived 5 nights = victory

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 14;

export const HUNGER_DRAIN_PER_S = 0.42;
export const HEALTH_REGEN_PER_S = 1.0;
export const STARVE_DAMAGE_PER_S = 2.0;

export const WOLF_HP = 30;
export const WOLF_SPEED = 122;
export const WOLF_DAMAGE = 12;
export const WOLF_ATTACK_COOLDOWN_S = 1.0;
export const WOLF_SIGHT = 340;

export const AXE_DAMAGE = 8;
export const SPEAR_DAMAGE = 20;
export const ATTACK_RANGE = 56;
export const ATTACK_COOLDOWN_S = 0.38;
export const GATHER_RANGE = 64;

export const CAMPFIRE_LIGHT_RADIUS = 200;
export const LANTERN_RADIUS = 150;
export const TORCH_RADIUS = 210;
export const CAMPFIRE_FUEL_S = 120;

// Crafting recipes: id, name, what it costs, what it does, and whether it needs a campfire.
export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, needsFire: false,
    desc: 'Light + warmth. Wolves keep their distance. Cook food nearby.' },
  { id: 'torch', name: 'Torch', cost: { wood: 1, fiber: 1 }, needsFire: false,
    desc: 'Carry light into the dark. Press 3 to hold it.' },
  { id: 'spear', name: 'Wooden Spear', cost: { wood: 3, stone: 1 }, needsFire: false,
    desc: 'Reach and power. Two hits drop a wolf. Press 2 to wield it.' },
  { id: 'bandage', name: 'Bandage', cost: { fiber: 2, berry: 1 }, needsFire: false,
    desc: 'Restores 30 health. Press 4 to use it.' },
  { id: 'roast-berry', name: 'Roast Berries', cost: { berry: 3 }, needsFire: true,
    desc: 'Cooked at a campfire. Restores 30 hunger.' },
  { id: 'cook-meat', name: 'Cook Meat', cost: { meat: 1 }, needsFire: true,
    desc: 'Cooked at a campfire. Restores 45 hunger.' },
];

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fiber', meat: 'Raw Meat',
  torch: 'Torch', spear: 'Spear', bandage: 'Bandage',
  'roast-berry': 'Roast Berries', 'cook-meat': 'Cooked Meat',
};

export const EAT_VALUES = { berry: 18, 'roast-berry': 30, 'cook-meat': 45, meat: 6 };
