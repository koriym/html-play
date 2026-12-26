// 音の国の曲。自作の旋律(C 長調)。通った場所まで楽器が増える

const ZONE = { first: 0, staff: 1, piano: 2, strings: 3, brass: 4, drum: 5, hall: 6, wood: 7, podium: 8 };
// l-oto.js の zone と同じ区切り
const zone = (b) => {
  if (b.x >= 45 && b.z < 37) return 'podium';
  if (b.x >= 37.5 || b.z >= 35) return 'wood';
  if (b.z >= 30.8 && b.x >= 30.8) return 'wood';
  if (b.z >= 24 && b.x >= 30.8) return 'hall';
  if (b.x >= 30.8 && b.z >= 18.5) return 'drum';
  if (b.x >= 21.9 && b.z >= 14.6 || b.x >= 21.9 && b.x < 26.2 && b.z >= 10.8) return 'brass';
  if (b.x >= 14.9 && b.z >= 10.8) return 'strings';
  if (b.x >= 11.8 && b.z >= 3.9) return 'piano';
  if (b.x >= 4) return 'staff';
  return 'first';
};

// 各パートの 5 番目は、加わり始める場所の番号
const layers = {
  lead: [['celesta', 0, 0.6, '', 0], ['piano', 0, 0.75, '', 2], ['violins', 0, 0.5, '', 6], ['xylophone', 0, 0.55, '', 7], ['trumpet', -12, 0.4, '', 8]],
  counter: [['clarinet', 0, 0.5, '', 3], ['horn', 0, 0.55, '', 4], ['flute', 12, 0.35, '', 6]],
  bass: [['pizz', 0, 0.8, '', 1], ['cellos', 0, 0.6, '', 3], ['trombone', 0, 0.4, '', 4]],
  grid: [
    ['harp', '1...3...', 0.45, 0, 1], ['piano', '.3.5.3.5', 0.3, -12, 2], ['violins', ',-------', 0.32, 0, 3], ['harp', '12345432', 0.28, 0, 3],
    ['trumpet', '..,...,.', 0.3, 0, 4], ['timpani', 'o.....f.', 0.5, 0, 5], ['drum', 'x...x...', 0.45, 0, 5],
    ['glock', '1...5...', 0.3, 0, 6], ['wood', '..x...x.', 0.5, 0, 7], ['triangle', '....x...', 0.4, 0, 7], ['snare', 'x.,,x.,,', 0.3, 0, 8],
  ],
};
const seg = (s) => ({ s, lead: [...layers.lead], counter: [...layers.counter], bass: [...layers.bass], grid: [...layers.grid] });
const form = ['A', 'B', 'C', 'A', 'B'].map(seg);

let level = -1;
const full = [];
// compile が名前を書き換えたあとの並びを覚えておき、場所の番号で絞る
const orchestrate = (n) => {
  if (n === level) return;
  level = n;
  if (!full.length) for (const s of form) full.push({ lead: s.lead, counter: s.counter, bass: s.bass, grid: s.grid });
  form.forEach((s, i) => { for (const k of ['lead', 'counter', 'bass', 'grid']) s[k] = full[i][k].filter((e) => e[4] <= n); });
};

// 効果音は、その時の和音の音だけを使い、8 分音符の目にそろえる
const at = (s) => {
  const q = s.suite, now = s.ac.currentTime + 0.01, step = q.unit * 6;
  return q.t - Math.max(0, Math.floor((q.t - now) / step)) * step;
};
const note = (s, lo, i) => {
  const tones = s.suite.chordNow?.tones || [0, 4, 7];
  for (let m = lo, k = i; ; m++) if (tones.includes(m % 12) && !k--) return m;
};
const own = (name) => (['piano', 'xylophone', 'choir'].includes(name) ? `${name}@oto` : name);
const play = (s, name, m, t, len, v) => s.suite.play(own(name), m, t, len, v);
const run = (s, name, lo, t, n, gap, len, v) => { for (let i = 0; i < n; i++) play(s, name, note(s, lo, i), t + i * gap, len, v * (0.75 + 0.25 * i / n)); };
const live = (fn) => (s, t, v) => { if (s.suite?.unit) fn(s, at(s), v); };

// 場所ごとの楽器と音域
const VOICE = { first: ['celesta', 72], staff: ['celesta', 72], piano: ['piano', 72], strings: ['harp', 67], brass: ['horn', 55], drum: ['box', 72], hall: ['glock', 84], wood: ['xylophone', 72], podium: ['flute', 72] };
const WALK = [0, 1, 2, 3, 2, 1];
let step = 0, zoneNow = 'first';
// 速ければ細かい音、ゆっくりなら長い音
const roll = (where) => live((s, t, v) => {
  const [name, lo] = VOICE[where], u = s.suite.unit;
  zoneNow = where;
  if (v > 3.4) for (let i = 0; i < 3; i++) play(s, name, note(s, lo, WALK[step++ % 6]), t + i * u * 3, u * 3, 0.42);
  else if (v > 1.8) play(s, name, note(s, lo, WALK[step++ % 6]), t, u * 8, 0.45);
  else play(s, name, note(s, lo, WALK[step++ % 6]), t, u * 24, 0.38);
});
const wake = (where) => live((s, t) => {
  const [name, lo] = VOICE[where], u = s.suite.unit;
  zoneNow = where;
  run(s, name, lo - 5, t, 5, u * 3, u * 12, 0.75);
  if (where === 'drum') { play(s, 'timpani', note(s, 40, 0), t, u * 12, 0.8); play(s, 'cymbal', 0, t + u * 12, 1.5, 0.35); }
  if (where === 'brass') run(s, 'trumpet', 60, t + u * 12, 3, u * 4, u * 8, 0.55);
});

const sounds = {
  'ding:key': live((s, t, v) => { const k = Math.round(v); play(s, 'piano', note(s, 60, 7 - k), s.ac.currentTime + 0.01, s.suite.unit * 24, 1); }),
  bump: live((s, t) => { play(s, 'glock', note(s, 79, 1), s.ac.currentTime + 0.01, 0.8, 0.8); play(s, 'pizz', note(s, 55, 0), t, 0.5, 0.7); }),
  jelly: live((s, t) => run(s, 'harp', 48, s.ac.currentTime + 0.01, 7, 0.035, 1.4, 0.8)),
  sink: live((s, t) => play(s, 'harp', note(s, 48, step++ % 4), t, 1.2, 0.55)),
  strike: live((s) => {
    const t = s.ac.currentTime + 0.01, u = s.suite.unit;
    play(s, 'timpani', note(s, 40, 0), t, 1.5, 1.2); play(s, 'drum', 0, t, 1, 1.2); play(s, 'cymbal', 0, t + u * 6, 2.5, 0.6);
    run(s, 'harp', 55, t + u * 2, 14, u * 1.5, 1.2, 0.7);
    for (let i = 0; i < 3; i++) play(s, 'horn', note(s, 55, i), t + u * 6, u * 30, 0.55);
  }),
  swing: live((s, t) => run(s, 'clarinet', 67, t, 4, s.suite.unit * 3, s.suite.unit * 6, 0.6)),
  ride: live((s, t) => run(s, 'harp', 48, t, 10, s.suite.unit * 3, 1.4, 0.55)),
  ding: live((s, t) => play(s, 'triangle', 0, t, 1.5, 0.6)),
  hit: (s, t, v) => {
    const k = Math.min(v / 9, 1);
    s.burst(t, 0.08, 0.35 * k, 1400);
    if (s.suite?.unit && k > 0.25) play(s, 'pizz', note(s, 40, 0), t, 0.4, k);
  },
  check: live((s, t) => run(s, 'celesta', 79, t, 3, s.suite.unit * 4, s.suite.unit * 12, 0.7)),
  goal: live((s) => {
    const t = s.ac.currentTime + 0.02;
    play(s, 'cymbal', 0, t, 3, 0.7); run(s, 'glock', 72, t, 8, 0.07, 1.2, 0.6); run(s, 'harp', 48, t, 14, 0.045, 1.6, 0.6);
  }),
};
for (const where of Object.keys(ZONE)) { sounds[`tick:${where}`] = roll(where); sounds[`float:${where}`] = wake(where); }

export default {
  score: {
    main: `
key: C
meter: 48
bpm: 100

[A.lead]
G4/12 C5/12 E5/24 | A5/12 E5/12 C5/24 | A4/12 C5/12 F5/12 A5/12 | G5/36 D5/12 |
E5/12 G5/12 C6/24 | B5/12 G5/12 E5/24 | F5/12 A5/12 C6/12 A5/12 | D5/36 G4/12 |
[A.counter]
E4/48 | C4/48 | A3/24 C4/24 | B3/48 | G4/48 | G4/48 | A4/24 F4/24 | B3/24 F4/24 |
[A.bass]
C3/24 G2/24 | A2/24 E3/24 | F2/24 C3/24 | G2/24 D3/24 | C3/24 G3/24 | E3/24 B2/24 | F2/24 A2/24 | G2/24 B2/24 |
[A.chords]
C/48 | Am/48 | F/48 | G/48 | C/48 | Em/48 | F/48 | G7/48 |

[B.lead]
C6/24 A5/12 F5/12 | B5/24 G5/12 D5/12 | G5/24 B5/12 E5/12 | C6/36 A5/12 |
D5/12 F5/12 A5/12 C6/12 | B5/24 D6/24 | C6/48 | G5/12 F5/12 D5/12 B4/12 |
[B.counter]
A4/48 | B4/48 | B4/48 | E4/48 | F4/48 | F4/48 | G4/48 | D4/48 |
[B.bass]
F2/24 C3/24 | G2/24 D3/24 | E2/24 B2/24 | A2/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 | G2/24 B2/24 |
[B.chords]
F/48 | G/48 | Em/48 | Am/48 | Dm7/48 | G7/48 | C/48 | G7/48 |

[C.lead]
E5/24 A5/24 | F5/24 C6/24 | E6/24 C6/12 G5/12 | D6/36 B5/12 |
C6/24 E6/24 | D6/12 A5/12 F5/24 | G5/24 B5/24 | D6/24 r/12 G4/12 |
[C.counter]
C4/48 | A3/48 | G4/48 | B3/48 | E4/48 | F4/48 | D4/48 | F4/48 |
[C.bass]
A2/24 E3/24 | F2/24 C3/24 | C3/24 G2/24 | G2/24 D3/24 | A2/24 C3/24 | D3/24 A2/24 | G2/24 B2/24 | G2/24 D3/24 |
[C.chords]
Am/48 | F/48 | C/48 | G/48 | Am/48 | Dm/48 | G/48 | G7/48 |
`,
    win: `
key: C
meter: 48
bpm: 100

[W.lead]
C5/6 E5/6 G5/6 C6/6 E6/24 | F6/24 C6/12 A5/12 | D6/24 B5/12 D6/12 | E6/48 |
C6/12 E6/12 G6/24 | A6/24 F6/24 | D6/12 E6/12 F6/12 D6/12 | C6/48 |
[W.counter]
G4/48 | A4/48 | B4/48 | C5/48 | G4/48 | C5/48 | B4/48 | G4/48 |
[W.bass]
C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 | C3/48 | A2/24 E3/24 | F2/48 | G2/48 | C3/48 |
[W.chords]
C/48 | F/48 | G/48 | C/48 | Am/48 | F/48 | G7/48 | C/48 |

[T.lead]
E5/24 G5/24 | C6/48 | A5/24 F5/24 | G5/48 |
[T.chords]
C/48 | C/48 | F/48 | C/48 |
`,
  },
  plan: {
    main: { form },
    win: {
      fresh: true, last: true, loop: 1,
      form: [
        { s: 'W', lead: [['trumpet', -12, 0.65], ['violins', 0, 0.75], ['glock', 0, 0.45], ['flute', 0, 0.45]], counter: [['horn', 0, 0.6], ['choir', 0, 0.5]], bass: [['cellos', 0, 0.7], ['trombone', 0, 0.55]], grid: [['harp', '12345678', 0.35], ['violins', ',---,---', 0.3], ['choir', 'x-------', 0.35], ['timpani', 'o...o.f.', 0.55], ['cymbal', 'x.......|........', 0.5], ['snare', 'x.,,x.,,', 0.3], ['piano', '.5.3.5.3', 0.3, -12]] },
        { s: 'T', lead: [['celesta', 0, 0.55], ['violins', -12, 0.35]], grid: [['harp', '1.3.5.8.', 0.4], ['choir', ',-------', 0.25], ['triangle', '....x...|........|........|........', 0.5]] },
      ],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') { orchestrate(2); return 'main'; }
    if (mode !== 'play') return null;
    const here = ZONE[zone(ball)];
    // 出だしに戻ったら、最初の一音から
    orchestrate(here === 0 && ball.y > 11.5 ? 0 : Math.max(level < 0 || ball.y > 11.5 ? here : level, here));
    return 'main';
  },
  band: {
    piano: { short: { lo: 36, hi: 96, sec: 2.2, tap: 0.1, parts: [[1, 1, 1.8], [2, 0.5, 1.1], [3, 0.25, 0.6], [4, 0.15, 0.4], [5, 0.08, 0.25]] }, seat: [-0.2, 0.55, 0.35], centre: 67 },
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
  },
  world: { space: 0.4 },
  bridge: false,
  sounds,
};
