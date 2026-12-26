// 灯りの大行列の曲。記憶から起こした編曲で、楽譜と未照合
// 昼: リムスキー＝コルサコフ「スペイン奇想曲」朝の歌 / 色つけ: ビゼー「アルルの女」間奏曲
// 夜: ドヴォルザーク「スラヴ舞曲」第8番 / 海: ラヴェル「亡き王女のためのパヴァーヌ」
export default {
  score: {
    day: `
key: A
meter: 24
bpm: 116

[A.lead]
E5/6 A5/6 A5/6 C#6/6 | B5/6 A5/6 G#5/6 A5/6 | B5/6 G#5/6 E5/12 | A5/12 C#6/12 |
E5/6 A5/6 A5/6 C#6/6 | B5/6 A5/6 G#5/6 A5/6 | B5/6 D6/6 C#6/6 B5/6 | A5/18 r/6 |
[A.bass]
A2/12 E3/12 | E3/12 B2/12 | E2/12 B2/12 | A2/12 E3/12 |
A2/12 E3/12 | E3/12 B2/12 | E2/12 E3/12 | A2/24 |
[A.chords]
A/24 | E7/24 | E7/24 | A/24 |
A/24 | E7/24 | E7/24 | A/24 |

[B.lead]
C#5/6 E5/6 A5/12 | B5/6 A5/6 G#5/12 | F#5/6 A5/6 D6/12 | C#6/6 B5/6 A5/12 |
G#5/6 B5/6 E6/12 | D6/6 C#6/6 B5/12 | C#6/6 B5/6 A5/6 G#5/6 | A5/24 |
[B.bass]
A2/12 E3/12 | E2/12 B2/12 | D3/12 A2/12 | A2/12 E3/12 |
E2/12 B2/12 | E3/12 B2/12 | A2/12 E3/12 | A2/24 |
[B.chords]
A/24 | E/24 | D/24 | A/24 |
E/24 | E7/24 | A/12 E/12 | A/24 |
`,
    paint: `
key: Eb
meter: 48
bpm: 84

[A.lead]
G4/24 Ab4/12 Bb4/12 | Eb5/36 D5/12 | C5/24 Bb4/12 Ab4/12 | Bb4/48 |
C5/24 D5/12 Eb5/12 | G5/36 F5/12 | Eb5/24 D5/12 C5/12 | Bb4/48 |
[A.counter]
Eb4/48 | G4/48 | Ab4/48 | D4/48 |
Eb4/48 | Bb4/48 | Ab4/48 | F4/48 |
[A.bass]
Eb2/48 | C3/48 | Ab2/48 | Bb2/48 |
Ab2/48 | G2/48 | F2/48 | Bb2/48 |
[A.chords]
Eb/48 | Cm/48 | Ab/48 | Bb/48 |
Ab/48 | Gm/48 | Fm/48 | Bb7/48 |
`,
    night: `
key: Gm
meter: 36
bpm: 176

[A.lead]
D5/12 G5/12 Bb5/12 | A5/12 G5/12 F#5/12 | G5/12 A5/12 Bb5/12 | A5/24 D5/12 |
D5/12 G5/12 Bb5/12 | C6/12 Bb5/12 A5/12 | Bb5/12 A5/12 F#5/12 | G5/24 r/12 |
[A.counter]
Bb4/36 | A4/36 | Bb4/36 | F#4/36 |
Bb4/36 | Eb5/36 | D5/24 C5/12 | Bb4/36 |
[A.bass]
G2/12 D3/12 D3/12 | D3/12 A2/12 A2/12 | G2/12 D3/12 D3/12 | D3/12 A2/12 A2/12 |
G2/12 D3/12 D3/12 | C3/12 G2/12 G2/12 | D3/12 A2/12 D3/12 | G2/36 |
[A.chords]
Gm/36 | D/36 | Gm/36 | D/36 |
Gm/36 | Cm/36 | D7/36 | Gm/36 |

[B.lead]
Bb5/18 A5/18 | G5/12 F5/12 D5/12 | Eb5/18 F5/18 | G5/24 F5/12 |
Bb5/18 C6/18 | D6/12 C6/12 Bb5/12 | A5/12 G5/12 F#5/12 | G5/36 |
[B.counter]
D5/36 | Bb4/36 | G4/36 | Bb4/36 |
D5/36 | F5/36 | C5/36 | Bb4/36 |
[B.bass]
Bb2/12 F3/12 F3/12 | Bb2/12 F3/12 F3/12 | Eb3/12 Bb2/12 Bb2/12 | Eb3/12 Bb2/12 Bb2/12 |
Bb2/12 F3/12 F3/12 | Bb2/12 F3/12 F3/12 | D3/12 A2/12 A2/12 | G2/36 |
[B.chords]
Bb/36 | Bb/36 | Eb/36 | Eb/36 |
Bb/36 | Bb/36 | D7/36 | Gm/36 |
`,
    sea: `
key: G
meter: 48
bpm: 58

[A.lead]
B4/12 D5/12 E5/12 F#5/12 | E5/24 D5/12 B4/12 | A4/12 B4/12 D5/24 | B4/48 |
B4/12 D5/12 E5/12 G5/12 | F#5/24 E5/12 D5/12 | E5/12 D5/12 B4/12 A4/12 | G4/48 |
[A.bass]
G2/24 D3/24 | C3/24 G2/24 | D3/24 A2/24 | E2/24 B2/24 |
G2/24 D3/24 | B2/24 F#2/24 | C3/24 D3/24 | G2/48 |
[A.chords]
G/48 | Cmaj7/48 | D/48 | Em/48 |
G/48 | Bm/48 | C/24 D7/24 | G/48 |
`,
    win: `
key: G
meter: 48
bpm: 96

[A.lead]
D5/6 G5/6 B5/6 D6/6 G6/24 | [G5 B5 D6]/48 |
[A.chords]
G/48 | G/48 |
`,
  },
  plan: {
    day: {
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['tambourine', 'x.,,', 0.35]] },
        { s: 'B', lead: [['shinobue', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1353', 0.4]] },
        { s: 'A', lead: [['shinobue', 0, 0.6], ['violins', -12, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['kane', 'x.x,', 0.25]] },
      ],
    },
    paint: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.35]] },
      ],
    },
    night: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.8], ['shinobue', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['wadaiko', 'X.,x,.', 0.7], ['kane', 'x,xx,x', 0.3]] },
        { s: 'B', lead: [['shinobue', 0, 0.75]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['wadaiko', 'x..x..', 0.65], ['kane', ',,x,,x', 0.3], ['sleigh', ',,,,,,', 0.25]] },
        { s: 'A', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.7]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.75]], grid: [['wadaiko', 'XxxXxx', 0.6], ['sleigh', 'x,,x,,', 0.3]] },
      ],
    },
    sea: {
      form: [
        { s: 'A', lead: [['horn', -12, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'A', lead: [['shinobue', 0, 0.55], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.3], ['wadaiko', 'x.......', 0.25]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', 0, 0.7]], grid: [['wadaiko', 'x.xx', 0.6]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'day';
    if (ball.vy < -6) return null;
    if (ball.x >= 61) return 'sea';
    if (ball.x < 14 && ball.z < 7.5) return 'day';
    if (ball.x < 14 && ball.z < 19.3) return 'paint';
    return 'night';
  },
  band: {
    shinobue: { long: { lo: 62, hi: 96, sec: 3, voices: 1, spread: 0, vib: 16, attack: 0.05, hiss: 0.08, amp: (k) => [0, 1, 0.35, 0.18, 0.08, 0.04][k] || 0 }, seat: [-0.2, 0.42, 0.5], centre: 79 },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.55, 0.45] },
    kane: { drum: { sec: 0.35, noise: [0.2, 0.02, 0.8, 1], parts: [[2.9, 0.7, 0.22], [4.3, 0.5, 0.18], [6.1, 0.3, 0.1]] }, seat: [0.3, 0.22, 0.3] },
  },
  sounds: {
    goal: (s, t) => { [392, 494, 587, 784].forEach((f, i) => s.voice('glass', f, t + i * 0.14, 1.4, 0.8)); for (let i = 0; i < 4; i++) s.burst(t + 0.3 + i * 0.45, 0.6, 0.3, 500 + i * 250); },
    check: (s, t) => [1568, 2093].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.6, 0.6)),
    strike: (s, t) => { s.tone(88, t, 0.7, 0.6, 'sine', 55); s.burst(t, 0.12, 0.35, 900); },
  },
  world: { air: ['birds'], space: 0.3 },
};
