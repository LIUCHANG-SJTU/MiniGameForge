import * as game from '../game/core';
import type { Effect, Phase, RewardKind } from '../game/core';
import { RULES } from '../game/config';
import type { Store } from '../platform/douyin';
import type { Rewards } from '../platform/rewards';

type Panel = 'maps' | 'guide' | 'pause' | 'ad' | 'result' | null;
export type AnalyticsEvent = { event: string; time: number; stage: number; wave: number; detail?: string };
type VisualEffect = Effect & { life: number; max: number };
const EFFECT_LIFE: Record<Effect['kind'], number> = { shot: 0.18, hit: 0.6, pop: 0.55, leak: 0.45 };
export type Sound = 'tap' | 'merge' | 'win' | 'lose';

const KEY = 'catguard-v1';
const EVENTS = 'catguard-events-v2';

function read(store: Store, key: string): unknown {
  try {
    const value = store.get(key);
    return typeof value === 'string' ? JSON.parse(value) : value;
  } catch {
    return null;
  }
}

export class Session {
  state: game.State;
  unlocked: number;
  guide: number;
  muted: boolean;
  selected: string | null = null;
  panel: Panel = null;
  speed = 1;
  pending = false;
  visible = true;
  effects: VisualEffect[] = [];
  message = '';
  private messageTime = 0;
  private accumulator = 0;
  private sinceSave = 0;
  private events: AnalyticsEvent[];
  private resumePanel: Panel = null;
  private epoch = 0;
  private mapConfirmation: number | null = null;

  constructor(private store: Store, readonly rewards: Rewards, private sound: (cue: Sound) => void = () => {},
    private report?: (event: AnalyticsEvent) => void) {
    const saved = read(store, KEY) as Record<string, unknown> | null;
    this.state = game.restore(saved?.state) ?? game.create(0, Date.now());
    this.unlocked = Math.max(this.state.stage, Math.min(game.STAGES.length - 1, Number(saved?.unlocked) || 0));
    this.unlocked = Math.floor(this.unlocked);
    this.guide = typeof saved?.guide === 'number' && saved.guide >= 0 && saved.guide <= 3
      ? Math.floor(saved.guide) : this.state.stats.merges ? 3 : 0;
    this.muted = saved?.muted === true;
    if (this.state.phase === 'battle') this.panel = 'pause';
    if (this.isResult()) this.panel = 'result';
    const events = read(store, EVENTS);
    this.events = Array.isArray(events) ? events.slice(-500) : [];
    this.track('session_start');
    this.save();
  }

  get pendingMap() { return this.mapConfirmation; }

  private isResult(phase: Phase = this.state.phase) {
    return phase === 'reward' || phase === 'won' || phase === 'lost';
  }

  private play(cue: Sound) { if (!this.muted) this.sound(cue); }

  private track(event: string, detail?: string) {
    const record = { event, time: Date.now(), stage: this.state.stage + 1, wave: this.state.wave, detail };
    this.events.push(record);
    if (this.events.length > 500) this.events.shift();
    try { this.store.set(EVENTS, JSON.stringify(this.events)); } catch { /* Game continues without storage. */ }
    try { this.report?.(record); } catch { /* Analytics errors never interrupt play. */ }
  }

  save() {
    try {
      this.store.set(KEY, JSON.stringify({
        state: { ...this.state, fx: [] }, unlocked: this.unlocked, guide: this.guide, muted: this.muted,
      }));
    } catch {
      this.notify('本机存档暂不可用');
    }
  }

  private notify(text: string) {
    this.message = text;
    this.messageTime = 2;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.accumulator = 0;
    if (!visible) {
      if (this.rewards.mode === 'mock') this.rewards.cancel();
      if (this.state.phase === 'battle') this.panel = 'pause';
      this.save();
    }
  }

  tick(seconds: number) {
    if (!this.visible) return;
    const dt = Math.max(0, Math.min(0.1, seconds));
    this.messageTime -= dt;
    if (this.messageTime <= 0) this.message = '';
    this.effects = this.effects.filter(effect => (effect.life -= dt) > 0);
    if (this.panel || this.state.phase !== 'battle') return;
    this.accumulator += dt * this.speed;
    while (this.accumulator >= RULES.step && this.state.phase === 'battle') {
      game.step(this.state, RULES.step);
      this.accumulator -= RULES.step;
    }
    if (this.state.fx.length) {
      this.effects = this.effects.concat(this.state.fx.map(effect => ({
        ...effect, life: EFFECT_LIFE[effect.kind], max: EFFECT_LIFE[effect.kind],
      }))).slice(-80);
      this.state.fx = [];
    }
    const outcome = this.state.phase as Phase;
    if (this.isResult(outcome)) {
      this.accumulator = 0;
      this.panel = 'result';
      if (outcome === 'won') this.unlocked = Math.min(game.STAGES.length - 1, Math.max(this.unlocked, this.state.stage + 1));
      this.track('wave_end', this.state.phase);
      this.play(outcome === 'lost' ? 'lose' : 'win');
      this.save();
    } else if ((this.sinceSave += dt) >= 1) {
      this.sinceSave = 0;
      this.save();
    }
  }

  select(id: string) {
    if (this.panel || this.state.phase !== 'ready') return;
    if (this.selected === id) { this.selected = null; return; }
    if (this.selected) this.move(this.selected, id);
    else if (game.getUnit(this.state, id)) this.selected = id;
  }

  move(from: string, to: string) {
    if (this.panel || !this.visible) return;
    const result = game.move(this.state, from, to);
    this.selected = null;
    if (!result.ok) return;
    if (result.merge) {
      if (this.guide === 0) this.guide = 1;
      this.notify('合成成功！');
    }
    if (this.guide === 1 && to[0] === 'f' && (game.getUnit(this.state, to)?.tier ?? 0) >= 2) this.guide = 2;
    this.play(result.merge ? 'merge' : 'tap');
    this.track(result.merge ? 'merge' : 'deploy');
    this.save();
  }

  summon() {
    if (this.panel || !game.summon(this.state)) return;
    this.play('tap');
    this.track('summon');
    this.save();
  }

  sell() {
    if (this.panel || !this.selected || !game.sell(this.state, this.selected)) return;
    this.selected = null;
    this.track('sell');
    this.save();
    this.notify('已遣返并返还部分金币');
  }

  action() {
    if (this.pending) return;
    if (this.isResult()) { this.panel = 'result'; return; }
    if (this.state.phase === 'battle') {
      this.panel = this.panel === 'pause' ? null : 'pause';
      return;
    }
    if (this.panel || !game.start(this.state)) return;
    this.selected = null;
    this.guide = 3;
    this.track('wave_start');
    this.save();
  }

  next() {
    if (this.pending || !game.next(this.state)) return;
    this.panel = null;
    this.save();
  }

  maps() {
    if (this.pending) return;
    this.resumePanel = this.state.phase === 'battle' ? 'pause' : this.isResult() ? 'result' : null;
    this.panel = 'maps';
    this.mapConfirmation = null;
  }

  chooseMap(stage: number) {
    if (this.pending || !game.STAGES[stage] || stage > this.unlocked) return;
    if (this.panel !== 'maps' || this.mapConfirmation === stage) {
      this.epoch++;
      this.state = game.create(stage, Date.now());
      this.panel = null;
      this.selected = null;
      this.effects = [];
      this.accumulator = this.sinceSave = 0;
      this.mapConfirmation = null;
      this.track('game_start');
      this.save();
    } else {
      this.mapConfirmation = stage;
    }
  }

  showGuide() {
    if (this.pending) return;
    this.resumePanel = this.state.phase === 'battle' ? 'pause' : this.isResult() ? 'result' : null;
    this.panel = 'guide';
  }

  close() {
    if (this.pending) return;
    this.panel = this.panel === 'maps' || this.panel === 'guide' ? this.resumePanel : null;
    this.mapConfirmation = null;
  }

  toggleSound() {
    this.muted = !this.muted;
    this.save();
    this.play('tap');
  }

  async reward(kind: RewardKind) {
    if (this.pending || !this.visible || this.rewards.mode === 'disabled' || !game.adAllowed(this.state, kind)) return;
    const epoch = this.epoch;
    const wave = this.state.wave;
    const previousPanel = this.panel;
    this.pending = true;
    this.panel = 'ad';
    this.track('ad_request', `${this.rewards.mode}:${kind}`);
    const outcome = await this.rewards.show(() => this.track('ad_shown', `${this.rewards.mode}:${kind}`));
    this.pending = false;
    this.panel = previousPanel;
    this.track('ad_' + outcome, `${this.rewards.mode}:${kind}`);
    if (outcome === 'completed' && this.epoch === epoch && this.state.wave === wave && game.grantAd(this.state, kind)) {
      this.save();
      this.track('ad_grant', `${this.rewards.mode}:${kind}`);
      this.notify(this.rewards.mode === 'mock' ? '模拟奖励已到账' : '奖励已到账');
      if (kind === 'revive') this.panel = null;
    } else if (outcome === 'unavailable') {
      this.notify('广告暂不可用，可继续免费游玩');
    }
  }
}
