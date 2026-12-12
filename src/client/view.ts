import * as game from '../game/core';
import type { Unit } from '../game/core';
import { RULES } from '../game/config';
import { Session } from './session';
import type { WindowInfo } from '../platform/douyin';

export const WIDTH = 390;
export const HEIGHT = 752;

export interface Surface {
  rect(x: number, y: number, width: number, height: number, radius: number, color: string): void;
  ellipse(x: number, y: number, rx: number, ry: number, color: string): void;
  poly(points: number[], color: string): void;
  line(x: number, y: number, tx: number, ty: number, width: number, color: string): void;
  text(value: string, x: number, y: number, size: number, color: string, bold?: boolean,
    align?: 'left' | 'center' | 'right'): void;
}

type Hit = { x: number; y: number; w: number; h: number; run?: () => void; slot?: string };
const INK = '#233b34';
const SUB = '#4d6558';
const PAPER = '#fff6e4';
const GOLD = '#ffd47c';
const GREEN = '#285b49';
const PALE = '#e8ead6';
const laneX = (lane: number) => 77 + lane * 118;
const enemyY = (progress: number) => 173 + progress * 210;

export function viewport(info: WindowInfo) {
  const width = info.windowWidth;
  const height = info.windowHeight;
  const left = Math.max(0, info.safeArea?.left ?? 0);
  const top = Math.max(0, info.safeArea?.top ?? 0);
  const right = Math.min(width, info.safeArea?.right ?? width);
  const bottom = Math.min(height, info.safeArea?.bottom ?? height);
  const usableWidth = right > left ? right - left : width;
  const usableHeight = bottom > top ? bottom - top : height;
  const scale = Math.min(usableWidth / WIDTH, usableHeight / HEIGHT);
  return { scale, x: (right > left ? left : 0) + (usableWidth - WIDTH * scale) / 2,
    y: (bottom > top ? top : 0) + (usableHeight - HEIGHT * scale) / 2 };
}

export class GameView {
  private hits: Hit[] = [];
  private touch: { hit: Hit; x: number; y: number } | null = null;
  private mergePulse = 0;
  private lastMerges = 0;
  private flash = new Map<number, number>();
  private homeFlash = 0;
  private bossTimer = 0;
  private bossSeen = false;
  private bannerWave = 0;

  constructor(readonly session: Session, private draw: Surface) {}

  down(x: number, y: number) {
    const hit = this.hit(x, y);
    this.touch = hit ? { hit, x, y } : null;
  }

  up(x: number, y: number) {
    const source = this.touch;
    this.touch = null;
    const target = this.hit(x, y);
    if (!source || !target) return;
    if (source.hit.slot && target.slot && source.hit.slot !== target.slot) {
      if (Math.hypot(x - source.x, y - source.y) > 8) this.session.move(source.hit.slot, target.slot);
    } else if (source.hit.slot && target.slot === source.hit.slot) {
      this.session.select(target.slot);
    } else if (target.run && source.hit.x === target.x && source.hit.y === target.y && !source.hit.slot) {
      target.run();
    }
  }

  cancel() { this.touch = null; }

  private hit(x: number, y: number) {
    return this.hits.find(hit => x >= hit.x && x < hit.x + hit.w && y >= hit.y && y < hit.y + hit.h);
  }

  private button(label: string, x: number, y: number, w: number, h: number, run: () => void,
    tone: 'primary' | 'light' | 'gold' = 'light', enabled = true) {
    const d = this.draw;
    const color = !enabled ? '#d8dacb' : tone === 'primary' ? GREEN : tone === 'gold' ? GOLD : PAPER;
    d.rect(x, y + 3, w, h, 13, '#1f362440');
    d.rect(x, y, w, h, 13, color);
    if (tone === 'primary' && enabled) d.rect(x + 11, y + 4, w - 22, 2, 1, '#4d8a6d');
    d.text(label, x + w / 2, y + h / 2, h < 40 ? 12 : 14, tone === 'primary' && enabled ? PAPER : enabled ? INK : SUB, true);
    if (enabled) this.hits.push({ x, y, w, h, run });
  }

  private cat(cat: Unit, x: number, y: number, size: number) {
    const d = this.draw;
    const s = size;
    const fur = game.TYPES[cat.type].color;
    const dark = '#35443c';
    d.ellipse(x, y + s * 0.39, s * 0.52, s * 0.12, '#26423738');
    d.poly([x - s * 0.48, y, x - s * 0.55, y - s * 0.58, x - s * 0.17, y - s * 0.32,
      x + s * 0.17, y - s * 0.32, x + s * 0.55, y - s * 0.58, x + s * 0.48, y], dark);
    d.poly([x - s * 0.43, y, x - s * 0.49, y - s * 0.49, x - s * 0.16, y - s * 0.26,
      x + s * 0.16, y - s * 0.26, x + s * 0.49, y - s * 0.49, x + s * 0.43, y], fur);
    for (const side of [-1, 1]) {
      d.poly([x + side * s * 0.28, y - s * 0.24, x + side * s * 0.44, y - s * 0.41,
        x + side * s * 0.43, y - s * 0.15], '#efa9a2');
    }
    d.ellipse(x, y + s * 0.04, s * 0.54, s * 0.38, dark);
    d.ellipse(x, y + s * 0.02, s * 0.50, s * 0.35, fur);
    if (cat.type === 3) d.ellipse(x - s * 0.25, y - s * 0.04, s * 0.19, s * 0.19, '#82769c');
    if (cat.type === 0) {
      d.line(x - s * 0.08, y - s * 0.27, x - s * 0.04, y - s * 0.15, 1.4, '#a96932');
      d.line(x + s * 0.08, y - s * 0.27, x + s * 0.04, y - s * 0.15, 1.4, '#a96932');
    }
    for (const side of [-1, 1]) {
      d.ellipse(x + side * s * 0.21, y, s * 0.055, s * 0.074, INK);
      d.ellipse(x + side * s * 0.32, y + s * 0.12, s * 0.073, s * 0.04, '#ed9e98');
    }
    d.ellipse(x, y + s * 0.10, s * 0.048, s * 0.033, '#794956');
    if (cat.tier > 1) {
      d.poly([x - s * 0.2, y - s * 0.33, x - s * 0.22, y - s * 0.56, x - s * 0.07, y - s * 0.49,
        x, y - s * 0.64, x + s * 0.07, y - s * 0.49, x + s * 0.22, y - s * 0.56, x + s * 0.2, y - s * 0.33], '#91643e');
      d.rect(x - s * 0.19, y - s * 0.43, s * 0.38, s * 0.10, 2, cat.tier === 3 ? '#f5aa45' : GOLD);
    }
  }

  /** Text with a light outline so numbers stay readable on any lane color. */
  private outlined(value: string, x: number, y: number, size: number, color: string) {
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      this.draw.text(value, x + ox, y + oy, size, '#fffdf2', true);
    this.draw.text(value, x, y, size, color, true);
  }

  private drawEnemy(enemy: game.Enemy) {
    const d = this.draw;
    const wobble = Math.sin(enemy.y * 42 + enemy.id * 1.7) * 2;
    const x = laneX(enemy.lane) + wobble;
    const y = enemyY(enemy.y);
    const r = enemy.boss ? 15 : enemy.tough ? 11.5 : 9;
    const body = enemy.slow > 0 ? '#8fc0d8' : enemy.boss ? '#b57a8e' : enemy.tough ? '#8a7aa6' : '#c99a62';
    const rim = enemy.slow > 0 ? '#5b8ba6' : enemy.boss ? '#7e4f61' : enemy.tough ? '#5c5178' : '#8f6b3e';
    d.ellipse(x, y + r * 0.85, r * 1.15, 4, '#233b3325');
    const spikes = enemy.boss ? 12 : 8;
    const points: number[] = [];
    for (let i = 0; i < spikes * 2; i++) {
      const angle = i / (spikes * 2) * Math.PI * 2;
      const radius = (i % 2 ? 1.3 : 1.02) * r;
      points.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.92);
    }
    d.poly(points, rim);
    d.ellipse(x, y, r * 0.95, r * 0.85, body);
    for (const side of [-1, 1]) {
      d.ellipse(x + side * r * 0.32, y + r * 0.12, r * 0.17, r * 0.22, '#fffdf2');
      d.ellipse(x + side * r * 0.32, y + r * 0.2, r * 0.085, r * 0.105, '#2c3e37');
    }
    if (enemy.tough || enemy.boss) for (const side of [-1, 1])
      d.line(x + side * r * 0.52, y - r * 0.06, x + side * r * 0.16, y + r * 0.02, 1.6, '#463a30');
    if (enemy.boss) d.poly([x - r * 0.42, y - r * 0.75, x - r * 0.42, y - r * 1.22, x - r * 0.2, y - r * 0.92,
      x, y - r * 1.32, x + r * 0.2, y - r * 0.92, x + r * 0.42, y - r * 1.22, x + r * 0.42, y - r * 0.75], GOLD);
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    d.rect(x - r, y - r - 9, r * 2, 5, 2.5, '#4e5d5490');
    d.rect(x - r, y - r - 9, Math.max(2, r * 2 * ratio), 5, 2.5,
      ratio > 0.5 ? '#7cc26e' : ratio > 0.25 ? '#e2b04e' : '#dd6a58');
    if (enemy.boss) d.text('首领', x, y - r - 15, 10, '#8a3f3a', true);
    if ((this.flash.get(enemy.id) ?? 0) > 0.15) d.ellipse(x, y, r * 1.02, r * 0.92, '#ffffff');
  }

  private field() {
    const d = this.draw;
    const state = this.session.state;
    const stageColors = [
      ['#8eaf75', '#c0ce88', '#e6d398', '#668d56'],
      ['#638b81', '#a7c2a0', '#d0c9a5', '#466d68'],
      ['#647e9a', '#a5b5c7', '#d3c5ae', '#46617c'],
    ][state.stage];
    d.rect(12, 130, 366, 281, 21, stageColors[3]);
    d.rect(16, 134, 358, 271, 18, stageColors[0]);
    for (let lane = 0; lane < 3; lane++) {
      const x = laneX(lane);
      d.rect(x - 39, 155, 78, 238, 28, stageColors[1]);
      d.rect(x - 33, 155, 66, 232, 25, stageColors[2]);
      for (let i = 0; i < 5; i++) d.ellipse(x + 19 - (i % 3) * 11, 182 + i * 39, 2.4, 1.7, '#a9885260');
      d.rect(x - 20, 372, 40, 25, 7, GREEN);
      d.poly([x - 24, 376, x, 357, x + 24, 376], '#9d5944');
      d.rect(x - 4, 382, 8, 13, 3, GOLD);
    }
    if (this.homeFlash > 0.1) for (let lane = 0; lane < 3; lane++)
      d.rect(laneX(lane) - 20, 372, 40, 25, 7, '#d96a5a');
    for (const x of [27, 133, 252, 362]) for (let i = 0; i < 5; i++) {
      const y = 161 + i * 51 + x % 7;
      d.ellipse(x, y + 9, 8, 3, '#27422438');
      d.ellipse(x, y, 8, 8, stageColors[3]);
      d.ellipse(x - 3, y - 3, 5, 6, stageColors[1]);
      d.ellipse(x + 4, y - 3, 2, 2, i % 2 ? GOLD : '#fff3cb');
    }
    for (let i = 0; i < state.field.length; i++) {
      const unit = state.field[i];
      if (unit) this.cat(unit, laneX(i % 3) + (i < 3 ? -17 : 17), 315 + 29 * Math.floor(i / 3), 22);
    }
    for (const enemy of state.enemies) this.drawEnemy(enemy);
    for (const effect of this.session.effects) {
      const x = laneX(effect.lane), y = enemyY(effect.y);
      const ratio = Math.max(0, Math.min(1, effect.life / effect.max));
      if (effect.kind === 'shot') {
        const px = laneX(effect.from % 3) + (effect.from < 3 ? -17 : 17);
        const py = effect.from < 3 ? 315 : 344;
        const progress = 1 - ratio;
        d.line(px + (x - px) * progress, py + (y - py) * progress, x, y, 1.5, game.TYPES[effect.type].color);
        d.ellipse(px + (x - px) * progress, py + (y - py) * progress, 2.4 + effect.tier * 0.9,
          2.4 + effect.tier * 0.9, GOLD);
      } else if (effect.kind === 'hit') {
        this.outlined(String(Math.round(effect.amount)), x, y - (1 - ratio) * 15, effect.boss ? 13 : 11,
          effect.boss ? '#b3473e' : '#d96a4d');
      } else if (effect.kind === 'pop') {
        for (let i = 0; i < 7; i++) {
          const angle = i / 7 * Math.PI * 2, distance = (1 - ratio) * 14;
          d.ellipse(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 2.2, 2.2,
            effect.boss ? '#f4cf6a' : '#ffe6a1');
        }
        this.outlined('+' + (effect.boss ? 12 : 3), x, y - 10 - (1 - ratio) * 12, 11, '#c9922e');
      } else {
        d.ellipse(x, y, 8 + (1 - ratio) * 14, 8 + (1 - ratio) * 14, '#d96a5a');
      }
    }
    const badge = state.phase === 'battle' ? '防守中' : state.phase === 'ready' ? '布阵阶段'
      : state.phase === 'lost' ? '家园失守' : '守护成功';
    d.rect(143, 139, 104, 25, 12, PAPER);
    d.text(badge, 195, 151.5, 11, INK, true);
  }

  private slot(id: string, x: number, y: number, w: number, h: number) {
    const d = this.draw;
    const session = this.session;
    const cat = game.getUnit(session.state, id);
    const selection = session.selected ? game.getUnit(session.state, session.selected) : null;
    const ready = session.state.phase === 'ready';
    const tutorial = ready && session.state.stage === 0 && session.state.wave === 1 &&
      (session.guide === 0 && (id === 'b0' || id === 'b1') || session.guide === 1 && (id === 'b1' || id === 'f3'));
    const merge = selection && id !== session.selected && game.canMerge(selection, cat);
    const active = id === session.selected || merge || tutorial;
    d.rect(x, y, w, h, 9, active ? '#ad702f' : '#a9b69a');
    d.rect(x + 2, y + 2, w - 4, h - 4, 8, active ? '#ffe0a0' : cat ? '#fbf3dc' : '#d9e1c9');
    if (cat) {
      this.cat(cat, x + w / 2, y + h / 2 + 2, h * 0.55);
      d.rect(x + w - 19, y + h - 15, 15, 11, 4, cat.tier > 1 ? GREEN : '#725837');
      d.text(String(cat.tier), x + w - 11.5, y + h - 9.5, 8, PAPER, true);
      if (id[0] === 'f' && game.adjacentBuff(session.state, Number(id[1]))) d.text('+', x + 10, y + 11, 12, GREEN, true);
    } else {
      d.text('+', x + w / 2, y + h / 2, 16, SUB);
    }
    if (ready) this.hits.push({ x, y, w, h, slot: id });
  }

  render(dt = 0) {
    const d = this.draw;
    const session = this.session;
    const state = session.state;
    if (state.stats.merges > this.lastMerges) this.mergePulse = 0.5;
    this.lastMerges = state.stats.merges;
    this.mergePulse = Math.max(0, this.mergePulse - dt);
    if (dt > 0) {
      for (const [id, value] of this.flash) {
        const next = value - dt;
        if (next <= 0) this.flash.delete(id); else this.flash.set(id, next);
      }
      this.homeFlash = Math.max(0, this.homeFlash - dt);
      this.bossTimer = Math.max(0, this.bossTimer - dt);
      for (const effect of session.effects) {
        if (effect.kind === 'hit') this.flash.set(effect.id, 0.3);
        if (effect.kind === 'leak') this.homeFlash = 0.45;
      }
    }
    if (state.wave !== this.bannerWave) {
      this.bannerWave = state.wave;
      this.bossSeen = false;
    }
    if (state.phase === 'battle' && !this.bossSeen && state.enemies.some(enemy => enemy.boss)) {
      this.bossSeen = true;
      this.bossTimer = 1.6;
    }
    this.hits = [];
    d.rect(0, 0, WIDTH, HEIGHT, 0, '#edf0dc');
    d.rect(0, 0, WIDTH, 119, 0, '#253f35');
    d.text('猫猫守卫战', 17, 26, 24, PAPER, true, 'left');
    d.text(game.STAGES[state.stage].name, 18, 54, 13, '#e5d8ac', false, 'left');
    this.button('地图', 276, 17, 47, 36, () => session.maps());
    this.button('图鉴', 330, 17, 47, 36, () => session.showGuide());
    d.rect(16, 70, 358, 34, 11, '#39594a');
    d.text(`家园 ${state.hearts}/${RULES.hearts}`, 28, 87, 13, PAPER, true, 'left');
    d.text(`金币 ${state.coins}`, 195, 87, 13, GOLD, true);
    d.text(`第 ${state.wave}/${game.MAX_WAVE} 波`, 361, 87, 13, PAPER, true, 'right');
    d.rect(17, 109, 356, 4, 2, '#567260');
    d.rect(17, 109, 356 * (state.wave - (state.phase === 'ready' ? 1 : 0)) / game.MAX_WAVE, 4, 2, GOLD);
    if (state.phase !== 'won' && state.phase !== 'lost') {
      const previewWave = state.phase === 'ready' ? state.wave : Math.min(game.MAX_WAVE, state.wave + 1);
      const composition = game.waveComposition(previewWave);
      d.text(`${state.phase === 'ready' ? '本波' : '下一波'}：敌人 ×${composition.count}` +
        (composition.tough ? ` · 精锐 ×${composition.tough}` : '') + (composition.boss ? ' · 首领!' : ''),
        195, 123, 10, SUB, true);
    }
    this.field();

    const selected = session.selected && game.getUnit(state, session.selected);
    d.text('战场阵容', 17, 426, 14, INK, true, 'left');
    d.text(selected ? game.TYPES[selected.type].desc : '左路             中路             右路', 373, 426, 11, SUB, false, 'right');
    for (let i = 0; i < 6; i++) this.slot('f' + i, 16 + i % 3 * 120, 440 + Math.floor(i / 3) * 43, 111, 40);
    d.text('候补小队', 17, 541, 14, INK, true, 'left');
    d.text('点选两格 / 拖动', 374, 541, 11, SUB, false, 'right');
    for (let i = 0; i < 8; i++) this.slot('b' + i, 16 + i % 4 * 91, 554 + Math.floor(i / 4) * 41, 85, 38);
    const hint = state.phase !== 'ready' ? '下一波开始前可以调整阵容'
      : session.guide === 0 ? '1. 合成两只发亮的橘猫'
      : session.guide === 1 ? '2. 把升级的猫部署到战场'
      : session.guide === 2 ? '3. 点击开始防守'
      : '同类同级合成 · 布偶猫为邻格助攻';
    d.text(session.message || hint, 195, 643, 13, this.mergePulse > 0 ? '#9c552f' : INK, true);
    const ready = state.phase === 'ready';
    this.button(`召唤 ${game.COST} 金币`, 135, 659, 107, 38, () => session.summon(), 'gold',
      ready && state.coins >= game.COST && state.bench.includes(null));
    const label = ready ? '开始防守' : state.phase === 'battle' ? '暂停战斗' : '查看结果';
    this.button(label, 252, 659, 122, 38, () => session.action(), 'primary', !ready || state.field.some(Boolean));
    this.button(`速度 ×${session.speed}`, 16, 659, 108, 38, () => { session.speed = session.speed === 1 ? 2 : 1; });
    this.button(session.muted ? '开启音效' : '静音', 16, 705, 108, 36, () => session.toggleSound());
    if (selected && ready) this.button('遣返所选', 135, 705, 107, 36, () => session.sell());
    if (session.rewards.mode !== 'disabled' && game.adAllowed(state, 'prep')) {
      const ad = session.rewards.mode === 'mock' ? '模拟补给 +20' : '激励视频 +20';
      this.button(ad, 252, 705, 122, 36, () => void session.reward('prep'));
    }
    if (this.bossTimer > 0) {
      const pulse = 1 + Math.sin(this.bossTimer * 14) * 0.04;
      const width = 200 * pulse, height = 44 * pulse;
      d.rect(195 - width / 2, 180 - height / 2 + 3, width, height, 13, '#1c302a66');
      d.rect(195 - width / 2, 180 - height / 2, width, height, 13, '#2c4a3c');
      d.text('首领出现了！', 195, 180, 18, '#ffe9b8', true);
    }
    if (session.panel) this.overlay();
  }

  private overlay() {
    this.hits = [];
    const d = this.draw;
    const session = this.session;
    const state = session.state;
    d.rect(0, 0, WIDTH, HEIGHT, 0, '#142a23b5');
    d.rect(25, 204, 340, 349, 20, '#614835');
    d.rect(28, 200, 334, 347, 19, PAPER);
    const title = (text: string) => d.text(text, 195, 235, 22, INK, true);
    const line = (text: string, y = 272) => d.text(text, 195, y, 13, SUB);
    const btn = (text: string, y: number, run: () => void, primary = false, enabled = true) =>
      this.button(text, 55, y, 280, 40, run, primary ? 'primary' : 'light', enabled);
    const ad = (text: string) => session.rewards.mode === 'mock' ? '模拟广告 · ' + text : '可选视频 · ' + text;
    if (session.panel === 'guide') {
      title('森林小队图鉴');
      game.TYPES.forEach((type, i) => {
        const y = 277 + i * 40;
        this.cat({ type: i, tier: 1, cd: 0 }, 72, y, 24);
        d.text(type.name + ' · ' + type.role, 102, y - 7, 13, INK, true, 'left');
        d.text(type.desc, 102, y + 9, 11, SUB, false, 'left');
      });
      btn('继续守护', 490, () => session.close(), true);
    } else if (session.panel === 'maps') {
      title(session.pendingMap === null ? '选择地图' : '替换本局进度？');
      line(session.pendingMap === null ? '胜利后解锁下一张地图' : '已解锁的地图会继续保留');
      if (session.pendingMap === null) game.STAGES.forEach((stage, i) => {
        btn((i > session.unlocked ? '未解锁 · ' : '') + stage.name, 300 + i * 53,
          () => session.chooseMap(i), i === state.stage, i <= session.unlocked);
      });
      else {
        const stage = session.pendingMap;
        btn('开始 · ' + game.STAGES[stage].name, 310, () => session.chooseMap(stage), true);
      }
      btn('返回', 490, () => session.close());
    } else if (session.panel === 'pause') {
      title('战斗暂停');
      line('进度已保存在本机');
      btn('继续战斗', 318, () => session.action(), true);
      btn('打开地图', 371, () => session.maps());
    } else if (session.panel === 'ad') {
      title(session.rewards.mode === 'mock' ? '模拟激励广告' : '正在等待激励视频');
      line(session.rewards.mode === 'mock' ? '本地演示，２秒后完成' : '完整观看后发放奖励');
      if (session.rewards.mode === 'mock') btn('关闭，不领奖励', 323, () => session.rewards.cancel());
    } else if (state.phase === 'lost') {
      title('家园失守');
      line(`你守到了第 ${state.wave} 波`);
      btn('免费重开', 310, () => session.chooseMap(state.stage), true);
      if (session.rewards.mode !== 'disabled' && game.adAllowed(state, 'revive')) {
        btn(ad('复活并重试本波'), 369, () => void session.reward('revive'));
      }
      btn('返回战场', 490, () => session.close());
    } else {
      const won = state.phase === 'won';
      title(won ? '守护成功！' : `第 ${state.wave} 波守护成功`);
      line(`金币 +${game.waveReward(state.wave)} 已到账 · 剩余生命 ${state.hearts}`);
      if (won && state.stage < game.STAGES.length - 1) btn('挑战下一张地图', 310, () => session.chooseMap(state.stage + 1), true);
      else btn(won ? '重玩本地图' : '继续下一波', 310, () => won ? session.chooseMap(state.stage) : session.next(), true);
      if (session.rewards.mode !== 'disabled' && game.adAllowed(state, 'bonus')) {
        btn(ad('再领同等金币'), 369, () => void session.reward('bonus'));
      }
      btn('返回战场', 490, () => session.close());
    }
    if (session.message) d.text(session.message, 195, 457, 12, INK, true);
  }
}
