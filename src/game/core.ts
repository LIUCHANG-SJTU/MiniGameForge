export { TYPES, STAGES, RULES, waveReward } from './config';
import { RULES, STAGES, TYPES, waveReward } from './config';

export const COST = RULES.summonCost;
export const MAX_WAVE = RULES.maxWave;
const SAVE_VERSION = 1;
const PHASES = ['ready', 'battle', 'reward', 'won', 'lost'] as const;

export type Phase = typeof PHASES[number];
export type RewardKind = 'bonus' | 'prep' | 'revive';
export type Unit = { type: number; tier: number; cd: number };
type Spawn = { at: number; lane: number; hp: number; maxHp: number; speed: number; boss: boolean; tough: boolean };
export type Enemy = Spawn & { id: number; y: number; slow: number };
export type Effect = { kind: 'shot'; lane: number; y: number; from: number; type: number; tier: number } |
  { kind: 'hit'; lane: number; y: number; amount: number; boss: boolean; id: number } |
  { kind: 'pop'; lane: number; y: number; boss: boolean; tough: boolean } |
  { kind: 'leak'; lane: number; y: number };

/** Read-only wave composition used by both UIs to preview the next wave. */
export function waveComposition(wave: number) {
  const waveRules = RULES.wave;
  const count = waveRules.baseCount + wave * waveRules.countIncrement;
  return { count, tough: Math.floor(count / waveRules.toughEvery), boss: wave % waveRules.bossEvery === 0 };
}

export interface State {
  version: number;
  stage: number;
  seed: number;
  coins: number;
  hearts: number;
  wave: number;
  phase: Phase;
  field: (Unit | null)[];
  bench: (Unit | null)[];
  enemies: Enemy[];
  queue: Spawn[];
  elapsed: number;
  nextId: number;
  score: number;
  adBonusWave: number;
  reviveUsed: boolean;
  adPrepWave: number;
  bag: number[];
  stats: { kills: number; merges: number; summons: number; ads: number };
  fx: Effect[];
}

function random(state: State): number {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

const unit = (type: number, tier = 1): Unit => ({ type, tier, cd: 0 });

export function create(stage = 0, seed = 123456): State {
  return {
    version: SAVE_VERSION, stage: Math.max(0, Math.min(STAGES.length - 1, stage | 0)), seed: seed >>> 0,
    coins: RULES.coins, hearts: RULES.hearts, wave: 1, phase: 'ready',
    field: [unit(0), unit(1), unit(0), null, null, null],
    bench: [unit(0), unit(0), unit(3), null, null, null, null, null],
    enemies: [], queue: [], elapsed: 0, nextId: 1, score: 0,
    adBonusWave: 0, reviveUsed: false, adPrepWave: 0, bag: [],
    stats: { kills: 0, merges: 0, summons: 0, ads: 0 }, fx: [],
  };
}

function slot(state: State, id: string) {
  if (!/^[fb][0-9]$/.test(id)) return null;
  const cells = id[0] === 'f' ? state.field : state.bench;
  const index = Number(id[1]);
  return index < cells.length ? { cells, index } : null;
}

export function getUnit(state: State, id: string) {
  const position = slot(state, id);
  return position ? position.cells[position.index] : null;
}

export function canMerge(first: Unit, second: Unit | null) {
  return second && first.type === second.type && first.tier === second.tier && first.tier < RULES.maxTier;
}

export function move(state: State, from: string, to: string) {
  if (state.phase !== 'ready' || from === to) return { ok: false, why: '准备阶段才能调整阵容' } as const;
  const source = slot(state, from);
  const target = slot(state, to);
  const first = source?.cells[source.index];
  if (!source || !target || !first) return { ok: false, why: '请选择一只猫咪' } as const;
  const second = target.cells[target.index];
  if (canMerge(first, second)) {
    source.cells[source.index] = null;
    target.cells[target.index] = unit(first.type, first.tier + 1);
    state.stats.merges++;
    return { ok: true, merge: true } as const;
  }
  source.cells[source.index] = second;
  target.cells[target.index] = first;
  return { ok: true, merge: false } as const;
}

export function summon(state: State) {
  const index = state.bench.indexOf(null);
  if (state.phase !== 'ready' || state.coins < COST || index < 0) return false;
  if (!state.bag.length) {
    state.bag = TYPES.map((_, index) => index);
    for (let i = state.bag.length - 1; i > 0; i--) {
      const j = Math.floor(random(state) * (i + 1));
      [state.bag[i], state.bag[j]] = [state.bag[j], state.bag[i]];
    }
  }
  state.bench[index] = unit(state.bag.pop()!);
  state.coins -= COST;
  state.stats.summons++;
  return true;
}

export function sell(state: State, id: string) {
  const position = slot(state, id);
  const cat = position?.cells[position.index];
  if (state.phase !== 'ready' || !position || !cat) return false;
  state.coins += RULES.sellBase * 2 ** (cat.tier - 1);
  position.cells[position.index] = null;
  return true;
}

export function start(state: State) {
  if (state.phase !== 'ready' || !state.field.some(Boolean)) return false;
  state.phase = 'battle';
  state.elapsed = 0;
  state.enemies = [];
  state.queue = [];
  for (const cat of state.field) if (cat) cat.cd = 0;
  const wave = RULES.wave;
  const stage = STAGES[state.stage];
  const composition = waveComposition(state.wave);
  const count = composition.count;
  for (let i = 0; i < count; i++) {
    const boss = composition.boss && i === count - 1;
    const tough = (i + 1) % wave.toughEvery === 0;
    const hp = (wave.baseHp + state.wave * wave.hpIncrement) * (boss ? wave.bossHp : tough ? wave.toughHp : 1) * stage.hp;
    state.queue.push({
      at: i * (state.wave >= wave.lateFrom ? wave.lateInterval : wave.interval),
      lane: (i + state.wave - 1) % RULES.lanes, hp, maxHp: hp, boss, tough,
      speed: (wave.baseSpeed + state.wave * wave.speedIncrement) * (tough ? wave.toughSpeed : 1) * stage.speed,
    });
  }
  return true;
}

function effect(state: State, fx: Effect) {
  state.fx.push(fx);
  if (state.fx.length > 120) state.fx.shift();
}

function damage(state: State, enemy: Enemy, amount: number, showNumber = true) {
  if (enemy.hp <= 0) return;
  enemy.hp -= amount;
  // fx entries are presentation-only: they never change simulation results and
  // are stripped before saving. Kept deterministic so replays stay identical.
  if (enemy.hp > 0) {
    if (showNumber) effect(state, { kind: 'hit', lane: enemy.lane, y: enemy.y, amount, boss: enemy.boss, id: enemy.id });
    return;
  }
  state.coins += enemy.boss ? RULES.reward.boss : RULES.reward.kill;
  state.stats.kills++;
  state.score += enemy.boss ? 100 : 10;
  effect(state, { kind: 'pop', lane: enemy.lane, y: enemy.y, boss: enemy.boss, tough: enemy.tough });
}

export function adjacentBuff(state: State, index: number) {
  const lane = index % RULES.lanes;
  const row = Math.floor(index / RULES.lanes);
  return state.field.reduce((buff, ally, position) => {
    const distance = Math.abs(position % RULES.lanes - lane) + Math.abs(Math.floor(position / RULES.lanes) - row);
    return buff + (ally?.type === 4 && distance === 1 ? RULES.adjacentBuff : 0);
  }, 0);
}

export function step(state: State, seconds: number) {
  if (state.phase !== 'battle' || !Number.isFinite(seconds) || seconds <= 0) return;
  const dt = Math.min(0.15, seconds);
  state.elapsed += dt;
  while (state.queue[0]?.at <= state.elapsed) {
    const spawn = state.queue.shift()!;
    state.enemies.push({ ...spawn, id: state.nextId++, y: 0, slow: 0 });
  }
  for (const enemy of state.enemies) {
    enemy.slow = Math.max(0, enemy.slow - dt);
    enemy.y += enemy.speed * dt * (enemy.slow > 0 ? RULES.slowSpeed : 1);
    if (enemy.y < 1) continue;
    enemy.hp = 0;
    state.hearts = Math.max(0, state.hearts - (enemy.boss ? 3 : 1));
    effect(state, { kind: 'leak', lane: enemy.lane, y: 1 });
  }
  for (let index = 0; index < state.field.length; index++) {
    const cat = state.field[index];
    if (!cat) continue;
    cat.cd = Math.max(0, cat.cd - dt);
    if (cat.cd > 0) continue;
    const lane = index % RULES.lanes;
    const row = Math.floor(index / RULES.lanes);
    const targets = state.enemies.filter(enemy => enemy.hp > 0 && enemy.lane === lane && enemy.y >= RULES.attackThreshold[row]);
    targets.sort((first, second) => second.y - first.y);
    const target = targets[0];
    if (!target) continue;
    const type = TYPES[cat.type];
    const amount = type.damage * RULES.tierDamage ** (cat.tier - 1) * (1 + adjacentBuff(state, index));
    cat.cd = type.rate;
    damage(state, target, amount);
    if (cat.type === 1) target.slow = RULES.slowDuration;
    if (cat.type === 2 && targets[1]) damage(state, targets[1], amount * RULES.pierceDamage, false);
    if (cat.type === 3) for (const enemy of state.enemies) {
      if (enemy !== target && Math.abs(enemy.lane - lane) <= 1 && Math.abs(enemy.y - target.y) < RULES.splashRange) {
        damage(state, enemy, amount * RULES.splashDamage, false);
      }
    }
    effect(state, { kind: 'shot', lane, y: target.y, from: index, type: cat.type, tier: cat.tier });
  }
  state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  if (state.hearts <= 0) {
    state.phase = 'lost';
  } else if (!state.queue.length && !state.enemies.length) {
    state.coins += waveReward(state.wave);
    state.phase = state.wave === MAX_WAVE ? 'won' : 'reward';
  }
}

export function next(state: State) {
  if (state.phase !== 'reward') return false;
  state.wave++;
  state.phase = 'ready';
  return true;
}

export function adAllowed(state: State, kind: RewardKind) {
  if (kind === 'bonus') return (state.phase === 'reward' || state.phase === 'won') && state.adBonusWave !== state.wave;
  if (kind === 'prep') return state.phase === 'ready' && state.adPrepWave !== state.wave;
  return kind === 'revive' && state.phase === 'lost' && !state.reviveUsed;
}

export function grantAd(state: State, kind: RewardKind) {
  if (!adAllowed(state, kind)) return false;
  if (kind === 'bonus') {
    state.adBonusWave = state.wave;
    state.coins += waveReward(state.wave);
  } else if (kind === 'prep') {
    state.adPrepWave = state.wave;
    state.coins += RULES.reward.prep;
  } else {
    state.reviveUsed = true;
    state.hearts = RULES.reward.reviveHearts;
    state.enemies = [];
    state.queue = [];
    state.phase = 'ready';
  }
  state.stats.ads++;
  return true;
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function numberIn(value: unknown, min: number, max = Infinity): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function integerIn(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return numberIn(value, min, max) && Number.isInteger(value);
}

function validSlots(value: unknown, size: number) {
  return Array.isArray(value) && value.length === size && value.every(item => {
    if (item === null) return true;
    const cat = object(item);
    return cat && integerIn(cat.type, 0, TYPES.length - 1) && integerIn(cat.tier, 1, RULES.maxTier) && numberIn(cat.cd, 0, 2);
  });
}

function validSpawn(value: unknown, enemy: boolean) {
  const item = object(value);
  return item && numberIn(item.at, 0, 120) && integerIn(item.lane, 0, RULES.lanes - 1) &&
    numberIn(item.maxHp, 1) && numberIn(item.hp, Number.EPSILON, item.maxHp) &&
    numberIn(item.speed, 0.001, 2) && typeof item.boss === 'boolean' && typeof item.tough === 'boolean' &&
    (!enemy || (integerIn(item.id, 1) && numberIn(item.y, 0, 1) && numberIn(item.slow, 0, RULES.slowDuration)));
}

export function restore(value: unknown): State | null {
  const state = object(value);
  if (!state || state.version !== SAVE_VERSION || !integerIn(state.stage, 0, STAGES.length - 1) ||
      !integerIn(state.seed, 0, 0xffffffff) || !integerIn(state.wave, 1, MAX_WAVE) ||
      !PHASES.some(phase => phase === state.phase) || !integerIn(state.coins, 0) ||
      !integerIn(state.hearts, 0, RULES.hearts) || !validSlots(state.field, RULES.fieldSize) ||
      !validSlots(state.bench, RULES.benchSize) || !numberIn(state.elapsed, 0, 120) ||
      !integerIn(state.nextId, 1) || !integerIn(state.score, 0) ||
      !integerIn(state.adBonusWave, 0, state.wave) || !integerIn(state.adPrepWave, 0, state.wave) ||
      typeof state.reviveUsed !== 'boolean') return null;
  const stats = object(state.stats);
  const { enemies, queue, bag } = state;
  if (!stats || !['kills', 'merges', 'summons', 'ads'].every(key => integerIn(stats[key], 0)) ||
      !Array.isArray(enemies) || enemies.length > 26 || !enemies.every(item => validSpawn(item, true)) ||
      !Array.isArray(queue) || queue.length > 26 || !queue.every(item => validSpawn(item, false)) ||
      !Array.isArray(bag) || bag.length > TYPES.length || new Set(bag).size !== bag.length ||
      !bag.every(type => integerIn(type, 0, TYPES.length - 1))) return null;
  return { ...(state as unknown as State), fx: [] };
}
