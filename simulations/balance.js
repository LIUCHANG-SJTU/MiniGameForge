const fs = require('node:fs');
const G = require('../src/core');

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

const strategies = {
  opening_only(state) { recruit(state); },
  occasional_merge(state) {
    recruit(state);
    for (let i = 0; i < 2; i++) {
      mergeBoard(state);
      if (state.coins >= G.COST + 25) G.summon(state);
      recruit(state);
    }
  },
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
};

function play(stage, seed, prepare) {
  const state = G.create(stage, seed);
  const rows = [];
  while (state.phase === 'ready') {
    prepare(state);
    if (state.coins < 0 || !G.start(state)) throw Error('Invalid state after preparing wave');
    for (let tick = 0; tick < 2000 && state.phase === 'battle'; tick++) {
      G.step(state, 0.05);
      if (state.coins < 0 || !Number.isFinite(state.coins)) throw Error('Invalid economy during battle');
    }
    if (state.phase === 'battle') throw Error('Battle did not terminate');
    rows.push({ wave: state.wave, hearts: state.hearts, coins: state.coins, seconds: state.elapsed });
    if (state.phase === 'reward') G.next(state);
  }
  if (state.stats.ads !== 0) throw Error('Strategies cannot use ads');
  return { won: state.phase === 'won', rows, merges: state.stats.merges };
}

const mean = values => Math.round(values.reduce((sum, value) => sum + value, 0) * 100 / values.length) / 100;

function simulate(count = 128) {
  const summaries = [];
  for (let stage = 0; stage < G.STAGES.length; stage++) {
    for (const [strategy, prepare] of Object.entries(strategies)) {
      const runs = Array.from({ length: count }, (_, index) => play(stage, 1001 + index, prepare));
      summaries.push({
        stage: G.STAGES[stage].name, strategy, runs: count, wins: runs.filter(run => run.won).length,
        meanFinalHearts: mean(runs.map(run => run.rows.at(-1).hearts)),
        meanMerges: mean(runs.map(run => run.merges)),
        waves: Array.from({ length: G.MAX_WAVE }, (_, i) => {
          const reached = runs.flatMap(run => run.rows[i] ? [run.rows[i]] : []);
          return { wave: i + 1, reached: reached.length, survived: reached.filter(row => row.hearts > 0).length,
            meanHearts: reached.length ? mean(reached.map(row => row.hearts)) : null,
            meanCoins: reached.length ? mean(reached.map(row => row.coins)) : null,
            meanSeconds: reached.length ? mean(reached.map(row => row.seconds)) : null };
        }),
      });
    }
  }
  return { seedFirst: 1001, seedLast: 1000 + count, ads: 'off', simulationRuns: count * summaries.length, summaries };
}

if (require.main === module) {
  const output = simulate();
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(output, null, 2) + '\n');
  for (const row of output.summaries) console.log(
    `${row.stage}  ${row.strategy.padEnd(18)} ${row.wins}/${row.runs} clears  mean hearts ${row.meanFinalHearts}  mean merges ${row.meanMerges}`,
  );
}
module.exports = { play, strategies, simulate };
