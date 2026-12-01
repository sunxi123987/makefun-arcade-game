// LANTERNFALL — audio.js
// All sound is synthesised with WebAudio: no audio files, no network.
// A tiny synth voice (oscillator + gain envelope) plays short blips for
// shooting, hits, pickups and wave banners. Created lazily on the first
// user gesture so browsers allow it; muted with M.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    shoot() { blip(880, 0.07, 'square', 0.05, 440); },
    hit() { blip(220, 0.09, 'sawtooth', 0.07, 90); },
    kill() { blip(520, 0.12, 'triangle', 0.09, 130); },
    hurt() { blip(160, 0.3, 'sawtooth', 0.12, 50); },
    ember() { blip(1320, 0.1, 'sine', 0.08, 1760); },
    powerup() { blip(660, 0.18, 'sine', 0.09, 1320); },
    wave() { blip(392, 0.22, 'triangle', 0.09, 784); },
    gameOver() { blip(330, 0.6, 'triangle', 0.1, 110); },
  };
}
