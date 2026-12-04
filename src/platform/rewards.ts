export type AdOutcome = 'completed' | 'cancelled' | 'unavailable' | 'busy';
export type AdMode = 'disabled' | 'mock' | 'real';

export interface RewardedAd {
  show(): Promise<void>;
  onClose(listener: (event?: { isEnded?: boolean }) => void): void;
  offClose(listener: (event?: { isEnded?: boolean }) => void): void;
  onError(listener: () => void): void;
  offError(listener: () => void): void;
  destroy?(): void;
}

export interface Rewards {
  readonly mode: AdMode;
  show(onShown: () => void): Promise<AdOutcome>;
  cancel(): void;
}

export function createRewards(mode: AdMode, factory?: () => RewardedAd): Rewards {
  let pending: ((outcome: AdOutcome) => void) | null = null;
  return {
    mode,
    show(onShown) {
      if (pending) return Promise.resolve('busy');
      if (mode === 'disabled' || (mode === 'real' && !factory)) return Promise.resolve('unavailable');
      return new Promise(resolve => {
        let ad: RewardedAd | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const close = (event?: { isEnded?: boolean }) => finish(event?.isEnded === true ? 'completed' : 'cancelled');
        const error = () => finish('unavailable');
        function finish(outcome: AdOutcome) {
          if (pending !== finish) return;
          pending = null;
          clearTimeout(timer);
          try { ad?.offClose(close); } catch { /* SDK may already have released listeners. */ }
          try { ad?.offError(error); } catch { /* SDK may already have released listeners. */ }
          try { ad?.destroy?.(); } catch { /* The outcome still applies to this request. */ }
          resolve(outcome);
        }
        pending = finish;
        if (mode === 'mock') {
          onShown();
          timer = setTimeout(() => finish('completed'), 2000);
          return;
        }
        try {
          ad = factory!();
          ad.onClose(close);
          ad.onError(error);
          timer = setTimeout(error, 120000);
          Promise.resolve(ad.show()).then(() => {
            if (pending === finish) onShown();
          }, error);
        } catch {
          error();
        }
      });
    },
    cancel() { pending?.('cancelled'); },
  };
}
