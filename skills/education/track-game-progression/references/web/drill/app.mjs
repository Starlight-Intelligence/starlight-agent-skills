import {SignalWatch, TRIAL_COUNT} from './drill.mjs';
import {makeDrillResult, packet} from '../journal.mjs';

const quest = new SignalWatch();
const element = id => document.getElementById(id);
const start = element('start');
const respond = element('respond');
const restart = element('restart');
let timer = null;
let entry = null;

function stopClock() {
  clearTimeout(timer);
  timer = null;
}

function showField(text, glyph, position) {
  element('cue').textContent = text;
  element('glyph').dataset.cue = glyph;
  element('position').textContent = position;
}

function draw() {
  const status = 'Signal ' + (quest.index + 1) + ' of ' + TRIAL_COUNT;
  if (quest.phase === 'waiting') showField('Wait for the signal', 'waiting', status);
  if (quest.phase === 'cue') {
    const go = quest.deck[quest.index] === 'go';
    showField((go ? 'Go' : 'Hold') + (quest.responded ? ' · response recorded' : ''), go ? 'go' : 'hold', status);
  }
}

function interrupt() {
  if (quest.phase !== 'cue' && quest.phase !== 'waiting') return;
  stopClock();
  quest.cancel();
  showField('Run interrupted', 'interrupted', 'Unfinished');
  respond.hidden = restart.hidden = true;
  start.textContent = 'Start a new run';
  start.hidden = false;
}

function finish() {
  entry = makeDrillResult(quest.result(crypto.randomUUID()));
  showField('Quest complete', 'finished', '6 of 6');
  respond.hidden = restart.hidden = true;
  start.hidden = false;
  start.textContent = 'Start another run';
  element('results').hidden = false;
  for (const [id, value] of [['hits', entry.hits], ['omissions', entry.omissions], ['false-starts', entry.falseStarts], ['holds', entry.correctHolds]]) {
    element(id).textContent = value + ' / 3';
  }
  element('latency').textContent = entry.medianLatencyMs === null ? 'No Go hits' : entry.medianLatencyMs + ' ms';
  element('next-action').textContent = entry.falseStarts ? 'Next run, name the shape before responding.' :
    entry.omissions ? 'Next run, keep the response control under your finger and watch for the ring.' :
    'For your next practice note, choose a replay moment where you waited for a cue.';
  element('results-title').focus();
}

function schedule() {
  stopClock();
  if (document.hidden) return interrupt();
  const delay = Math.max(0, quest.deadline - performance.now());
  timer = setTimeout(() => {
    timer = null;
    if (document.hidden) return interrupt();
    quest.advance(performance.now());
    if (quest.phase === 'finished') return finish();
    draw();
    schedule();
  }, Math.ceil(delay));
}

function begin() {
  if (document.hidden) return;
  stopClock();
  entry = null;
  element('results').hidden = true;
  quest.start(performance.now());
  start.hidden = true;
  respond.hidden = restart.hidden = false;
  respond.focus();
  draw();
  schedule();
}

function submitResponse() {
  if (document.hidden) return interrupt();
  if (quest.respond(performance.now())) draw();
}

start.disabled = false;
start.addEventListener('click', begin);
restart.addEventListener('click', begin);
respond.addEventListener('click', submitResponse);
document.addEventListener('keydown', event => {
  if (quest.phase !== 'waiting' && quest.phase !== 'cue') return;
  const space = event.code === 'Space' || event.key === ' ';
  const enter = event.key === 'Enter' && event.target === respond;
  if (!space && !enter) return;
  if (event.target instanceof Element && event.target.closest('a,button') && event.target !== respond) return;
  event.preventDefault();
  if (!event.repeat) submitResponse();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); });
window.addEventListener('pagehide', interrupt);

element('download').addEventListener('click', () => {
  if (!entry) return;
  const blob = new Blob([JSON.stringify(packet([entry]), null, 2)], {type: 'application/json'});
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = 'signal-watch-' + entry.runId + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 0);
});
