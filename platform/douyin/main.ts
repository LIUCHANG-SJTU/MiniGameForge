import { CanvasSurface } from '../../src/client/canvas';
import { Session } from '../../src/client/session';
import { GameView, viewport } from '../../src/client/view';
import { localAudio } from '../../src/platform/audio';
import { douyinServices } from '../../src/platform/douyin';
import type { Douyin, Touch } from '../../src/platform/douyin';
import { adConfig } from './ad-config';

declare const tt: Douyin;

const canvas = tt.createCanvas();
const context = canvas.getContext('2d');
if (!context) throw Error('CatGuard requires a 2D Canvas');
const { store, rewards } = douyinServices(tt, adConfig);
const audio = localAudio(tt);
const session = new Session(store, rewards, audio.play);
const view = new GameView(session, new CanvasSurface(context));
let layout = viewport(tt.getSystemInfoSync());
let ratio = 1;
let pointer: number | null = null;
let last = 0;

function resize() {
  const info = tt.getSystemInfoSync();
  ratio = Math.max(1, Math.min(info.pixelRatio || 1, 2));
  canvas.width = Math.round(info.windowWidth * ratio);
  canvas.height = Math.round(info.windowHeight * ratio);
  layout = viewport(info);
  pointer = null;
  view.cancel();
}

function point(touch: Touch): [number, number] {
  return [
    ((touch.clientX ?? touch.pageX ?? 0) - layout.x) / layout.scale,
    ((touch.clientY ?? touch.pageY ?? 0) - layout.y) / layout.scale,
  ];
}

tt.onTouchStart(event => {
  const touch = event.changedTouches[0];
  if (!session.visible || !touch || pointer !== null) return;
  pointer = touch.identifier;
  view.down(...point(touch));
});
tt.onTouchEnd(event => {
  const touch = event.changedTouches.find(item => item.identifier === pointer);
  if (!session.visible || !touch) return;
  pointer = null;
  view.up(...point(touch));
});
tt.onTouchCancel(() => { pointer = null; view.cancel(); });
tt.onShow(() => { last = 0; session.setVisible(true); resize(); });
tt.onHide(() => {
  pointer = null;
  view.cancel();
  audio.stop();
  session.setVisible(false);
});
tt.onWindowResize?.(resize);
resize();

function frame(time: number) {
  const dt = last ? (time - last) / 1000 : 0;
  if (session.visible && (!last || dt >= 0.029)) {
    last = time;
    session.tick(dt);
    context!.setTransform(1, 0, 0, 1, 0, 0);
    context!.fillStyle = '#253f35';
    context!.fillRect(0, 0, canvas.width, canvas.height);
    context!.setTransform(ratio * layout.scale, 0, 0, ratio * layout.scale, ratio * layout.x, ratio * layout.y);
    view.render(Math.min(0.1, dt));
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
