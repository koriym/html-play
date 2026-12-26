// 嵐の面の曲。田園 第1楽章、フィンガルの洞窟、アメリカ民謡「線路は続くよどこまでも」。旋律は記憶で書いた(記憶・未照合)
const port = `
key: F
meter: 24
bpm: 62

[A.lead]
A4/12 Bb4/6 D5/6 | C5/9 Bb4/3 A4/6 G4/6 | C4/6 F4/6 G4/6 A4/6 | Bb4/9 A4/3 G4/12 |
A4/12 Bb4/6 D5/6 | C5/9 Bb4/3 A4/6 G4/6 | F4/6 G4/6 A4/6 Bb4/6 | A4/6 G4/6 G4/12 |
[A.bass]
F2/24 | C3/24 | F2/12 A2/12 | C3/24 |
F2/24 | C3/24 | D3/12 Bb2/12 | C3/24 |
[A.chords]
F/24 | C/24 | F/24 | C/24 |
F/24 | C/24 | Dm/24 | C/24 |

[B.lead]
C5/12 D5/6 F5/6 | E5/9 D5/3 C5/6 Bb4/6 | A4/6 C5/6 D5/6 E5/6 | F5/9 E5/3 D5/12 |
C5/12 D5/6 F5/6 | E5/9 D5/3 C5/6 Bb4/6 | A4/6 Bb4/6 C5/6 G4/6 | F4/24 |
[B.bass]
F2/24 | C3/24 | F2/24 | Bb2/24 |
F2/24 | C3/24 | C3/24 | F2/24 |
[B.chords]
F/24 | C/24 | F/24 | Bb/24 |
F/24 | C/24 | C7/24 | F/24 |
`;
const gale = `
key: Bm
meter: 48
bpm: 88

[A.lead]
F#4/6 E4/3 D4/3 B3/12 F#4/6 E4/3 D4/3 B3/12 | A4/6 G4/3 F#4/3 D4/12 A4/6 G4/3 F#4/3 D4/12 | C#5/6 B4/3 A4/3 F#4/12 C#5/6 B4/3 A4/3 F#4/12 | D5/12 C#5/12 B4/24 |
F#5/6 E5/3 D5/3 B4/12 F#5/6 E5/3 D5/3 B4/12 | G5/6 F#5/3 E5/3 B4/12 G5/6 F#5/3 E5/3 B4/12 | A5/12 G5/12 F#5/12 E5/12 | F#5/12 D5/12 B4/24 |
[A.bass]
B2/48 | D3/48 | F#2/48 | B2/24 F#2/24 |
B2/48 | E2/48 | F#2/48 | B2/48 |
[A.chords]
Bm/48 | D/48 | F#m/48 | Bm/48 |
Bm/48 | Em/48 | F#7/48 | Bm/48 |
`;
// アメリカ民謡「線路は続くよどこまでも」(ト長調)。橋を渡る汽車。旋律は記憶で起こした
const river = `
key: G
meter: 24
bpm: 76

[A.lead]
D5/6 B4/6 D5/6 B4/6 | D5/6 E5/6 D5/6 B4/6 | G4/6 A4/6 B4/6 C5/6 | B4/12 A4/12 | D5/6 B4/6 D5/6 B4/6 | D5/6 E5/6 D5/6 B4/6 | A4/6 B4/6 A4/6 F#4/6 | G4/18 r/6 |
[A.counter]
B3/24 | B3/24 | D4/24 | D4/24 | B3/24 | B3/24 | C4/24 | B3/24 |
[A.bass]
G2/6 r/6 D3/6 r/6 | G2/6 r/6 D3/6 r/6 | G2/6 r/6 D3/6 r/6 | D3/6 r/6 A2/6 r/6 | G2/6 r/6 D3/6 r/6 | G2/6 r/6 D3/6 r/6 | D3/6 r/6 A2/6 r/6 | G2/6 r/6 D3/6 r/6 |
[A.chords]
G/24 | G/24 | G/24 | D/24 | G/24 | G/24 | D7/24 | G/24 |

[B.lead]
A4/6 A4/6 A4/6 B4/6 | C5/6 C5/6 C5/6 A4/6 | B4/6 B4/6 B4/6 C5/6 | D5/12 B4/12 | E5/6 E5/6 G5/6 E5/6 | D5/6 D5/6 B4/6 G4/6 | A4/6 B4/6 A4/6 F#4/6 | G4/18 r/6 |
[B.counter]
C4/24 | E4/24 | D4/24 | D4/24 | E4/24 | D4/24 | C4/24 | B3/24 |
[B.bass]
D3/6 r/6 A2/6 r/6 | D3/6 r/6 A2/6 r/6 | G2/6 r/6 D3/6 r/6 | G2/6 r/6 D3/6 r/6 | C3/6 r/6 G2/6 r/6 | G2/6 r/6 D3/6 r/6 | D3/6 r/6 A2/6 r/6 | G2/6 r/6 D3/6 r/6 |
[B.chords]
D7/24 | D7/24 | G/24 | G/24 | C/24 | G/24 | D7/24 | G/24 |
`;
const win = `
key: F
meter: 24
bpm: 76

[A.lead]
F4/6 A4/6 C5/6 F5/6 | [A4 C5 F5]/24 |
[A.chords]
F/24 | F/24 |
`;
const low = `
key: Bm
meter: 48
bpm: 66

[A.lead]
F#4/12 E4/12 D4/24 | B3/48 |
[A.chords]
Bm/48 | Bm/48 |
`;

export default {
  score: { port, gale, eye: port.replace('bpm: 62', 'bpm: 72'), rain: gale.replace('bpm: 88', 'bpm: 116'), river, light: port.replace('bpm: 62', 'bpm: 56'), win, low },
  plan: {
    port: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1353', 0.35]] },
      { s: 'B', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1353', 0.35], ['violins', 'x---', 0.18]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1353', 0.3]] },
    ] },
    gale: { form: [
      { s: 'A', lead: [['cellos', -24, 0.85]], bass: [['cellos', 0, 0.45]], grid: [['violins', 'x-x-x-x-', 0.16], ['timpani', 'o.......', 0.3]] },
      { s: 'A', grow: true, lead: [['violins', 0, 0.75], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345432', 0.35], ['timpani', 'o...o...', 0.4], ['swell', 'x.......', 0.25]] },
    ] },
    rain: { form: [
      { s: 'A', lead: [['horn', -12, 0.7], ['violins', 0, 0.45]], bass: [['pizz', 0, 0.85]], grid: [['snare', 'x.,,x.,,', 0.3]] },
      { s: 'A', grow: true, lead: [['trumpet', 0, 0.45], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x,,,x,,,', 0.4], ['timpani', 'o...o...', 0.35]] },
    ] },
    eye: { form: [
      { s: 'A', lead: [['violins', 0, 0.85], ['horn', -12, 0.5], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.45], ['timpani', 'o---', 0.25]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.4], ['triangle', 'x...', 0.25]] },
    ] },
    river: { form: [
      { s: 'A', lead: [['clarinet', 0, 0.65]], counter: [['horn', -12, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'x,x,', 0.18]] },
      { s: 'B', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'x,x,', 0.2], ['triangle', 'x...', 0.2]] },
      { s: 'A', lead: [['flute', 12, 0.45], ['violins', 0, 0.45]], counter: [['clarinet', 0, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.5.3.5.', 0.3], ['snare', 'x,x,', 0.15]] },
      { s: 'B', lead: [['trumpet', 0, 0.4], ['oboe', 0, 0.4]], counter: [['horn', -12, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.5.3.5.', 0.3], ['wood', 'x.o.', 0.3]] },
    ] },
    light: { form: [
      { s: 'A', lead: [['horn', -12, 0.7], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['violins', 'x---', 0.22], ['harp', '1353', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.75], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35], ['glock', 'x...', 0.2]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['horn', -12, 0.5], ['glock', 12, 0.35]], grid: [['harp', '12345678', 0.45], ['timpani', 'o---', 0.35], ['cymbal', 'x...', 0.25]] }] },
    low: { fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.75]], grid: [['violins', 'x---', 0.2]] }] },
  },
  // 玉の場所で曲が替わる
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'low';
    if (mode !== 'play') return 'port';
    if (ball.vy < -6) return null;
    if (ball.x < -25) return 'light';
    if (ball.x < 1) return 'river';
    if (ball.z < 8) return 'rain';
    if (ball.y > 8) return 'eye';
    return ball.z > 33.2 ? 'port' : 'gale';
  },
  sounds: {
    check: (s, t) => [587, 698, 880, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.07, 1.1, 0.7)),
    gust: (s, t) => { s.burst(t, 2.2, 0.3, 700); [392, 494, 587, 784, 988, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.2, 0.45)); },
    spring: (s, t) => [784, 988, 1319].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.5)),
    hit: (s, t, v) => { s.tone(140, t, 0.1, Math.min(v / 9, 1) * 0.35, 'sine', 70); s.burst(t, 0.06, Math.min(v / 9, 1) * 0.2, 800); },
    goal: (s, t) => [698, 880, 1047, 1397, 1760].forEach((f, i) => s.voice('glass', f, t + i * 0.11, 1.5, 0.8)),
  },
  world: { air: ['wind', 'sea', 'rain'], space: 0.4 },
};
