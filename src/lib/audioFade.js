// Smooth, click-free fades for <audio>/<video> elements.
// Uses a Web Audio gain ramp when the file's host allows CORS; otherwise falls back to
// stepping element.volume. The current level is tracked here rather than read back from
// the browser, because some browsers (Firefox) don't report a fading gain correctly.

let sharedCtx = null;

export function getAudioContext() {
  if (sharedCtx) return sharedCtx;
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!Ctx) return null;
  try {
    sharedCtx = new Ctx();
  } catch {
    sharedCtx = null;
  }
  return sharedCtx;
}

const clamp = (v) => Math.min(1, Math.max(0, v));

// Animation frames stop in background tabs, so use a timer there.
const nextStep = (fn) => (document.hidden ? setTimeout(fn, 30) : requestAnimationFrame(fn));

const cancelStep = (id) => {
  cancelAnimationFrame(id);
  clearTimeout(id);
};

export function createFader(el, getBase = () => 1, { requireRunning = false } = {}) {
  let gain = null;
  if (el.crossOrigin) {
    const ctx = getAudioContext();
    if (ctx && (!requireRunning || ctx.state === 'running')) {
      try {
        const node = ctx.createGain();
        ctx.createMediaElementSource(el).connect(node);
        node.connect(ctx.destination);
        gain = node;
        ctx.resume?.()?.catch?.(() => {});
      } catch {
        gain = null;
      }
    }
  }

  const clock = () => (gain ? gain.context.currentTime : performance.now() / 1000);
  let from = 1;
  let to = 1;
  let t0 = 0;
  let t1 = 0;
  let timer = 0;
  let raf = 0;

  const level = () => {
    const t = clock();
    if (t >= t1) return to;
    if (t <= t0) return from;
    return from + (to - from) * ((t - t0) / (t1 - t0));
  };

  return {
    el,
    smooth: !!gain,
    // Fades to `target` (0..1 of normal loudness) over `ms`, then calls `done`.
    // Returns a function that cancels the pending `done`.
    fade(target, ms, done) {
      clearTimeout(timer);
      cancelStep(raf);
      const start = level();
      from = start;
      to = clamp(target);
      t0 = clock();
      t1 = t0 + Math.max(1, ms) / 1000;

      if (gain) {
        gain.context.resume?.()?.catch?.(() => {});
        const p = gain.gain;
        p.cancelScheduledValues(t0);
        p.setValueAtTime(start, t0);
        p.linearRampToValueAtTime(to, t1);
        timer = setTimeout(() => done?.(), ms + 30);
        return () => clearTimeout(timer);
      }

      const step = () => {
        el.volume = clamp(getBase() * level());
        if (clock() < t1) raf = nextStep(step);
        else done?.();
      };
      raf = nextStep(step);
      return () => {
        cancelStep(raf);
        const l = level();
        from = to = l;
        t0 = t1 = clock();
      };
    },
  };
}
