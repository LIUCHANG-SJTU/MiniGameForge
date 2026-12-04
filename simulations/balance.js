const fs = require('node:fs');
const G = require('../src/core');

// Deterministic PRNG for strategy-internal randomness (placement choice etc.).
// Derived from the run seed so every run stays reproducible. Never touches
// state.seed, which drives the game's own summon bag.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function recruit(state) {
  for (let i = 0; i < state.field.length; i++) {
    if (state.field[i]) continue;
    const spare = state.bench.findIndex(Boolean);
    if (spare >= 0) G.move(state, 'b' + spare, 'f' + i);
  }
}

function mergeBoard(state) {
  const ids = [
    ...state.field.map((_, i) => 'f' + i),
    ...state.bench.map((_, i) => 'b' + i),
  ];
  for (let to = 0; to < ids.length; to++) {
    const target = G.getUnit(state, ids[to]);
    if (!target) continue;
    for (let from = Math.max(to + 1, state.field.length); from < ids.length; from++) {
      const source = G.getUnit(state, ids[from]);
      if (!source || !G.canMerge(source, target)) continue;
      G.move(state, ids[from], ids[to]);
      return true;
    }
  }
  return false;
}

function arrange(state) {
  for (let column = 0; column < 3; column++) {
    const first = state.field[column];
    const second = state.field[column + 3];
    if (first && second && (first.type === 4 || second.type === 1) && first.type !== second.type) {
      G.move(state, 'f' + column, 'f' + (column + 3));
    }
  }
  const ragdoll = state.field.findIndex(unit => unit?.type === 4);
  const flank = ragdoll % 3 !== 1;
  if (ragdoll < 0 || !flank) return;
  const middle = ragdoll < 3 ? 1 : 4;
  const middleUnit = state.field[middle];
  if (middleUnit && middleUnit.type !== 4) G.move(state, 'f' + ragdoll, 'f' + middle);
}

function sellCheapestTier1(state) {
  const disposable = state.bench.reduce((best, unit, index) => {
    if (!unit || unit.tier !== 1) return best;
    return best < 0 || unit.type < state.bench[best].type ? index : best;
  }, -1);
  if (disposable < 0) return false;
  G.sell(state, 'b' + disposable);
  return true;
}

function summonOnce(state, reserve = 0) {
  if (state.coins < G.COST + reserve) return false;
  if (state.bench.includes(null)) return G.summon(state);
  return sellCheapestTier1(state) && G.summon(state);
}

const strategies = {
  // Baseline: deploy only, no merges, no summons.
  opening_only(state) { recruit(state); },
  // Economy test: summons as often as possible, never merges.
  summon_only(state) {
    recruit(state);
    summonOnce(state);
    recruit(state);
  },
  occasional_merge(state) {
    recruit(state);
    for (let i = 0; i < 2; i++) {
      mergeBoard(state);
      if (state.coins >= G.COST + 10) G.summon(state);
      recruit(state);
    }
  },
  // "Correct" play per the intended loop: merge everything, summon always.
  merge_and_recruit(state) {
    for (let i = 0; i < 45; i++) {
      const merged = mergeBoard(state);
      recruit(state);
      if (G.summon(state) || merged) continue;
      if (state.coins >= G.COST && !state.bench.includes(null)) {
        const disposable = state.bench.findIndex(unit => unit?.tier === 1);
        if (disposable >= 0) {
          G.sell(state, 'b' + disposable);
          continue;
        }
      }
      break;
    }
    arrange(state);
  },
  // Same as merge_and_recruit but re-optimizes adjacency every wave.
  synergy(state) {
    for (let i = 0; i < 45; i++) {
      const merged = mergeBoard(state);
      recruit(state);
      if (G.summon(state) || merged) continue;
      break;
    }
    arrange(state);
  },
  // Commits to the type it holds most copies of; ignores other types.
  single_type(state) {
    const counts = {};
    for (const unit of [...state.field, ...state.bench]) if (unit) counts[unit.type] = (counts[unit.type] || 0) + 1;
    const focus = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
    if (focus == null) { recruit(state); return; }
    for (let i = 0; i < 30; i++) {
      const ids = [...state.field.map((_, k) => 'f' + k), ...state.bench.map((_, k) => 'b' + k)];
      let merged = false;
      for (let to = 0; to < ids.length && !merged; to++) {
        const target = G.getUnit(state, ids[to]);
        if (!target || target.type !== +focus) continue;
        for (let from = to + 1; from < ids.length; from++) {
          const source = G.getUnit(state, ids[from]);
          if (source && G.canMerge(source, target)) { G.move(state, ids[from], ids[to]); merged = true; break; }
        }
      }
      recruit(state);
      if (!summonOnce(state) && !merged) break;
    }
    arrange(state);
  },
  // Models an undecided player: random merges, random placement, lukewarm summoning.
  random_placement(state, rng) {
    for (let i = 0; i < 6; i++) {
      const free = state.field.map((_, k) => 'f' + k).filter(id => !G.getUnit(state, id));
      if (free.length && rng() < 0.7) G.move(state, 'b' + state.bench.findIndex(Boolean), free[Math.floor(rng() * free.length)]);
      const ids = [...state.field.map((_, k) => 'f' + k), ...state.bench.map((_, k) => 'b' + k)];
      const pairs = [];
      for (let to = 0; to < ids.length; to++) for (let from = to + 1; from < ids.length; from++) {
        const a = G.getUnit(state, ids[to]), b = G.getUnit(state, ids[from]);
        if (a && b && G.canMerge(b, a)) pairs.push([ids[from], ids[to]]);
      }
      if (pairs.length && rng() < 0.6) G.move(state, ...pairs[Math.floor(rng() * pairs.length)]);
      if (rng() < 0.6) G.summon(state);
    }
    recruit(state);
  },
};

// Estimated sustained single-target DPS per lane at battle start, and the
// per-type composition of the field. An approximation for reports only:
// actual damage attribution lives in the simulation loop, not here.
function boardPower(state) {
  const lanes = [0, 0, 0];
  const byType = {};
  for (let i = 0; i < state.field.length; i++) {
    const unit = state.field[i];
    if (!unit) continue;
    const type = G.TYPES[unit.type];
    const dps = type.damage * G.RULES.tierDamage ** (unit.tier - 1) * (1 + G.adjacentBuff(state, i)) / type.rate;
    lanes[i % 3] += dps;
    byType[unit.type] = (byType[unit.type] || 0) + dps;
  }
  return { lanes: lanes.map(value => Math.round(value * 10) / 10), byType };
}

function play(stage, seed, prepare) {
  const state = G.create(stage, seed);
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const rows = [];
  while (state.phase === 'ready') {
    prepare(state, rng);
    if (state.coins < 0 || !G.start(state)) throw Error('Invalid state after preparing wave');
    const before = { coins: state.coins, kills: state.stats.kills, hearts: state.hearts,
      summons: state.stats.summons, merges: state.stats.merges };
    const power = boardPower(state);
    for (let tick = 0; tick < 2000 && state.phase === 'battle'; tick++) {
      G.step(state, 0.05);
      if (state.coins < 0 || !Number.isFinite(state.coins)) throw Error('Invalid economy during battle');
    }
    if (state.phase === 'battle') throw Error('Battle did not terminate');
    rows.push({
      wave: state.wave, hearts: state.hearts, coins: state.coins, seconds: state.elapsed,
      heartsLost: before.hearts - state.hearts,
      battleIncome: state.coins - before.coins,
      kills: state.stats.kills - before.kills,
      summons: state.stats.summons - before.summons,
      merges: state.stats.merges - before.merges,
      laneDps: power.lanes, typeDps: power.byType,
    });
    if (state.phase === 'reward') G.next(state);
  }
  if (state.stats.ads !== 0) throw Error('Strategies cannot use ads');
  return { won: state.phase === 'won', rows, merges: state.stats.merges, summons: state.stats.summons,
    sells: state.stats.merges >= 0 ? undefined : undefined, finalHearts: state.hearts };
}

const mean = values => Math.round(values.reduce((sum, value) => sum + value, 0) * 100 / values.length) / 100;

// Wilson score interval at 95% for a binomial win rate.
function wilson(wins, n) {
  const z = 1.96, p = wins / n, denominator = 1 + z * z / n;
  const center = p + z * z / (2 * n);
  const spread = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (center - spread) / denominator), Math.min(1, (center + spread) / denominator)];
}

function summarize(stage, strategy, prepare, seeds) {
  const runs = seeds.map(seed => play(stage, seed, prepare));
  const wins = runs.filter(run => run.won).length;
  const [ciLow, ciHigh] = wilson(wins, runs.length);
  const typeDpsTotals = {};
  let typeSlots = 0;
  const waves = Array.from({ length: G.MAX_WAVE }, (_, i) => {
    const reached = runs.flatMap(run => run.rows[i] ? [run.rows[i]] : []);
    for (const row of reached) for (const [type, dps] of Object.entries(row.typeDps)) {
      typeDpsTotals[type] = (typeDpsTotals[type] || 0) + dps;
      typeSlots += 1;
    }
    return {
      wave: i + 1, reached: reached.length, survived: reached.filter(row => row.hearts > 0).length,
      meanHearts: reached.length ? mean(reached.map(row => row.hearts)) : null,
      meanHeartsLost: reached.length ? mean(reached.map(row => row.heartsLost)) : null,
      meanCoins: reached.length ? mean(reached.map(row => row.coins)) : null,
      meanBattleIncome: reached.length ? mean(reached.map(row => row.battleIncome)) : null,
      meanKills: reached.length ? mean(reached.map(row => row.kills)) : null,
      meanLaneDps: reached.length ? [0, 1, 2].map(lane => mean(reached.map(row => row.laneDps[lane]))) : null,
    };
  });
  const typeUsage = {};
  for (const [type, dps] of Object.entries(typeDpsTotals)) typeUsage[G.TYPES[type].name] = Math.round(dps / typeSlots * 10) / 10;
  return {
    stage: G.STAGES[stage].name, strategy, runs: runs.length, wins,
    winRate: Math.round(wins / runs.length * 1000) / 10,
    winRateCi95: [Math.round(ciLow * 1000) / 10, Math.round(ciHigh * 1000) / 10],
    meanFinalHearts: mean(runs.map(run => run.finalHearts)),
    meanMerges: mean(runs.map(run => run.merges)), meanSummons: mean(runs.map(run => run.summons)),
    meanTypeDps: typeUsage, waves,
  };
}

function runSet(count, firstSeed, label) {
  const seeds = Array.from({ length: count }, (_, i) => firstSeed + i);
  const summaries = [];
  for (let stage = 0; stage < G.STAGES.length; stage++)
    for (const [strategy, prepare] of Object.entries(strategies))
      summaries.push(summarize(stage, strategy, prepare, seeds));
  return { label, seeds: [firstSeed, firstSeed + count - 1], runs: count, summaries };
}

// Flags for the analysis report. Deliberately descriptive, not prescriptive:
// automation cannot measure real-player difficulty.
function analyze(dev, validation) {
  const notes = [];
  const perfect = validation.summaries.filter(row => row.wins === row.runs);
  const easy = perfect.filter(row => row.meanFinalHearts >= 9.5);
  if (easy.length) notes.push(`${easy.length} 个「策略×地图」组合满通关且平均生命 ≥9.5/10：对自动化策略而言偏简单。`);
  // Per-stage comparison: does merging actually decide the outcome where it matters?
  for (let stage = 0; stage < G.STAGES.length; stage++) {
    const rows = validation.summaries.filter(row => row.stage === G.STAGES[stage].name);
    const merge = rows.find(row => row.strategy === 'merge_and_recruit');
    const noMerge = rows.filter(row => ['opening_only', 'summon_only'].includes(row.strategy));
    const gap = merge.winRate - Math.max(...noMerge.map(row => row.winRate));
    const weak = noMerge[0];
    notes.push(`${G.STAGES[stage].name}：合成阵容 ${merge.winRate}%（生命 ${merge.meanFinalHearts}）vs 不合成 ${weak.winRate}%（生命 ${weak.meanFinalHearts}）`);
  }
  const reference = validation.summaries.find(row => row.stage === G.STAGES[0].name && row.strategy === 'merge_and_recruit');
  const dominantType = Object.entries(reference.meanTypeDps).sort((a, b) => b[1] - a[1])[0];
  const total = Object.values(reference.meanTypeDps).reduce((sum, value) => sum + value, 0);
  if (dominantType && dominantType[1] / total > 0.4)
    notes.push(`阵容输出集中于${dominantType[0]}（估算占比 ${Math.round(dominantType[1] / total * 100)}%）：存在单角色占优风险。`);
  const random = validation.summaries.filter(row => row.strategy === 'random_placement');
  if (random.every(row => row.winRate >= 95))
    notes.push('随机布阵策略三图通关率均 ≥95%：几乎任何会合成的玩家都能通关，难度上限不足。');
  notes.push('局限：自动化策略与真实玩家操作存在差距；通关率不等于难度感受，需真人试玩验证（playtest-research）。');
  return { perfectCount: perfect.length, easyCount: easy.length, dominantType: dominantType?.[0], notes };
}

function simulate(count = 128) {
  const dev = runSet(count, 1001, 'dev');
  const validation = runSet(count, 9001, 'validation');
  return {
    generated: new Date().toISOString(), ads: 'off',
    seedFirst: dev.seeds[0], seedLast: dev.seeds[1], simulationRuns: count * dev.summaries.length,
    summaries: dev.summaries,
    validation, analysis: analyze(dev, validation),
  };
}

if (require.main === module) {
  const output = simulate();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(output, null, 2) + '\n');
  for (const set of [output.summaries.map(row => ({ ...row, set: 'dev' })), output.validation.summaries.map(row => ({ ...row, set: 'validation' }))])
    for (const row of set) console.log(
      `${row.set}  ${row.stage}  ${row.strategy.padEnd(17)} ${String(row.wins).padStart(3)}/${row.runs}` +
      ` (${row.winRateCi95[0]}-${row.winRateCi95[1]}%)  hearts ${row.meanFinalHearts}  merges ${row.meanMerges}`);
  console.log('\nAnalysis notes:');
  for (const note of output.analysis.notes) console.log('  - ' + note);
}
module.exports = { play, strategies, simulate, wilson };
