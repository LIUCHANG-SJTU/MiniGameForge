import { Session } from '../../../src/client/session';
import { GameView, WIDTH, HEIGHT, viewport } from '../../../src/client/view';
import type { Surface } from '../../../src/client/view';
import type { Douyin, Store, Touch } from '../../../src/platform/douyin';
import { douyinServices } from '../../../src/platform/douyin';
import { createRewards } from '../../../src/platform/rewards';
import { localAudio } from '../../../src/platform/audio';
import { adConfig, enablePlatformAnalytics } from '../../douyin/ad-config';

interface Graphics {
  clear(): void;
  drawRect(x: number, y: number, w: number, h: number, color: string): void;
  drawRoundRect(x: number, y: number, w: number, h: number, lt: number, rt: number, lb: number, rb: number, color: string): void;
  drawEllipse(x: number, y: number, w: number, h: number, color: string): void;
  drawPoly(x: number, y: number, points: number[], color: string): void;
  drawLine(x: number, y: number, tx: number, ty: number, color: string, width: number): void;
  fillText(value: string, x: number, y: number, font: string, color: string, align: string): void;
}

interface Sprite {
  graphics: Graphics;
  pos(x: number, y: number): void;
  scale(x: number, y: number): void;
}

interface LayaRuntime {
  init(config: { designWidth: number; designHeight: number; scaleMode: string; backgroundColor: string }): Promise<void>;
  Sprite: new () => Sprite;
  Browser: { clientWidth: number; clientHeight: number };
  Config: { FPS: number; useRetinalCanvas: boolean };
  stage: { addChild(child: Sprite): void };
  timer: { frameLoop(interval: number, caller: object, callback: () => void): void; delta: number };
}

declare const Laya: LayaRuntime;
declare const tt: Douyin | undefined;

class LayaSurface implements Surface {
  constructor(private graphics: Graphics) {}

  rect(x: number, y: number, w: number, h: number, radius: number, color: string) {
    if (w <= 0 || h <= 0) return;
    const r = Math.min(radius, w / 2, h / 2);
    if (r) this.graphics.drawRoundRect(x, y, w, h, r, r, r, r, color);
    else this.graphics.drawRect(x, y, w, h, color);
  }

  ellipse(x: number, y: number, rx: number, ry: number, color: string) {
    this.graphics.drawEllipse(x, y, rx, ry, color);
  }

  poly(points: number[], color: string) { this.graphics.drawPoly(0, 0, points, color); }

  line(x: number, y: number, tx: number, ty: number, width: number, color: string) {
    this.graphics.drawLine(x, y, tx, ty, color, width);
  }

  text(value: string, x: number, y: number, size: number, color: string, bold = false,
    align: 'left' | 'center' | 'right' = 'center') {
    const font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
    this.graphics.fillText(value, x, y - size * 0.5, font, color, align);
  }
}

export async function start() {
  const api = typeof tt === 'undefined' ? undefined : tt;
  const browserStore: Store = {
    get: key => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
  };
  const services = api ? douyinServices(api, adConfig, enablePlatformAnalytics)
    : { store: browserStore, rewards: createRewards('mock'), report: undefined };
  const audio = api ? localAudio(api) : undefined;
  const session = new Session(services.store, services.rewards, audio?.play, services.report);
  Laya.Config.FPS = 30;
  Laya.Config.useRetinalCanvas = false;
  await Laya.init({ designWidth: WIDTH, designHeight: HEIGHT, scaleMode: 'full', backgroundColor: '#253f35' });

  const sprite = new Laya.Sprite();
  Laya.stage.addChild(sprite);
  const view = new GameView(session, new LayaSurface(sprite.graphics));
  let layout = readViewport();
  let pointer: number | null = null;
  let accumulator = 0;

  function readViewport() {
    return viewport(api?.getSystemInfoSync() ?? {
      windowWidth: Laya.Browser.clientWidth, windowHeight: Laya.Browser.clientHeight, pixelRatio: 1,
    });
  }

  function point(x = 0, y = 0): [number, number] {
    return [(x - layout.x) / layout.scale, (y - layout.y) / layout.scale];
  }

  function render(seconds = 0) {
    if (!session.visible) return;
    sprite.pos(layout.x, layout.y);
    sprite.scale(layout.scale, layout.scale);
    sprite.graphics.clear();
    view.render(seconds);
  }

  function down(touch: Touch) {
    if (pointer !== null || !session.visible) return;
    pointer = touch.identifier;
    view.down(...point(touch.clientX ?? touch.pageX, touch.clientY ?? touch.pageY));
  }

  function up(touch: Touch) {
    if (pointer !== touch.identifier || !session.visible) return;
    pointer = null;
    view.up(...point(touch.clientX ?? touch.pageX, touch.clientY ?? touch.pageY));
    render();
  }

  function cancel() {
    pointer = null;
    view.cancel();
  }

  function hide() {
    cancel();
    audio?.stop();
    session.setVisible(false);
  }

  function show() {
    accumulator = 0;
    layout = readViewport();
    session.setVisible(true);
    render();
  }

  if (api) {
    api.onTouchStart(event => { if (event.changedTouches[0]) down(event.changedTouches[0]); });
    api.onTouchEnd(event => {
      const touch = event.changedTouches.find(item => item.identifier === pointer);
      if (touch) up(touch);
    });
    api.onTouchCancel(cancel);
    api.onHide(hide);
    api.onShow(show);
    api.onWindowResize?.(() => { cancel(); layout = readViewport(); render(); });
  } else {
    const pointerTouch = (event: PointerEvent) =>
      ({ identifier: event.pointerId, clientX: event.clientX, clientY: event.clientY });
    window.addEventListener('pointerdown', event => down(pointerTouch(event)));
    window.addEventListener('pointerup', event => up(pointerTouch(event)));
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('resize', () => { cancel(); layout = readViewport(); render(); });
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', () => document.hidden ? hide() : show());
  }

  Laya.timer.frameLoop(1, sprite, () => {
    accumulator += Math.min(0.1, Laya.timer.delta / 1000);
    if (accumulator < 0.029) return;
    session.tick(accumulator);
    render(Math.min(accumulator, 0.1));
    accumulator = 0;
  });
  render();
}
