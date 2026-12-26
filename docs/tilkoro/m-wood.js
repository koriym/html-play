// 木工室の迷路箱: 古いピアノのラグと、道具の打楽器。
const ent = `
key: C
meter: 48
bpm: 92

[I.lead]
r/24 G5/12 r/12 | r/36 D5/6 D#5/6 |
[I.bass]
G2/24 G2/24 | G2/24 r/24 |
[I.chords]
G7/48 | G7/48 |

[A.lead]
E5/6 C6/12 E5/6 C6/12 E5/6 C6/6 | _/30 C6/6 D6/6 D#6/6 | E6/6 C6/6 D6/6 E6/12 B5/6 D6/12 | C6/36 D5/6 D#5/6 |
E5/6 C6/12 E5/6 C6/12 E5/6 C6/6 | _/30 A5/6 G5/6 F#5/6 | A5/6 C6/6 E6/12 D6/6 C6/6 A5/6 D6/6 | _/36 D5/6 D#5/6 |
E5/6 C6/12 E5/6 C6/12 E5/6 C6/6 | _/30 C6/6 D6/6 D#6/6 | E6/6 C6/6 D6/6 E6/12 B5/6 D6/12 | C6/36 r/12 |
[A.counter]
G4/48 | E4/48 | G4/24 F4/24 | E4/48 | G4/48 | E4/24 F#4/24 | F#4/48 | G4/48 | G4/48 | E4/48 | G4/24 F4/24 | E4/48 |
[A.bass]
C3/24 G2/24 | C3/24 G2/24 | C3/24 G2/24 | C3/24 G2/24 | C3/24 G2/24 | C3/24 D3/24 | D3/24 A2/24 | G2/12 A2/12 B2/24 | C3/24 G2/24 | C3/24 G2/24 | C3/24 G2/24 | C3/24 C3/24 |
[A.chords]
C/48 | C/48 | C/24 G7/24 | C/48 | C/48 | C/24 D7/24 | D7/48 | G7/48 | C/48 | C/48 | C/24 G7/24 | C/48 |

[B.lead]
A5/6 C6/12 A5/6 F5/12 A5/12 | G5/6 E5/12 G5/6 C6/24 | F5/6 A5/12 F5/6 D5/12 F5/12 | E5/12 G5/12 C5/24 |
A5/6 C6/12 A5/6 F5/12 A5/12 | G5/6 C6/12 E6/6 D6/12 C6/12 | B5/6 D6/12 B5/6 A5/6 B5/6 G5/12 | C6/24 r/24 |
[B.counter]
C5/48 | C5/48 | A4/48 | G4/48 | C5/48 | E5/48 | D5/48 | E5/24 r/24 |
[B.bass]
F2/24 C3/24 | C3/24 G2/24 | D3/24 A2/24 | C3/24 G2/24 | F2/24 C3/24 | C3/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 |
[B.chords]
F/48 | C/48 | Dm7/48 | C/48 | F/48 | C/24 Am/24 | G7/48 | C/48 |
`;

const drawer = `
key: Am
meter: 48
bpm: 96

[A.lead]
A4/6 C5/6 E5/12 r/6 E5/6 D#5/12 | E5/6 r/6 C5/12 A4/24 | B4/6 D5/6 F5/12 r/6 F5/6 E5/12 | D5/6 r/6 B4/12 G#4/24 |
A4/6 C5/6 E5/12 r/6 A5/6 G#5/12 | A5/6 r/6 E5/12 C5/24 | D5/6 F5/6 E5/6 D5/6 C5/6 E5/6 D5/6 B4/6 | A4/24 r/24 |
[A.counter]
E4/48 | E4/48 | F4/48 | E4/48 | E4/48 | E4/48 | F4/24 E4/24 | C4/48 |
[A.bass]
A2/12 r/12 E2/12 r/12 | A2/12 r/12 E2/12 r/12 | D3/12 r/12 A2/12 r/12 | E2/12 r/12 B2/12 r/12 | A2/12 r/12 E2/12 r/12 | A2/12 r/12 C3/12 r/12 | D3/24 E3/24 | A2/12 E2/12 A2/24 |
[A.chords]
Am/48 | Am/48 | Dm/48 | E7/48 | Am/48 | Am/48 | Dm/24 E7/24 | Am/48 |

[B.lead]
C5/12 E5/6 G5/6 C6/12 G5/12 | B5/6 G5/6 D5/12 B4/24 | A4/12 C5/6 E5/6 A5/12 E5/12 | G#5/6 E5/6 B4/12 E5/24 |
F5/6 A5/6 C6/12 A5/6 F5/6 D5/12 | E5/6 G5/6 C6/12 G5/24 | F5/6 E5/6 D5/6 C5/6 B4/6 D5/6 G#4/12 | A4/36 r/12 |
[B.counter]
G4/48 | G4/48 | E4/48 | E4/48 | A4/48 | G4/48 | F4/24 E4/24 | E4/48 |
[B.bass]
C3/24 G2/24 | G2/24 D3/24 | A2/24 E3/24 | E2/24 B2/24 | F2/24 C3/24 | C3/24 G2/24 | D3/24 E3/24 | A2/24 A2/24 |
[B.chords]
C/48 | G/48 | Am/48 | E7/48 | F/48 | C/48 | Dm/24 E7/24 | Am/48 |
`;

const paint = `
key: F
meter: 48
bpm: 100

[A.lead]
C5/6 F5/6 A5/12 G#5/6 A5/12 C6/6 | _/12 A5/6 F5/6 G5/12 C5/12 | D5/6 F5/6 A#5/12 A5/6 A#5/12 D6/6 | _/12 C6/6 A5/6 F5/24 |
C5/6 F5/6 A5/12 G#5/6 A5/12 C6/6 | _/12 D6/6 C6/6 A5/12 F#5/12 | G5/6 A#5/12 D6/6 C6/6 G5/6 E5/12 | F5/24 r/12 C5/12 |
[A.counter]
A4/48 | C5/24 A#4/24 | D5/48 | C5/48 | A4/48 | D5/48 | A#4/48 | A4/24 r/24 |
[A.bass]
F2/24 C3/24 | F2/24 C3/24 | A#2/24 F2/24 | F2/24 C3/24 | F2/24 C3/24 | D3/24 A2/24 | G2/24 C3/24 | F2/12 C3/12 F2/24 |
[A.chords]
F/48 | F/24 C7/24 | A#/48 | F/48 | F/48 | D7/48 | Gm7/24 C7/24 | F/48 |

[B.lead]
A5/12 A#5/6 B5/6 C6/12 A5/12 | F5/6 A5/6 D6/24 r/12 | G5/12 A5/6 A#5/6 B5/12 G5/12 | E5/6 G5/6 C6/24 r/12 |
A5/12 A#5/6 B5/6 C6/12 F6/12 | E6/6 D6/6 A#5/12 D6/12 F6/12 | C6/6 A5/6 F5/6 A5/6 G5/6 E5/6 A#5/12 | F5/12 A5/12 F5/24 |
[B.counter]
C5/48 | F4/48 | D5/48 | E5/48 | C5/48 | D5/48 | C5/24 A#4/24 | A4/48 |
[B.bass]
F2/24 C3/24 | D3/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 | F2/24 C3/24 | A#2/24 F3/24 | C3/24 C3/24 | F2/24 F2/24 |
[B.chords]
F/48 | Dm/48 | G7/48 | C7/48 | F/48 | A#/48 | F/24 C7/24 | F/48 |
`;

const waltz = `
key: D
meter: 36
bpm: 112

[A.lead]
F#5/18 G5/6 A5/12 | D6/24 A5/12 | B5/18 A5/6 G5/12 | A5/36 | G5/18 A5/6 B5/12 | A5/24 F#5/12 | E5/12 F#5/12 G5/12 | F#5/36 |
F#5/18 G5/6 A5/12 | D6/24 F#6/12 | E6/18 D6/6 B5/12 | D6/36 | B5/12 G5/12 B5/12 | A5/12 F#5/12 A5/12 | G5/12 E5/12 C#5/12 | D5/36 |
[A.counter]
A4/36 | F#4/36 | D5/36 | C#5/36 | B4/36 | D5/36 | C#5/36 | A4/36 | A4/36 | A4/36 | G4/36 | F#4/36 | D5/36 | D5/36 | A4/36 | F#4/36 |
[A.bass]
D3/36 | D3/36 | G2/36 | D3/36 | G2/36 | D3/36 | A2/36 | D3/36 | D3/36 | D3/36 | G2/36 | B2/36 | G2/36 | D3/36 | A2/36 | D3/36 |
[A.chords]
D/36 | D/36 | G/36 | D/36 | Em7/36 | D/36 | A7/36 | D/36 | D/36 | D/36 | G/36 | Bm/36 | G/36 | D/36 | A7/36 | D/36 |

[B.lead]
B5/24 F#5/12 | D5/24 F#5/12 | A#5/18 B5/6 C#6/12 | B5/36 | G5/24 B5/12 | A5/24 D6/12 | C#6/12 B5/12 G#5/12 | A5/36 |
[B.counter]
D5/36 | B4/36 | C#5/36 | D5/36 | B4/36 | D5/36 | E5/36 | E5/36 |
[B.bass]
B2/36 | B2/36 | F#2/36 | B2/36 | G2/36 | D3/36 | E3/36 | A2/36 |
[B.chords]
Bm/36 | Bm/36 | F#7/36 | Bm/36 | G/36 | D/36 | E7/36 | A7/36 |
`;

const lamp = `
key: G
meter: 48
bpm: 88

[A.lead]
D5/12 G5/12 B5/18 A5/6 | G5/12 E5/12 G5/24 | C5/12 E5/12 A5/18 G5/6 | F#5/12 D5/12 F#5/24 |
D5/12 G5/12 B5/18 D6/6 | E6/12 C6/12 A5/24 | B5/12 D6/12 A5/12 F#5/12 | G5/36 r/12 |
[A.counter]
B4/48 | C5/48 | A4/48 | A4/48 | B4/48 | C5/48 | D5/24 C5/24 | B4/48 |
[A.bass]
G2/24 D3/24 | C3/24 G2/24 | A2/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 | C3/24 A2/24 | D3/24 D3/24 | G2/48 |
[A.chords]
G/48 | C/48 | Am/48 | D7/48 | G/48 | C/24 Am/24 | G/24 D7/24 | G/48 |

[B.lead]
B5/12 B5/6 C6/6 D6/24 | C6/12 A5/12 E5/24 | A5/12 A5/6 B5/6 C6/24 | B5/12 G5/12 D5/24 |
E5/12 G5/12 C6/12 E6/12 | D6/18 B5/6 G5/24 | A5/12 C6/12 B5/12 F#5/12 | G5/48 |
[B.counter]
D5/48 | C5/48 | E5/48 | D5/48 | G4/48 | B4/48 | C5/24 A4/24 | B4/48 |
[B.bass]
G2/24 D3/24 | A2/24 E3/24 | A2/24 E3/24 | G2/24 D3/24 | C3/24 G2/24 | G2/24 E3/24 | A2/24 D3/24 | G2/48 |
[B.chords]
G/48 | Am/48 | Am/48 | G/48 | C/48 | G/24 Em/24 | Am7/24 D7/24 | G/48 |
`;

const stride = (inst, v) => [inst, 'o.x.f.x.', v];
const woods = (p, v = 0.5) => ['wood', p, v];

export default {
  band: {
    // 古びた酒場のピアノ: 少しずれた弦を重ねる
    piano: { short: { lo: 36, hi: 100, sec: 1.6, tap: 0.14, parts: [[1, 1, 1.1], [1.006, 0.6, 1], [2, 0.5, 0.7], [2.012, 0.3, 0.6], [3, 0.28, 0.45], [4.02, 0.14, 0.3], [5.05, 0.08, 0.2]] }, seat: [-0.15, 0.55, 0.25], centre: 66 },
    xylophone: { short: { lo: 55, hi: 108, sec: 0.6, tap: 0.18, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
    banjo: { short: { lo: 40, hi: 96, sec: 0.8, tap: 0.22, parts: [[1, 0.8, 0.45], [2, 1, 0.35], [3, 0.8, 0.28], [4, 0.6, 0.2], [5, 0.45, 0.14], [7, 0.3, 0.1]] }, seat: [0.35, 0.32, 0.2], centre: 64 },
    // 口笛
    whistle: { long: { lo: 67, hi: 100, sec: 3, voices: 1, spread: 0, vib: 22, attack: 0.05, hiss: 0.05, amp: (k) => [0, 1, 0.04, 0.02][k] || 0 }, seat: [0.1, 0.34, 0.45], centre: 84 },
  },
  score: {
    bench: ent,
    drawer,
    paint,
    waltz,
    lamp,
    win: `
key: C
meter: 48
bpm: 104

[A.lead]
E5/6 C6/12 E5/6 C6/12 E5/6 C6/6 | _/12 D6/6 E6/6 G6/24 | [E5 G5 C6]/12 r/12 [E5 G5 C6]/24 |
[A.bass]
C3/24 G2/24 | C3/24 G2/24 | C2/12 r/12 C2/24 |
[A.chords]
C/48 | C/48 | C/48 |
`,
    over: `
key: Am
meter: 48
bpm: 72

[A.lead]
E5/12 D#5/12 D5/12 C#5/12 | C5/24 B4/24 | A4/48 |
[A.bass]
A2/24 G2/24 | F2/24 E2/24 | A1/48 |
[A.chords]
Am/24 A7/24 | F/24 E7/24 | Am/48 |
`,
  },
  plan: {
    bench: {
      vol: 1.7,
      loop: 1,
      form: [
        { s: 'I', lead: [['piano', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [woods('..x...x.')] },
        { s: 'A', lead: [['piano', 0, 1]], bass: [['pizz', 0, 0.7]], grid: [stride('piano', 0.4)] },
        { s: 'B', lead: [['xylophone', 0, 0.8]], counter: [['clarinet', 0, 0.4]], bass: [['bassoon', 0, 0.55, 's']], grid: [stride('banjo', 0.45), woods('x.,.x.,,')] },
        { s: 'A', lead: [['whistle', 0, 0.8]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [stride('piano', 0.45), ['snare', ',,x,,,x,', 0.28]] },
        { s: 'B', lead: [['piano', 0, 0.9], ['glock', 0, 0.3]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.55, 's']], grid: [stride('banjo', 0.35), woods('x..x..x.'), ['triangle', '......x.', 0.4]] },
      ],
    },
    drawer: {
      vol: 1.45,
      form: [
        { s: 'A', lead: [['xylophone', 0, 0.85]], bass: [['pizz', 0, 0.8]], grid: [woods('x...x.x.', 0.6), ['piano', '..x...x.', 0.25]] },
        { s: 'B', lead: [['clarinet', 0, 0.8]], counter: [['bassoon', -12, 0.4]], bass: [['pizz', 0, 0.75]], grid: [stride('banjo', 0.3), woods('..x...x,', 0.45)] },
        { s: 'A', lead: [['piano', 0, 0.9]], counter: [['violins', 0, 0.35]], bass: [['bassoon', 0, 0.55, 's']], grid: [woods('x.x.x.xx', 0.45), ['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.8], ['xylophone', 0, 0.35]], counter: [['cellos', -12, 0.45]], bass: [['pizz', 0, 0.8]], grid: [['piano', '.x.x.x.x', 0.3], ['snare', ',,x,,,x,', 0.25], ['triangle', 'x.......', 0.4]] },
      ],
    },
    paint: {
      vol: 1.6,
      form: [
        { s: 'A', lead: [['piano', 0, 1]], bass: [['pizz', 0, 0.8]], grid: [stride('banjo', 0.45), woods('..x...x.', 0.45)] },
        { s: 'B', lead: [['whistle', 0, 0.8]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [stride('piano', 0.4), ['snare', ',,x,,,x,', 0.3]] },
        { s: 'A', lead: [['xylophone', 0, 0.85], ['clarinet', -12, 0.4]], counter: [['violins', 0, 0.35]], bass: [['bassoon', 0, 0.55, 's']], grid: [stride('piano', 0.45), woods('x.x.x.x.', 0.35), ['tambourine', '..x...x.', 0.35]] },
        { s: 'B', lead: [['trumpet', -12, 0.55]], counter: [['piano', 0, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [stride('banjo', 0.45), ['snare', 'x.,,x.,,', 0.3], ['triangle', '......x.', 0.4]] },
      ],
    },
    waltz: {
      vol: 1.1,
      form: [
        { s: 'A', lead: [['violins', 0, 0.7]], bass: [['pizz', 0, 0.75]], grid: [['piano', '.xx', 0.25], ['harp', '135', 0.3]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], counter: [['horn', -12, 0.4]], bass: [['pizz', 0, 0.7]], grid: [['banjo', '.xx', 0.25], woods('.,,', 0.4)] },
        { s: 'A', bars: 8, lead: [['whistle', 0, 0.7]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['box', '135', 0.45], ['triangle', 'x..', 0.3]] },
        { s: 'A', from: 8, bars: 8, lead: [['violins', 0, 0.7], ['flute', 0, 0.45]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['piano', '.xx', 0.3], ['harp', '135', 0.3]] },
      ],
    },
    lamp: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['box', 0, 0.9]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'B', lead: [['flute', 0, 0.75]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1.3.5.3.', 0.35], woods('....x...', 0.35)] },
        { s: 'A', lead: [['piano', 0, 0.9]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [stride('piano', 0.3), ['sleigh', '..,...,.', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['glock', 0, 0.3]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.35], ['sleigh', ',.,.,.,.', 0.25], ['triangle', 'x.......', 0.4]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['piano', 0, 1], ['xylophone', 0, 0.6], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [stride('banjo', 0.4), ['cymbal', '........|........|x.......', 0.3]] }] },
    over: { fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['cellos', 0, 0.7]], grid: [['piano', 'x...x...', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'bench';
    if (mode !== 'play' || ball.vy < -6) return null;
    return ball.z < 13 ? 'bench' : ball.z < 20 ? 'drawer' : ball.z < 28 ? 'paint' : ball.z < 33 ? 'waltz' : 'lamp';
  },
  world: { air: ['wind'], space: 0.25 },
  bridge: { run: 'xylophone', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    // ぶつかる音は乾いた木、ゴールは木琴の駆け上がりとオルゴール
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(330, t, 0.07, 0.3 * g, 'sine', 210); s.burst(t, 0.03, 0.25 * g, 2600); },
    clack: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(880, t, 0.05, 0.22 * g, 'triangle', 620); s.burst(t, 0.02, 0.2 * g, 3200); },
    bump: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(150, t, 0.14, 0.45 * g, 'sine', 70); s.burst(t, 0.08, 0.25 * g, 500); },
    hop: (s, t) => [392, 587, 784].forEach((f, i) => s.voice('pluck', f, t + i * 0.05, 0.4, 0.7)),
    check: (s, t) => [1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.09, 0.9, 0.8)),
    fall: (s, t) => { s.tone(900, t, 0.5, 0.18, 'sine', 180); s.burst(t + 0.45, 0.15, 0.3, 600); },
    goal: (s, t) => {
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => s.voice('glass', f, t + i * 0.07, 0.5, 0.7));
      [1047, 1319, 1568].forEach((f) => s.voice('box', f, t + 0.55, 2, 0.8));
    },
  },
};
