/* Original mallet and bell cues. No context, audio or network until a player opts in. */
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, output, enabled = false, toggling = false;
  const cues = {
    brace: [[138.59, 0, .17], [277.18, .025, .13]],
    push: [[207.65, 0, .22], [311.13, .035, .20]],
    ring: [[311.13, 0, .70], [622.25, .04, .60], [827.67, .08, .32]],
    pulseTool: [[233.08, 0, .23], [349.23, .11, .33]],
    guardTool: [[174.61, 0, .26], [261.63, .11, .35]],
    cross: [[233.08, 0, .62], [349.23, .18, .71], [466.16, .39, .94]]
  };
  function strike(frequency, at, duration, level) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, at);
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(level, at + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(envelope);
    envelope.connect(output);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(at);
    oscillator.stop(at + duration + .015);
  }
  function cue(move) {
    if (!enabled || context?.state !== 'running' || !Object.hasOwn(cues, move)) return;
    const base = context.currentTime + .01;
    cues[move].forEach(([hz, delay, length]) => {
      strike(hz, base + delay, length, .15);
      strike(hz * 2.71, base + delay, length * .41, .035);
    });
  }
  async function toggle() {
    if (!Audio || toggling) return enabled;
    toggling = true;
    try {
      if (enabled) {
        enabled = false;
        output.gain.cancelScheduledValues(context.currentTime);
        output.gain.setTargetAtTime(0, context.currentTime, .01);
        return false;
      }
      if (!context) {
        context = new Audio();
        output = context.createGain();
        output.gain.value = 0;
        output.connect(context.destination);
      }
      await context.resume();
      enabled = context.state === 'running';
      if (enabled) {
        output.gain.cancelScheduledValues(context.currentTime);
        output.gain.setValueAtTime(.22, context.currentTime);
        cue('ring');
      }
      return enabled;
    } catch {
      enabled = false;
      return false;
    } finally {
      toggling = false;
    }
  }
  window.NexusSound = Object.freeze({supported: Boolean(Audio), get enabled() {return enabled;}, toggle, cue});
})();
