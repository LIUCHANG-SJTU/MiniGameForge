const test = require('node:test');
const assert = require('node:assert/strict');
const { createRewards } = require('../.build/platform/rewards.cjs');
const { Session } = require('../.build/client/session.cjs');
const { viewport, WIDTH, HEIGHT } = require('../.build/client/view.cjs');
const core = require('../src/core');

function fixture(show = async () => {}) {
  let adClosed;
  let adError;
  const api = {
    show,
    onClose(listener) { adClosed = listener; },
    offClose() {},
    onError(listener) { adError = listener; },
    offError() {},
  };
  return { api, close: payload => adClosed(payload), fail: () => adError() };
}

function storage() {
  const data = new Map();
  return {
    get: key => data.get(key),
    set: (key, value) => data.set(key, value),
  };
}

test('legacy v1 state survives without changing the board, economy or battle', () => {
  const store = storage();
  const state = core.create(1, 5000);
  core.move(state, 'b0', 'b1');
  core.start(state);
  core.step(state, 0.05);
  store.set('catguard-v1', JSON.stringify({ state, muted: true, unlocked: 1 }));
  const session = new Session(store, createRewards('disabled'));
  assert.equal(session.state.wave, 1);
  assert.equal(session.state.stage, 1);
  assert.equal(session.state.elapsed, 0.05);
  assert.equal(session.state.bench[1].tier, 2);
  assert.equal(session.panel, 'pause');
  assert.equal(session.muted, true);
  assert.equal(core.restore({ ...state, enemies: [null] }), null);
  assert.equal(core.restore({ ...state, bench: [null] }), null);
  assert.equal(core.restore({ ...state, bag: [1, 1] }), null);
});

test('real ad uses completion flag, ignores concurrent requests and duplicate closes', async () => {
  const mock = fixture();
  const rewards = createRewards('real', () => mock.api);
  const store = storage();
  const session = new Session(store, rewards);
  const task = session.reward('prep');
  assert.equal(await rewards.show(() => {}), 'busy');
  await session.reward('prep');
  mock.close({ isEnded: true });
  mock.close({ isEnded: true });
  await task;
  assert.equal(session.state.coins, 105);
  assert.equal(session.state.stats.ads, 1);
  const restored = new Session(store, rewards);
  await restored.reward('prep');
  assert.equal(restored.state.coins, 105);
});

test('early close, missing completion, SDK error and unconfigured ads earn nothing', async () => {
  const mock = fixture();
  const session = new Session(storage(), createRewards('real', () => mock.api));
  let task = session.reward('prep');
  mock.close({ isEnded: false });
  await task;
  task = session.reward('prep');
  mock.close(undefined);
  await task;
  task = session.reward('prep');
  mock.fail();
  mock.close({ isEnded: true });
  await task;
  const unavailable = new Session(storage(), createRewards('real'));
  await unavailable.reward('prep');
  assert.equal(unavailable.state.stats.ads, 0);
  assert.equal(session.state.coins, 85);
  assert.equal(session.state.stats.ads, 0);
});

test('rejection while showing releases the pending state', async () => {
  const mock = fixture(async () => { throw Error('no fill'); });
  const session = new Session(storage(), createRewards('real', () => mock.api));
  await session.reward('prep');
  assert.equal(session.pending, false);
  assert.equal(session.panel, null);
  assert.equal(session.state.coins, 85);
});

test('background cancels mock ad; real ad can finish once across the lifecycle', async () => {
  const demo = new Session(storage(), createRewards('mock'));
  const task = demo.reward('prep');
  demo.setVisible(false);
  await task;
  assert.equal(demo.state.stats.ads, 0);
  const mock = fixture();
  const real = new Session(storage(), createRewards('real', () => mock.api));
  const realTask = real.reward('prep');
  real.setVisible(false);
  mock.close({ isEnded: true });
  await realTask;
  real.setVisible(true);
  assert.equal(real.state.stats.ads, 1);
});

test('win unlocks the next map; restart and progression work without ads', () => {
  const store = storage();
  const session = new Session(store, createRewards('disabled'));
  session.state.wave = 10;
  session.action();
  session.state.queue = [];
  session.state.enemies = [];
  session.tick(0.06);
  assert.equal(session.state.phase, 'won');
  assert.equal(session.unlocked, 1);
  session.chooseMap(1);
  assert.equal(session.state.stage, 1);
  session.state.phase = 'lost';
  session.action();
  session.chooseMap(1);
  assert.equal(session.state.hearts, 10);
  assert.equal(session.state.stats.ads, 0);
  assert.equal(new Session(store, createRewards('disabled')).state.stage, 1);
});

test('viewport stays within usable safe area on small, narrow and landscape screens', () => {
  for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
    const area = { left: 12, top: 20, right: width - 12, bottom: height - 18 };
    const rect = viewport({ windowWidth: width, windowHeight: height, pixelRatio: 4, safeArea: area });
    assert.ok(rect.x >= area.left && rect.y >= area.top);
    assert.ok(rect.x + WIDTH * rect.scale <= area.right + 0.001);
    assert.ok(rect.y + HEIGHT * rect.scale <= area.bottom + 0.001);
  }
});

test('authored opening supports touch tutorial and free battle', () => {
  const session = new Session(storage(), createRewards('disabled'));
  session.select('b0');
  session.select('b1');
  assert.equal(session.guide, 1);
  session.move('b1', 'f3');
  assert.equal(session.guide, 2);
  session.action();
  assert.equal(session.guide, 3);
  assert.equal(session.state.phase, 'battle');
});

test('advertising scenario and settlement preserve their accounting denominators', () => {
  const { scenario, summarize } = require('../production/iaa');
  const modeled = scenario(200, 2, 30, 200);
  assert.equal(modeled.estimatedRevenueYuan, 360);
  assert.equal(modeled.dauFor200Revenue, 112);
  assert.equal(modeled.dauFor1000Revenue, 556);
  const day = { date: '2026-12-04', userDays: 200, impressions: 400, revenueYuan: 12, spendYuan: 10 };
  const measured = summarize([day, { ...day, date: '2026-12-05', userDays: 100, impressions: 200, revenueYuan: 6 }]);
  assert.equal(measured.averageDAU, 150);
  assert.equal(measured.settledECPM, 30);
  assert.equal(measured.revenueLessAcquisitionSpendYuan, -2);
  assert.throws(() => summarize([day, day]), /unique/);
});
