// One local Signal Watch run. All elapsed times come from the caller's monotonic clock.
export const RESPONSE_MS = 2400;
export const TRIAL_COUNT = 6;

function makeDeck(random) {
  const cues = ['go', 'go', 'go', 'hold', 'hold', 'hold'];
  for (let i = cues.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cues[i], cues[j]] = [cues[j], cues[i]];
  }
  return cues;
}

export class SignalWatch {
  constructor(random = Math.random) {
    this.random = random;
    this.phase = 'idle';
  }

  start(now) {
    this.deck = makeDeck(this.random);
    this.index = 0;
    this.latencies = [];
    this.omissions = 0;
    this.falseStarts = 0;
    this.correctHolds = 0;
    this.waitForCue(now);
  }

  waitForCue(now) {
    this.phase = 'waiting';
    this.deadline = now + 550 + Math.floor(this.random() * 450);
  }

  cancel() {
    if (this.phase === 'waiting' || this.phase === 'cue') this.phase = 'interrupted';
  }

  advance(now) {
    if (now < this.deadline) return;
    if (this.phase === 'waiting') {
      this.phase = 'cue';
      this.onset = now;
      this.deadline = now + RESPONSE_MS;
      this.responded = false;
    } else if (this.phase === 'cue') {
      if (!this.responded) {
        if (this.deck[this.index] === 'go') this.omissions++;
        else this.correctHolds++;
      }
      this.index++;
      if (this.index === this.deck.length) this.phase = 'finished';
      else this.waitForCue(now);
    }
  }

  respond(now) {
    if (this.phase !== 'cue' || this.responded || now < this.onset || now >= this.deadline) return false;
    this.responded = true;
    if (this.deck[this.index] === 'go') this.latencies.push(now - this.onset);
    else this.falseStarts++;
    return true;
  }

  result(runId) {
    if (this.phase !== 'finished') throw new Error('Finish all six signals before exporting.');
    const times = [...this.latencies].sort((a, b) => a - b);
    const mid = Math.floor(times.length / 2);
    const median = times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
    return {
      drillId: 'signal-watch', version: 1, runId,
      hits: times.length, omissions: this.omissions, falseStarts: this.falseStarts,
      correctHolds: this.correctHolds, medianLatencyMs: times.length ? Math.round(median) : null
    };
  }
}
