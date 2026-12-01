// Emberfall bootstrap and game loop: state machine (title → play → dead/won),
// day/night progression, gathering, combat, crafting, and the deterministic
// ?shot= staging used for the entry's screenshots.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, DAY_LENGTH, DAY_PHASE, DUSK_PHASE, WIN_DAY, ATTACK_RANGE, ATTACK_COOLDOWN_S, GATHER_RANGE, RECIPES, AXE_DAMAGE, SPEAR_DAMAGE } from './config.js';
import { generateWorld, nearestResource } from './world.js';
import { createPlayer, movePlayer, tickVitals, eatItem, useBandage, hurtPlayer } from './player.js';
import { spawnNightWolves, updateWolves, attackWolves } from './enemies.js';
import { gatherHit, regrowAtDawn, nearBurningFire, canCraft, craftItem, feedCampfire } from './craft.js';
import { createInput, attachInput, consumePress, endFrame } from './input.js';
import { createAudio, unlockAudio, sfx } from './audio.js';
import { createRenderer, render, daylightAt } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

window.addEventListener('error', (e) => {
  document.title = `EMBERFALL ERROR: ${e.message}`;
});

function bestScore() {
  try { return Number(window.localStorage.getItem('emberfall-best') || 0); } catch { return 0; }
}
function saveBest(score) {
  try { window.localStorage.setItem('emberfall-best', String(score)); } catch { /* offline play: ignore */ }
}

function createState(seed) {
  const world = generateWorld(seed);
  const player = createPlayer(world);
  return {
    seed, world, player,
    worldW: WORLD_W, worldH: WORLD_H,
    screen: 'title', // 'title' | 'play' | 'dead' | 'won'
    paused: false, craftOpen: false, frozen: false,
    day: 1, timeInDay: 8, now: 0,
    wolves: [], campfires: [], regrow: [],
    messages: [], floaters: [],
    score: 0, best: bestScore(),
    nightSpawned: false, objective: 'Press ENTER — gather wood and stone before dark',
  };
}

let state = createState(1);
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();
attachInput(input, canvas);

function say(text) {
  state.messages.push({ text, at: state.now });
  if (state.messages.length > 6) state.messages.shift();
  statusEl.textContent = text;
}

function floater(x, y, text) {
  state.floaters.push({ x, y, text, life: 1.4 });
}

function computeScore() {
  const p = state.player;
  state.score = (state.day - 1) * 1000 + p.gathered * 10 + p.kills * 150 + p.crafted * 50 + (state.screen === 'won' ? 2000 : 0);
}

function updateObjective() {
  const p = state.player;
  const day = daylightAt(state.timeInDay);
  if (state.campfires.length === 0 && day > 0.3) {
    state.objective = 'Gather wood and stone — build a campfire before dark';
  } else if (day <= 0.3 && state.timeInDay < DAY_LENGTH) {
    state.objective = `Night ${state.day} — stay by the fire, drive the wolves off`;
  } else if (state.campfires.length > 0) {
    state.objective = `Day ${state.day} — the fire holds. Gather, craft, survive to Day ${WIN_DAY}`;
  }
}

function tryGather() {
  const p = state.player;
  if (p.gatherCooldown > 0) return;
  const res = nearestResource(state.world, p.x, p.y, GATHER_RANGE);
  if (!res) return;
  p.gatherCooldown = 0.45;
  const result = gatherHit(state, res);
  if (!result) return;
  if (result.broke) {
    sfx.pickup(audio);
    floater(res.x, res.y - 20, `+${result.count} ${result.item === 'wood' ? 'Wood' : result.item === 'stone' ? 'Stone' : result.item === 'berry' ? 'Berries' : 'Fiber'}`);
    say(result.kind === 'tree' ? `Chopped a pine — +${result.count} Wood` : result.kind === 'rock' ? `Mined a rock — +${result.count} Stone` : result.kind === 'bush' ? `Picked berries — +${result.count} Berries` : `Gathered fiber — +${result.count} Fiber`);
  } else {
    sfx.chop(audio);
  }
}

function tryAttack() {
  const p = state.player;
  if (p.attackCooldown > 0) return;
  p.attackCooldown = ATTACK_COOLDOWN_S;
  sfx.swing(audio);
  const damage = p.equipped === 'spear' ? SPEAR_DAMAGE : AXE_DAMAGE;
  const hit = attackWolves(state.wolves, p, damage, ATTACK_RANGE);
  for (const w of hit) {
    floater(w.x, w.y - 24, `-${damage}`);
    if (w.hp <= 0) {
      sfx.wolfDie(audio);
      p.kills++;
      state.player.inventory.meat = (state.player.inventory.meat || 0) + 2;
      floater(w.x, w.y - 44, '+2 Meat');
      say('Wolf down — +2 Raw Meat');
    }
  }
  state.wolves = state.wolves.filter((w) => w.hp > 0);
}

function craftRowAt(mx, my) {
  if (!state.craftOpen) return -1;
  const panelW = 430;
  const x0 = VIEW_W - panelW - 16;
  const y0 = 120;
  if (mx < x0 + 8 || mx > x0 + panelW - 8) return -1;
  const i = Math.floor((my - (y0 + 40)) / 58);
  if (i < 0 || i >= RECIPES.length) return -1;
  const y = y0 + 40 + i * 58;
  if (my < y || my > y + 52) return -1;
  return i;
}

function tryCraft(index) {
  const recipe = RECIPES[index];
  if (!recipe) return;
  if (!canCraft(state, recipe)) {
    if (recipe.needsFire && !nearBurningFire(state)) say('That needs a burning campfire nearby');
    else say(`Not enough for ${recipe.name}`);
    return;
  }
  const made = craftItem(state, recipe.id);
  if (!made) return;
  sfx.craft(audio);
  if (made.built === 'campfire') {
    sfx.fire(audio);
    say('Campfire built — the dark keeps its distance');
  } else {
    say(`Crafted ${recipe.name}`);
  }
}

function handleKeys() {
  if (consumePress(input, 'Enter')) {
    unlockAudio(audio);
    if (state.screen === 'title') {
      state.screen = 'play';
      say('Day 1 — gather wood and stone before dark');
      sfx.dawn(audio);
    }
  }
  if (consumePress(input, 'KeyR')) {
    if (state.screen === 'dead' || state.screen === 'won') restart();
  }
  if (consumePress(input, 'KeyP')) {
    if (state.screen === 'play') state.paused = !state.paused;
  }
  if (consumePress(input, 'KeyM')) {
    audio.muted = !audio.muted;
    say(audio.muted ? 'Sound off' : 'Sound on');
  }
  if (state.screen !== 'play' || state.paused) return;
  if (consumePress(input, 'KeyC')) state.craftOpen = !state.craftOpen;
  if (consumePress(input, 'Escape')) state.craftOpen = false;
  if (consumePress(input, 'KeyF')) {
    if (feedCampfire(state)) { sfx.fire(audio); say('Fed the campfire — +60 s of light'); }
    else if (nearBurningFire(state)) say('The fire is already burning strong');
  }
  const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7'].find((d) => input.pressed.has(d));
  if (digit) {
    const n = Number(digit.slice(5));
    if (state.craftOpen && n >= 1 && n <= RECIPES.length) {
      tryCraft(n - 1);
    } else if (!state.craftOpen) {
      const p = state.player;
      if (n === 1) { p.equipped = 'axe'; }
      if (n === 2 && (p.inventory.spear || 0) > 0) { p.equipped = 'spear'; }
      if (n === 3 && (p.inventory.torch || 0) > 0) { p.equipped = 'torch'; }
      if (n === 4 && useBandage(p)) { sfx.eat(audio); say('Bandage used — +30 health'); }
      if (n === 5 && eatItem(p, 'berry')) { sfx.eat(audio); say('Ate berries — +18 hunger'); }
      if (n === 6 && eatItem(p, 'roast-berry')) { sfx.eat(audio); say('Ate roast berries — +30 hunger'); }
      if (n === 7 && eatItem(p, 'cook-meat')) { sfx.eat(audio); say('Ate cooked meat — +45 hunger'); }
    }
    input.pressed.delete(digit);
  }
  if (input.clicked) {
    const row = craftRowAt(input.clickX, input.clickY);
    if (row >= 0) tryCraft(row);
  }
}

function restart() {
  const seed = (Date.now() % 100000) + 1;
  state = createState(seed);
  state.screen = 'play';
  say('Day 1 — gather wood and stone before dark');
}

function update(dt) {
  state.now += dt;
  handleKeys();
  if (state.screen !== 'play' || state.paused || state.frozen) return;

  // Day/night clock.
  const prevT = state.timeInDay;
  state.timeInDay += dt;
  if (prevT < DUSK_PHASE && state.timeInDay >= DUSK_PHASE && !state.nightSpawned) {
    state.nightSpawned = true;
    state.wolves.push(...spawnNightWolves(state));
    sfx.night(audio);
    say('Night falls — wolves hunt!');
  }
  if (state.timeInDay >= DAY_LENGTH) {
    state.timeInDay = 0;
    state.day++;
    state.nightSpawned = false;
    regrowAtDawn(state);
    sfx.dawn(audio);
    if (state.day >= WIN_DAY) {
      state.screen = 'won';
      computeScore();
      if (state.score > state.best) saveBest(state.score);
      return;
    }
    say(`Dawn of Day ${state.day} — you made it through the night`);
  }

  const p = state.player;
  movePlayer(p, state.world, input, dt);
  tickVitals(p, dt, state.now, nearBurningFire(state));

  // Campfire fuel burns down.
  for (const f of state.campfires) {
    f.fuel = Math.max(0, f.fuel - dt);
    f.flicker = Math.random() * 10;
  }

  if (input.gather) tryGather();
  if (input.attack) tryAttack();

  const isNight = state.timeInDay >= DUSK_PHASE;
  const hit = updateWolves(state.wolves, p, state.campfires, dt, state.now, isNight);
  if (hit) {
    sfx.hurt(audio);
    const dead = hurtPlayer(p, hit.damage, state.now);
    say('A wolf bites you!');
    if (dead) {
      state.screen = 'dead';
      computeScore();
      if (state.score > state.best) saveBest(state.score);
      return;
    }
  }
  // Wolves that fled at dawn and ran far away are gone.
  state.wolves = state.wolves.filter((w) => Math.hypot(w.x - p.x, w.y - p.y) < 1600);
  for (const w of state.wolves) {
    if (w.growlTimer <= 0) { w.growlTimer = 6 + Math.random() * 6; sfx.growl(audio); }
  }

  for (const f of state.floaters) f.life -= dt;
  state.floaters = state.floaters.filter((f) => f.life > 0);

  updateObjective();
  computeScore();
}

let last = performance.now();
let booted = false;
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  update(dt);
  render(renderer, state);
  if (!booted) {
    booted = true;
    document.title = 'EMBERFALL OK';
  }
  endFrame(input);
  requestAnimationFrame(frame);
}

// Staging for screenshots: ?seed= and ?shot=start|day|night|craft
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
if (Number.isFinite(seedParam) && seedParam > 0) {
  state = createState(seedParam);
}
const shot = params.get('shot');
if (shot) applyShot(state, shot);

requestAnimationFrame(frame);
