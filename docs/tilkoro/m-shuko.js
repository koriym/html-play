// 自作の曲。和音の並びは古い舞曲の定型(パッサメッツォ、ロマネスカ)を手がかりにした。旋律は新作
export default {
  score: {
    main: `
key: Dm
meter: 48
bpm: 76

[A.lead]
D5/18 E5/6 F5/12 A5/12 | G5/18 F5/6 E5/24 | F5/12 E5/6 D5/6 C5/12 A4/12 | B4/18 C#5/6 C#5/24 |
D5/12 F5/12 A5/18 G5/6 | F5/12 E5/12 G5/24 | F5/6 E5/6 D5/12 C#5/18 D5/6 | D5/48 |
[A.bass]
D3/24 A2/24 | C3/24 G2/24 | D3/24 A2/24 | G2/24 A2/24 |
F2/24 C3/24 | D3/24 C3/24 | A2/24 A2/24 | D3/48 |
[A.chords]
Dm/48 | C/48 | Dm/48 | G/24 A/24 |
F/48 | Dm/24 C/24 | A/48 | D/48 |
`,
    works: `
key: Dm
meter: 48
bpm: 104

[B.lead]
A5/12 F5/6 G5/6 A5/12 D6/12 | C6/12 G5/6 A5/6 G5/24 | A5/6 G5/6 F5/6 E5/6 D5/12 F5/12 | E5/12 C#5/12 A4/24 |
C6/12 A5/6 B5/6 C6/12 A5/12 | G5/12 E5/6 F5/6 G5/12 C6/12 | A5/6 F5/6 D5/12 E5/12 C#5/12 | D5/24 r/24 |
[B.counter]
D5/48 | E5/48 | F5/24 D5/24 | C#5/48 |
F5/48 | E5/48 | F5/24 E5/24 | F#5/48 |
[B.bass]
D3/12 A2/12 D3/12 F3/12 | C3/12 G2/12 C3/12 E3/12 | D3/12 A2/12 D3/12 F3/12 | A2/12 E3/12 A2/24 |
F2/12 C3/12 F3/12 C3/12 | C3/12 G2/12 C3/24 | D3/12 F3/12 A2/24 | D3/24 D2/24 |
[B.chords]
Dm/48 | C/48 | Dm/48 | A/48 |
F/48 | C/48 | Dm/24 A/24 | D/48 |
`,
    dawn: `
key: C
meter: 36
bpm: 84

[C.lead]
A4/24 D5/12 | F5/24 E5/12 | D5/18 E5/6 F5/12 | E5/36 |
G5/24 F5/12 | E5/12 D5/12 C5/12 | D5/24 C#5/12 | D5/36 |
[C.bass]
D3/36 | D3/36 | G2/36 | A2/36 |
C3/36 | A2/36 | A2/36 | D3/36 |
[C.chords]
Dm/36 | Dm/36 | G/36 | Am/36 |
C/36 | Am/36 | A/36 | D/36 |
`,
    sky: `
key: C
meter: 36
bpm: 162

[D.lead]
F5/12 A5/6 C6/12 A5/6 | G5/12 C6/6 E6/12 C6/6 | D6/6 C6/6 A5/6 F5/12 A5/6 | C#6/18 A5/18 |
C6/12 A5/6 F5/12 A5/6 | G5/6 A5/6 G5/6 E5/12 G5/6 | F5/6 E5/6 D5/6 C#5/12 E5/6 | D5/36 |
[D.bass]
F2/18 C3/18 | C3/18 G2/18 | D3/18 A2/18 | A2/18 E3/18 |
F2/18 C3/18 | C3/18 G2/18 | D3/18 A2/18 | D3/36 |
[D.chords]
F/36 | C/36 | Dm/36 | A/36 |
F/36 | C/36 | Dm/18 A/18 | D/36 |

[E.lead]
A5/18 D6/18 | C6/12 B5/6 A5/12 G5/6 | A5/18 F5/18 | G5/12 F5/6 E5/18 |
F5/12 G5/6 A5/12 D6/6 | E6/18 C6/18 | D6/6 C6/6 B5/6 C#6/18 | D6/36 |
[E.bass]
D3/18 D3/18 | C3/18 C3/18 | F2/18 F2/18 | C3/18 C3/18 |
D3/18 D3/18 | C3/18 C3/18 | G2/18 A2/18 | D3/36 |
[E.chords]
Dm/36 | C/36 | F/36 | C/36 |
Dm/36 | C/36 | G/18 A/18 | D/36 |
`,
    home: `
key: D
meter: 48
bpm: 72

[F.lead]
F#5/24 A5/24 | B5/18 A5/6 G5/24 | F#5/12 E5/12 D5/12 E5/12 | F#5/48 |
D5/12 F#5/12 A5/12 D6/12 | B5/24 G5/24 | A5/18 G5/6 E5/12 C#5/12 | D5/48 |
[F.bass]
D3/48 | G2/48 | A2/48 | D3/48 |
D3/48 | G2/48 | A2/48 | D3/48 |
[F.chords]
D/48 | G/48 | A/48 | D/48 |
D/48 | G/48 | A7/48 | D/48 |
`,
    win: `
key: D
meter: 48
bpm: 112

[W.lead]
D5/6 F#5/6 A5/6 D6/6 A5/12 D6/12 | [F#5 A5 D6]/48 |
[W.chords]
D/48 | D/48 |
`,
  },
  band: {
    // リュートは胴の小さいはじく音、ヴィオールは細い弓の音、タボールは皮の小太鼓
    lute: { short: { lo: 36, hi: 93, sec: 1.8, tap: 0.1, parts: [[1, 1, 1.5], [2, 0.6, 0.9], [3, 0.45, 0.55], [4, 0.2, 0.35], [5, 0.12, 0.25], [6, 0.06, 0.18]] }, seat: [-0.2, 0.6, 0.4], centre: 64 },
    viol: { long: { lo: 36, hi: 84, sec: 4, voices: 2, spread: 8, vib: 7, attack: 0.12, hiss: 0.03, amp: (k, f) => 1 / k / (1 + (f / 1500) ** 2) }, seat: [0.2, 0.4, 0.45], centre: 57 },
    recorder: { long: { lo: 57, hi: 96, sec: 3, voices: 1, spread: 0, vib: 5, attack: 0.05, hiss: 0.05, amp: (k) => [0, 1, 0.12, 0.18, 0.02, 0.04][k] || 0 }, seat: [0.1, 0.45, 0.5], centre: 76 },
    tabor: { drum: { sec: 0.28, noise: [0.3, 0.06, 0.2, 0.55], parts: [[0.4, 1, 0.2], [0.63, 0.4, 0.1]] }, seat: [-0.3, 0.3, 0.3] },
  },
  plan: {
    main: { form: [
      { s: 'A', lead: [['lute', 0, 1]], bass: [['lute', 0, 0.7]], grid: [['lute', '.,.,.,.,', 0.25]] },
      { s: 'A', lead: [['recorder', 0, 0.55]], bass: [['viol', 0, 0.55]], grid: [['lute', '1.3.5.3.', 0.55]] },
    ] },
    works: { form: [
      { s: 'B', lead: [['lute', 0, 1]], bass: [['lute', 0, 0.8]], grid: [['tabor', 'x.,,x.,.', 0.4], ['wood', '..,...,.', 0.5]] },
      { s: 'B', lead: [['recorder', 0, 0.7]], counter: [['viol', 0, 0.4]], bass: [['viol', 0, 0.6]], grid: [['lute', '1353', 0.45], ['tabor', 'x.,,x.,,', 0.45]] },
    ] },
    dawn: { form: [
      { s: 'C', lead: [['recorder', 0, 0.7]], bass: [['viol', 0, 0.5]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'C', lead: [['viol', 0, 0.7]], bass: [['viol', 0, 0.4]], grid: [['lute', '135.3.', 0.5], ['triangle', 'x.....', 0.25]] },
    ] },
    sky: { form: [
      { s: 'D', lead: [['recorder', 0, 0.8], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['lute', 'x.,x.,', 0.5], ['tabor', 'x.,x.,', 0.6]] },
      { s: 'E', lead: [['violins', 0, 0.8], ['recorder', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['horn', 'x--x--', 0.35], ['harp', '135135', 0.4], ['tambourine', 'x,,x,,', 0.4]] },
      { s: 'D', lead: [['trumpet', -12, 0.55], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.8]], grid: [['tabor', 'x,,x,,', 0.6], ['lute', 'x.,x.,', 0.5]] },
    ] },
    home: { form: [
      { s: 'F', lead: [['glock', 0, 0.45], ['lute', 0, 0.8]], bass: [['viol', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'F', lead: [['recorder', 0, 0.55]], bass: [['viol', 0, 0.45]], grid: [['lute', '1.3.5.3.', 0.45]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'W', lead: [['lute', 0, 1], ['glock', 0, 0.5]], grid: [['violins', 'x---', 0.35]] }] },
  },
  // ろうそくの机 → 仕掛けの頁 → 夜明けの丘 → 空 → 白い頁
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const z = ball.z;
    return z > 52.8 ? 'home' : z > 38.5 ? 'sky' : z > 30.5 ? 'dawn' : z > 9 ? 'works' : 'main';
  },
};
