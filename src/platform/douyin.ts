import type { AnalyticsEvent } from '../client/session';
import type { RewardedAd } from './rewards';
import { createRewards } from './rewards';

export interface Touch { identifier: number; clientX?: number; clientY?: number; pageX?: number; pageY?: number }
type TouchEvent = { changedTouches: Touch[] };
export interface WindowInfo {
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
  safeArea?: { left: number; top: number; right: number; bottom: number };
}
export interface Douyin {
  createCanvas(): HTMLCanvasElement;
  getSystemInfoSync(): WindowInfo;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: string): void;
  onHide(cb: () => void): void;
  onShow(cb: () => void): void;
  offHide?(cb: () => void): void;
  offShow?(cb: () => void): void;
  onWindowResize?(cb: () => void): void;
  onTouchStart(cb: (event: TouchEvent) => void): void;
  onTouchEnd(cb: (event: TouchEvent) => void): void;
  onTouchCancel(cb: () => void): void;
  reportAnalytics?(name: string, data: Record<string, string | number>): void;
  createRewardedVideoAd?(options: { adUnitId: string }): RewardedAd;
  createInnerAudioContext?(): { src: string; play(): void; stop(): void; destroy(): void };
}

export interface Store {
  get(key: string): unknown;
  set(key: string, value: string): void;
}

export type AdConfig = { mode: 'disabled' | 'mock' } | { mode: 'real'; adUnitId: string };

export function douyinServices(api: Douyin, config: AdConfig, enableAnalytics = false) {
  const store: Store = { get: key => api.getStorageSync(key), set: (key, value) => api.setStorageSync(key, value) };
  const rewards = config.mode === 'real'
    ? createRewards('real', config.adUnitId.trim() && api.createRewardedVideoAd
      ? () => api.createRewardedVideoAd!({ adUnitId: config.adUnitId }) : undefined)
    : createRewards(config.mode);
  const report = enableAnalytics && api.reportAnalytics
    ? (event: AnalyticsEvent) => {
      if (event.detail?.startsWith('mock:')) return;
      api.reportAnalytics!('catguard_event', {
        action: event.event, stage: event.stage, wave: event.wave, detail: event.detail ?? '',
      });
    }
    : undefined;
  return { store, rewards, report };
}
