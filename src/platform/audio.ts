import type { Sound } from '../client/session';
import type { Douyin } from './douyin';

export function localAudio(api: Douyin, base = 'audio/') {
  let active: ReturnType<NonNullable<Douyin['createInnerAudioContext']>> | undefined;
  function stop() {
    try { active?.stop(); active?.destroy(); } catch { /* Sound is optional. */ }
    active = undefined;
  }
  return {
    stop,
    play(cue: Sound) {
      stop();
      try {
        active = api.createInnerAudioContext?.();
        if (!active) return;
        active.src = base + cue + '.wav';
        active.play();
      } catch { stop(); }
    },
  };
}
