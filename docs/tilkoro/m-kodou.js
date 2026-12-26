// 鼓動の曲。旋律も編曲もすべて自作。1小節 = 面の1拍動になる速さにしてある
const finger = `
key: D
meter: 48
bpm: 128

[A.lead]
F#5/12 A5/12 D6/24 | C#6/12 A5/12 B5/24 | G5/12 B5/12 A5/12 F#5/12 | E5/36 r/12 |
F#5/12 A5/12 D6/24 | E6/12 D6/12 B5/24 | A5/12 F#5/12 E5/12 F#5/12 | D5/36 r/12 |
[A.bass]
D3/24 A3/24 | A2/24 G2/24 | G2/24 D3/24 | A2/24 E3/24 |
D3/24 A3/24 | G2/24 D3/24 | A2/24 A2/24 | D3/24 D3/24 |
[A.chords]
D/48 | A/24 G/24 | G/24 D/24 | Asus4/24 A/24 |
D/48 | G/48 | D/24 A7/24 | D/48 |

[B.lead]
B5/18 A5/6 G5/12 B5/12 | A5/18 F#5/6 D5/24 | E5/12 F#5/12 G5/12 B5/12 | A5/48 |
B5/18 C#6/6 D6/12 B5/12 | A5/18 B5/6 F#5/24 | G5/12 F#5/12 E5/12 C#5/12 | D5/48 |
[B.bass]
G2/24 D3/24 | D3/24 A2/24 | E3/24 B2/24 | A2/24 E3/24 |
G2/24 D3/24 | F#3/24 D3/24 | E3/24 A2/24 | D3/48 |
[B.chords]
G/48 | D/48 | Em/48 | A/48 |
G/48 | Bm/48 | Em/24 A7/24 | D/48 |
`;
// 大きな流れ。夢の草原でも、ゆっくり思い出す
const current = `
key: G
meter: 48
bpm: 128

[A.lead]
D5/12 G5/12 B5/18 A5/6 | G5/12 B5/12 D6/24 | E6/12 D6/12 B5/12 G5/12 | A5/36 r/12 |
D5/12 G5/12 B5/18 A5/6 | C6/12 B5/12 A5/24 | B5/12 G5/12 F#5/12 A5/12 | G5/36 r/12 |
[A.counter]
B4/48 | D5/48 | C5/24 E5/24 | F#5/48 |
B4/48 | E5/48 | D5/24 C5/24 | B4/48 |
[A.bass]
G2/12 D3/12 G3/12 D3/12 | G2/12 D3/12 G3/12 D3/12 | C3/12 G3/12 C3/12 G3/12 | D3/12 A3/12 D3/12 A3/12 |
G2/12 D3/12 G3/12 D3/12 | A2/12 E3/12 C3/12 E3/12 | D3/12 G3/12 D3/12 A3/12 | G2/24 G3/24 |
[A.chords]
G/48 | G/48 | C/48 | D/48 |
G/48 | Am/48 | G/24 D7/24 | G/48 |

[B.lead]
E6/24 D6/12 C6/12 | B5/24 D6/24 | C6/12 B5/12 A5/12 G5/12 | F#5/12 A5/12 D6/24 |
E6/24 G6/12 E6/12 | D6/24 B5/24 | A5/12 B5/12 C6/12 A5/12 | G5/48 |
[B.counter]
G5/48 | G5/48 | E5/48 | D5/48 |
G5/48 | G5/48 | E5/24 F#5/24 | D5/48 |
[B.bass]
C3/24 G3/24 | G2/24 D3/24 | A2/24 E3/24 | D3/24 A2/24 |
C3/24 G3/24 | B2/24 D3/24 | C3/24 D3/24 | G2/48 |
[B.chords]
C/48 | G/48 | Am/48 | D/48 |
C/48 | G/48 | Am/24 D7/24 | G/48 |
`;
const heart = `
key: F
meter: 48
bpm: 120

[A.lead]
C5/24 F5/24 | A5/36 G5/12 | F5/24 D5/24 | E5/48 |
C5/24 F5/24 | A5/24 C6/24 | Bb5/12 A5/12 G5/12 E5/12 | F5/48 |
[A.counter]
A4/48 | C5/48 | Bb4/48 | G4/48 |
A4/48 | F5/48 | D5/24 C5/24 | A4/48 |
[A.bass]
F2/12 F2/12 r/24 | F2/12 F2/12 r/24 | Bb2/12 Bb2/12 r/24 | C3/12 C3/12 r/24 |
F2/12 F2/12 r/24 | D3/12 D3/12 r/24 | G2/12 G2/12 C3/24 | F2/12 F2/12 r/24 |
[A.chords]
F/48 | F/48 | Bb/48 | C/48 |
F/48 | Dm/48 | Gm/24 C7/24 | F/48 |

[B.lead]
D6/24 C6/12 A5/12 | Bb5/36 D6/12 | C6/24 A5/24 | G5/48 |
F5/12 G5/12 A5/12 Bb5/12 | C6/36 F6/12 | E6/24 C6/24 | F6/48 |
[B.counter]
F5/48 | D5/48 | E5/48 | C5/48 |
D5/48 | F5/48 | G5/48 | A5/48 |
[B.bass]
Bb2/12 Bb2/12 r/24 | G2/12 G2/12 r/24 | A2/12 A2/12 r/24 | C3/12 C3/12 r/24 |
D3/12 D3/12 r/24 | F2/12 F2/12 r/24 | C3/12 C3/12 r/24 | F2/12 F2/12 r/24 |
[B.chords]
Bb/48 | Gm/48 | Am/48 | C/48 |
Dm/48 | F/48 | C7/48 | F/48 |
`;
// 息の歌。上がって下りる
const lung = `
key: E
meter: 48
bpm: 96

[A.lead]
B4/12 E5/12 G#5/24 | B5/36 r/12 | A5/12 G#5/12 F#5/12 E5/12 | F#5/36 r/12 |
B4/12 E5/12 G#5/24 | C#6/36 B5/12 | A5/12 F#5/12 G#5/12 D#5/12 | E5/36 r/12 |
[A.bass]
E3/48 | E3/48 | A2/48 | B2/48 |
E3/48 | C#3/48 | A2/24 B2/24 | E3/48 |
[A.chords]
Emaj7/48 | E6/48 | Amaj7/48 | Bsus4/48 |
Emaj7/48 | C#m7/48 | Amaj7/24 B7/24 | E/48 |

[B.lead]
C#6/24 G#5/24 | B5/36 G#5/12 | A5/24 C#6/24 | B5/48 |
E6/24 D#6/12 B5/12 | C#6/36 G#5/12 | A5/12 B5/12 C#6/12 D#6/12 | E6/48 |
[B.bass]
C#3/48 | G#2/48 | A2/48 | B2/48 |
E3/48 | C#3/48 | A2/24 B2/24 | E3/48 |
[B.chords]
C#m/48 | G#m/48 | Amaj7/48 | Bsus4/48 |
E/48 | C#m7/48 | Amaj7/24 B7/24 | Emaj7/48 |
`;
const nerve = `
key: Bm
meter: 48
bpm: 108

[A.lead]
F#5/6 r/6 B5/6 r/6 D6/12 C#6/12 | B5/6 r/6 F#5/6 r/6 A5/24 | G5/6 r/6 B5/6 r/6 E6/12 D6/12 | C#6/36 r/12 |
F#5/6 r/6 B5/6 r/6 D6/12 E6/12 | F#6/12 D6/12 B5/24 | G5/12 B5/12 A#5/12 C#6/12 | B5/36 r/12 |
[A.bass]
B2/12 B3/12 B2/12 B3/12 | F#2/12 F#3/12 F#2/12 F#3/12 | G2/12 G3/12 E2/12 E3/12 | F#2/12 F#3/12 F#2/12 F#3/12 |
B2/12 B3/12 B2/12 B3/12 | D3/12 D4/12 B2/12 B3/12 | E3/24 F#3/24 | B2/48 |
[A.chords]
Bm/48 | F#m/48 | G/24 Em/24 | F#/48 |
Bm/48 | D/24 Bm/24 | Em/24 F#7/24 | Bm/48 |

[B.lead]
D6/18 B5/6 G5/24 | A5/18 F#5/6 D6/24 | E6/18 B5/6 G5/12 B5/12 | A#5/48 |
D6/18 E6/6 F#6/24 | E6/18 D6/6 B5/24 | C#6/12 B5/12 A#5/12 F#5/12 | B5/48 |
[B.bass]
G2/48 | D3/48 | E3/48 | F#3/48 |
G2/48 | E3/48 | F#2/48 | B2/48 |
[B.chords]
G/48 | D/48 | Em/48 | F#/48 |
Gmaj7/48 | Em7/48 | F#7/48 | Bm/48 |
`;
// 記憶の図書館
const brain = `
key: Am
meter: 48
bpm: 84

[A.lead]
E5/12 A5/12 C6/12 B5/12 | A5/24 E5/24 | F5/12 A5/12 D6/12 C6/12 | B5/48 |
C6/12 B5/12 A5/12 G#5/12 | A5/24 C6/24 | D6/12 C6/12 B5/12 G#5/12 | A5/48 |
[A.counter]
C5/48 | C5/48 | D5/48 | D5/48 |
E5/48 | E5/48 | F5/24 D5/24 | C5/48 |
[A.bass]
A2/24 E3/24 | A2/24 C3/24 | D3/24 F3/24 | G2/24 D3/24 |
A2/24 E3/24 | F2/24 C3/24 | D3/24 E3/24 | A2/48 |
[A.chords]
Am/48 | Am/48 | Dm/48 | G/48 |
Am/24 E/24 | F/48 | Dm/24 E7/24 | Am/48 |

[B.lead]
G5/12 C6/12 E6/24 | D6/12 B5/12 G5/24 | F5/12 A5/12 C6/24 | B5/36 G#5/12 |
C6/12 E6/12 A6/24 | G6/12 F6/12 D6/24 | E6/12 C6/12 B5/12 G#5/12 | A5/48 |
[B.counter]
E5/48 | D5/48 | C5/48 | E5/48 |
E5/48 | A5/48 | G#5/48 | E5/48 |
[B.bass]
C3/48 | G2/48 | F2/48 | E2/48 |
A2/48 | D3/48 | E3/48 | A2/48 |
[B.chords]
C/48 | G/48 | F/48 | E/48 |
Am/48 | Dm/48 | E7/48 | Am/48 |
`;
// 子守歌
const sleep = `
key: C
meter: 48
bpm: 60

[A.lead]
E5/24 G5/24 | E5/36 D5/12 | C5/24 E5/24 | D5/48 |
F5/24 A5/24 | G5/36 E5/12 | D5/24 B4/24 | C5/48 |
[A.bass]
C3/48 | A2/48 | F2/48 | G2/48 |
F2/48 | E2/48 | G2/48 | C3/48 |
[A.chords]
C/48 | Am/48 | F/48 | G/48 |
F/48 | Em/48 | G7/48 | C/48 |
`;
const lines = (s, bpm) => s.replace(/bpm: \d+/, `bpm: ${bpm}`);
export default {
  score: {
    finger, current, heart, lung, nerve, brain, sleep, dream: lines(current, 72),
    win: `
key: G
meter: 48
bpm: 108

[A.lead]
D5/6 G5/6 B5/6 D6/6 G6/24 | E6/12 D6/12 B5/24 | [G5 B5 D6 G6]/48 |
[A.bass]
G2/24 D3/24 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | C/24 D/24 | G/48 |
`,
  },
  plan: {
    finger: { form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['harp', '13531353', 0.45]] },
      { s: 'B', lead: [['oboe', 0, 0.7], ['glock', 12, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['triangle', 'x.......', 0.4]] },
      { s: 'A', lead: [['flute', 0, 0.8], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.45]] },
    ] },
    current: { form: [
      { s: 'A', lead: [['violins', 0, 0.8]], counter: [['horn', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '12345432', 0.4], ['snare', '..,...,.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.35]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13531353', 0.4], ['timpani', 'o...o...', 0.4]] },
      { s: 'A', lead: [['flute', 12, 0.45], ['clarinet', 0, 0.6]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['glock', '1...3...', 0.3], ['snare', '..,...,.', 0.35]] },
    ] },
    heart: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.8, 's']], grid: [['harp', '1.3.5.3.', 0.35], ['wadaiko', 'Xx......', 0.45]] },
      { s: 'B', lead: [['violins', 0, 0.7], ['horn', -12, 0.35]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.8, 's']], grid: [['harp', '12345432', 0.35], ['wadaiko', 'Xx......', 0.5]] },
    ] },
    lung: { form: [
      { s: 'A', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.5]], grid: [['choir', 'x-------', 0.35], ['harp', '1.2.3.4.', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['celesta', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['choir', 'x-------', 0.4], ['harp', '12345432', 0.3]] },
    ] },
    nerve: { form: [
      { s: 'A', lead: [['xylophone', 0, 0.6]], bass: [['synthbass', 0, 0.55, 's']], grid: [['hat', ',,x,,,x,', 0.5], ['pad', 'x-------', 0.3]] },
      { s: 'B', lead: [['clarinet', 0, 0.65], ['glock', 0, 0.3]], bass: [['synthbass', 0, 0.55]], grid: [['xylophone', '13531353', 0.25], ['pad', 'x-------', 0.35]] },
    ] },
    brain: { form: [
      { s: 'A', lead: [['box', 0, 0.8]], counter: [['bassoon', -12, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harpsichord', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['celesta', 0, 0.7], ['oboe', -12, 0.35]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harpsichord', '12345432', 0.3]] },
    ] },
    sleep: { form: [
      { s: 'A', lead: [['box', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['pad', 'x-------', 0.3], ['harp', '1.3.5...', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.45], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['choir', 'x-------', 0.3], ['harp', '1.3.5...', 0.3]] },
    ] },
    dream: { form: [
      { s: 'A', lead: [['box', 0, 0.75], ['violins', 0, 0.3]], counter: [['horn', 0, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.65], ['glock', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35], ['triangle', 'x.......', 0.4]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', 0, 0.75], ['trumpet', -12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.4], ['timpani', 'x...x...', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play' && mode !== 'pause') return 'finger';
    if (ball.vy < -6) return null;
    return globalThis.kodou.zoneOf(ball.x, ball.y, ball.z);
  },
  band: {
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 },
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
    synthbass: { long: { lo: 28, hi: 60, sec: 2, voices: 2, spread: 7, vib: 0, attack: 0.01, amp: (k, f) => 1 / k / (1 + (f / 500) ** 2) }, seat: [0, 0.6, 0.1], centre: 43, low: 33 },
    hat: { drum: { sec: 0.12, noise: [0.7, 0.06, 0.85, 1], parts: [] }, seat: [0.3, 0.14, 0.2] },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.6, 0.45] },
  },
  sounds: (() => {
    // ドックン。低い2打
    const thump = (k) => (s, t) => { s.tone(92, t, 0.16, 0.5 * k, 'sine', 48); s.tone(78, t + 0.17, 0.2, 0.36 * k, 'sine', 40); };
    return {
      tick: thump(0.55), 'tick:heart': thump(1), 'tick:current': thump(0.75), 'tick:lung': thump(0.45), 'tick:sleep': thump(0.4), 'tick:dream': thump(0.25),
      'ding:arm': (s, t) => [392, 523, 659].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.6, 0.5)),
      'strike:pump': (s, t) => { s.tone(110, t, 0.6, 0.6, 'sine', 40); s.tone(220, t, 1.4, 0.2, 'triangle', 1320); s.burst(t, 0.8, 0.25, 1800); },
      'ding:memory': (s, t, v) => [523, 659, 784].slice(0, v).forEach((f, i) => s.voice('box', f * 2, t + i * 0.1, 1, 0.8)),
      'ding:recall': (s, t) => [784, 1047, 988, 784, 880, 1319].forEach((f, i) => s.voice('glass', f, t + 0.45 + i * 0.16, 1.4, 0.6)),
      'jelly:purr': (s, t) => { for (let i = 0; i < 24; i++) s.tone(58 + (i % 2) * 6, t + i * 0.045, 0.05, 0.3, 'triangle'); s.voice('flute', 740, t + 1.15, 0.35, 0.35); },
      'bump': (s, t) => s.voice('glass', 880, t, 0.5, 0.5),
      sink: (s, t, v) => s.tone(520, t, 0.2, Math.min(0.3, 0.08 + v * 0.03), 'sine', 200),
    };
  })(),
  world: { air: ['wind'], space: 0.5 },
  bridge: { run: 'harp', hold: [['pad', 0.25]], roll: 'timpani', swell: 'swell' },
};
