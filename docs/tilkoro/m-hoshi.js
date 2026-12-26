// 小さな星めぐりの曲。どの星の旋律も同じ和音の進みに乗るので、終わりで全部重ねられる
const CHORDS = 'C/48 | G/48 | Am/48 | F/48 | C/48 | G/48 | F/24 G/24 | C/48 |';
const BASS = 'C3/24 G2/24 | G2/24 D3/24 | A2/24 E3/24 | F2/24 C3/24 | C3/24 E3/24 | G2/24 B2/24 | F2/24 G2/24 | C3/48 |';
const TUNE = {
  day: 'E5/12 G5/12 C6/24 | B5/12 A5/12 G5/24 | C6/12 B5/12 A5/12 E5/12 | F5/12 G5/12 A5/24 | G5/12 E5/12 C5/12 E5/12 | D5/12 G5/12 B5/24 | A5/12 F5/12 B5/12 D6/12 | C6/36 r/12 |',
  flower: 'G5/6 E5/6 C5/12 E5/6 G5/6 E5/12 | D5/6 B4/6 G4/12 B4/6 D5/6 B4/12 | C5/6 E5/6 A5/12 G5/12 E5/12 | F5/18 E5/6 C5/24 | E5/6 G5/6 C6/12 G5/6 E5/6 G5/12 | D5/6 G5/6 B5/12 G5/12 D5/12 | C5/12 F5/12 D5/12 G5/12 | E5/24 C5/12 r/12 |',
  rain: 'C5/6 E5/6 G5/6 C6/6 r/24 | B4/6 D5/6 G5/6 B5/6 r/24 | A4/6 C5/6 E5/6 A5/6 C6/24 | A4/6 C5/6 F5/6 A5/6 r/24 | C5/6 E5/6 G5/6 C6/6 E6/24 | B4/6 D5/6 G5/6 B5/6 D6/24 | A5/12 C6/12 B5/12 D6/12 | E6/48 |',
  letter: 'G4/36 C5/12 | B4/24 D5/24 | E5/36 D5/12 | C5/24 A4/24 | G4/12 C5/12 E5/24 | D5/36 B4/12 | C5/24 B4/24 | C5/48 |',
  band: 'C5/12 C5/6 C5/6 E5/12 G5/12 | D5/12 D5/6 D5/6 G5/24 | E5/12 C5/12 A5/24 | A5/6 G5/6 F5/12 A5/24 | G5/12 C6/12 G5/12 E5/12 | D5/12 G5/12 D5/24 | F5/12 A5/12 G5/12 B5/12 | C6/48 |',
};

// 星ごとの調へ移す
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const move = (text, by) => text.replace(/([A-G][#b]?)(\d)?(?=[m/\d])/g, (_, n, oct) => {
  const i = NAMES.indexOf(n) + by;
  return NAMES[(i + 120) % 12] + (oct === undefined ? '' : +oct + Math.floor(i / 12));
});
const sheet = (by, bpm, voices) => `
key: ${move('C/', by).slice(0, -1)}
meter: 48
bpm: ${bpm}

` + Object.entries(voices).map(([name, text]) => `[A.${name}]\n${name === 'chords' ? text.replace(/([A-G][#b]?)(?=m?\/)/g, (n) => NAMES[(NAMES.indexOf(n) + by + 120) % 12]) : move(text, by)}\n`).join('');
const planet = (tune, by, bpm) => sheet(by, bpm, { lead: TUNE[tune], bass: BASS, chords: CHORDS });
const all = (bpm) => sheet(0, bpm, { lead: TUNE.day, counter: TUNE.flower, rain: TUNE.rain, letter: TUNE.letter, march: TUNE.band, bass: BASS, chords: CHORDS });

// 一人楽団の星。さわった楽器の数だけ重なる
const layers = (n) => {
  const s = { s: 'A', grid: [['pizz', 'o...f...', 0.8], ['celesta', '..5...3.', 0.55], ['violins', '-------.', 0.22]] };
  if (n >= 1) s.grid.push(['drum', 'x...x.x.', 0.6], ['snare', '..x...x,', 0.35]);
  if (n >= 2) s.bass = [['cellos', 0, 0.75]];
  if (n >= 3) s.grid.push(['harp', '13531353', 0.45]);
  if (n >= 4) s.lead = [['horn', -12, 0.75]];
  if (n >= 5) s.lead = [...s.lead, ['glock', 12, 0.45]];
  if (n >= 6) { s.lead = [...s.lead, ['trumpet', 0, 0.6], ['flute', 12, 0.4]]; s.grid.push(['violins', '-------.', 0.35], ['cymbal', 'x.......|........', 0.3]); }
  return { score: 'band', form: [s] };
};
const band = {};
for (let n = 0; n <= 6; n++) band[`band${n}`] = layers(n);

// 検査では星の番号が無いので、場所から決める
const PLACE = [[0, 0, 0], [6, 3, -20], [-15, 5, -24], [-19, 19, -40], [1, 21, -48], [-16, 25, -62]];
const nearest = (b) => {
  let at = 0, best = 1e9;
  PLACE.forEach((c, i) => { const d = Math.hypot(b.x - c[0], b.y - c[1], b.z - c[2]); if (d < best) { best = d; at = i; } });
  return at;
};
const SONGS = ['day', 'flower', 'rain', 'letter'];

const phrase = (s, t, voice, notes, step, sec, vol) => notes.forEach((f, i) => s.voice(voice, f, t + i * step, sec, vol));
const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
const sounds = {
  'ding:noon': (s, t) => phrase(s, t, 'box', [784, 1047], 0.14, 1, 0.5),
  'ding:dusk': (s, t) => phrase(s, t, 'box', [880, 659], 0.16, 1.2, 0.5),
  'ding:night': (s, t) => phrase(s, t, 'glass', [659, 523, 392], 0.2, 1.6, 0.45),
  'ding:letter': (s, t) => phrase(s, t, 'harp', [392, 523, 659, 784, 1047], 0.09, 1.4, 0.6),
  'ding:star': (s, t) => phrase(s, t, 'glass', [1047, 1319, 1568, 2093], 0.12, 1.8, 0.35),
  'spring:comet': (s, t) => { s.tone(262, t, 0.9, 0.18, 'triangle', 1047); s.burst(t, 0.8, 0.25, 2400); },
  'float:seed': (s, t) => phrase(s, t, 'harp', [523, 659, 784, 988, 1175], 0.16, 1.2, 0.4),
  'spring:spout': (s, t) => { s.burst(t, 1.2, 0.35, 1600); s.tone(196, t, 1.1, 0.14, 'sine', 784); },
  'float:plane': (s, t) => { s.burst(t, 0.9, 0.2, 3600); phrase(s, t + 0.1, 'flute', [587, 784, 880], 0.18, 0.7, 0.4); },
  'spring:comet2': (s, t) => { s.tone(330, t, 1.4, 0.16, 'triangle', 1319); phrase(s, t, 'glass', [784, 988, 1175, 1568, 1976], 0.22, 1.5, 0.3); },
  'splash:puddle': (s, t) => { s.burst(t, 0.25, 0.3, 2200); s.tone(420, t, 0.2, 0.18, 'sine', 1100); },
  'sink:paper': (s, t, v) => s.burst(t, 0.18, 0.12 + Math.min(v, 5) * 0.03, 5200),
  'bump:drum': (s, t) => [0, 0.18, 0.27, 0.36].forEach((d) => { s.tone(120, t + d, 0.18, 0.5, 'sine', 55); s.burst(t + d, 0.06, 0.2, 900); }),
  'bump:cello': (s, t) => phrase(s, t, 'deep', [131, 196, 262], 0.16, 0.9, 0.55),
  'bump:harp': (s, t) => phrase(s, t, 'harp', [262, 330, 392, 523, 659, 784], 0.06, 1, 0.5),
  'bump:horn': (s, t) => { s.tone(262, t, 0.55, 0.14, 'sawtooth'); s.tone(392, t + 0.2, 0.55, 0.14, 'sawtooth'); },
  'bump:bell': (s, t) => phrase(s, t, 'glass', [1047, 1319, 1568], 0.14, 1.6, 0.4),
  'bump:flute': (s, t) => phrase(s, t, 'flute', [784, 880, 1047, 1319], 0.12, 0.6, 0.5),
  clack: (s, t, v) => s.tone(330, t, 0.08, Math.min(v / 8, 1) * 0.25, 'triangle', 180),
};
// 花は咲くほど高く、雨は昇るほど高く鳴る
for (let i = 0; i < 8; i++) sounds[`ding:bud${i}`] = (s, t) => s.voice('harp', PENTA[i], t, 0.5, 0.3);
for (let i = 1; i <= 4; i++) sounds[`ding:drop${i}`] = (s, t) => phrase(s, t, 'glass', PENTA.slice(i - 1, i + 3), 0.09, 1, 0.35);
for (let i = 0; i < 5; i++) sounds[`ding:done${i}`] = (s, t) => phrase(s, t, 'box', [523, 659, 784, 1047, 1319].map((f) => f * 2 ** (i / 12)), 0.1, 1.2, 0.5);

export default {
  score: {
    day: planet('day', 0, 96),
    flower: planet('flower', 7 - 12, 112),
    rain: planet('rain', 2, 92),
    letter: planet('letter', 8 - 12, 82),
    band: sheet(0, 108, { lead: TUNE.band, bass: BASS, chords: CHORDS }),
    home: sheet(0, 96, { lead: TUNE.day, counter: TUNE.flower, letter: TUNE.letter, bass: BASS, chords: CHORDS }),
    win: all(104),
  },
  plan: {
    day: { loop: 0, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.4]] },
    ] },
    flower: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.85, 's']], bass: [['pizz', 0, 0.7]], grid: [['celesta', '.3.5.3.5', 0.45], ['triangle', '....x...', 0.35]] },
      { s: 'A', lead: [['flute', 12, 0.6, 's'], ['violins', 0, 0.55]], bass: [['bassoon', 0, 0.6, 's']], grid: [['pizz', '..x...x.', 0.45], ['tambourine', '..x...x.', 0.25]] },
    ] },
    rain: { form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345432', 0.4]] },
      { s: 'A', lead: [['box', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['glock', '5...3...', 0.25], ['harp', '12345678', 0.4]] },
    ] },
    letter: { form: [
      { s: 'A', lead: [['oboe', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['clarinet', -12, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['horn', 'x---x---', 0.25], ['harp', '1.3.5.3.', 0.4]] },
    ] },
    ...band,
    home: { form: [
      { s: 'A', lead: [['violins', 0, 0.6]], counter: [['clarinet', 0, 0.45]], letter: [['horn', -12, 0.45]], bass: [['pizz', 0, 0.55]], grid: [['harp', '13531353', 0.4]] },
    ] },
    win: { fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.6], ['trumpet', -12, 0.4]], counter: [['flute', 0, 0.45]], rain: [['celesta', 0, 0.45]], letter: [['horn', -12, 0.5]], march: [['clarinet', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13531353', 0.35], ['timpani', 'o.......', 0.45], ['triangle', 'x...x...', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause' || mode === 'over') return null;
    if (mode !== 'play') return 'day';
    const at = ball.planet ?? nearest(ball);
    if (at >= 5 || ball.mode === 'end' || (at === 4 && ball.mode === 'fly')) return 'home';
    return at === 4 ? `band${Math.min(6, ball.playing || 0)}` : SONGS[at];
  },
  sounds,
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'harp', hold: [['violins', 0.14]], swell: 'swell' },
};
