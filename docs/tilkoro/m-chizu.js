// 白い地図の曲。全部自作（既存の曲との照合はしていない）。
// 同じ主題を、笛 1 本から始めて、場所が進むごとに楽器を足していく。
const theme = `
key: D
meter: 48
bpm: 96

[A.lead]
D5/12 F#5/6 A5/6 A5/18 B5/6 | A5/24 F#5/12 E5/12 | D5/12 E5/12 F#5/12 A5/12 | E5/36 r/12 |
B5/12 A5/6 F#5/6 D5/24 | G5/12 F#5/6 E5/6 B4/24 | A4/12 D5/12 F#5/12 E5/12 | D5/36 r/12 |
[A.counter]
F#4/48 | F#4/24 E4/24 | F#4/24 A4/24 | C#5/48 |
D5/24 B4/24 | B4/24 G4/24 | F#4/24 G4/24 | F#4/48 |
[A.bass]
D3/24 A2/24 | D3/24 A2/24 | D3/24 F#3/24 | A2/24 E3/24 |
B2/24 F#3/24 | G2/24 E3/24 | A2/24 A2/24 | D3/24 A2/24 |
[A.chords]
D/48 | D/24 A/24 | D/48 | A/48 |
Bm/48 | G/24 Em/24 | D/24 A7/24 | D/48 |

[B.lead]
F#5/18 G5/6 A5/12 D6/12 | C#6/24 A5/24 | B5/18 A5/6 G5/12 B5/12 | A5/48 |
G5/18 F#5/6 E5/12 G5/12 | F#5/24 D5/24 | E5/12 F#5/12 G5/12 C#5/12 | D5/48 |
[B.counter]
A4/48 | A4/48 | D5/48 | F#4/48 |
B4/48 | B4/48 | G4/24 A4/24 | F#4/48 |
[B.bass]
D3/24 F#3/24 | A2/24 E3/24 | G2/24 D3/24 | D3/24 A2/24 |
E3/24 B2/24 | B2/24 F#3/24 | E3/24 A2/24 | D3/48 |
[B.chords]
D/48 | A/48 | G/48 | D/48 |
Em/48 | Bm/48 | Em/24 A7/24 | D/48 |
`;

const part = (form, speed = 1) => ({ score: 'main', speed, form });

export default {
  score: {
    main: theme,
    win: `
key: D
meter: 48
bpm: 92

[A.lead]
D5/12 F#5/6 A5/6 A5/18 B5/6 | A5/12 B5/12 C#6/12 E6/12 | D6/48 | D6/48 |
[A.counter]
F#4/48 | G4/24 A4/24 | [F#4 A4]/48 | [F#4 A4]/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D3/48 | D2/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`,
  },
  plan: {
    // 白い紙: 笛 1 本
    main: { form: [{ s: 'A', lead: [['flute', 0, 0.8]] }, { s: 'B', lead: [['flute', 0, 0.8]] }] },
    // 森と村: はじく低音とハープが加わる
    forest: part([
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'B', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['box', 'x...,...', 0.3]] },
    ], 1.04),
    // 山と風: クラリネットと弦
    mountain: part([
      { s: 'B', lead: [['clarinet', 0, 0.8]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1352', 0.4], ['triangle', '....x...', 0.4]] },
      { s: 'A', lead: [['oboe', 0, 0.7], ['flute', 12, 0.3]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1352', 0.4]] },
    ], 1.06),
    // 川と町: ホルンと小太鼓
    river: part([
      { s: 'A', lead: [['violins', 0, 0.75], ['clarinet', 0, 0.35]], counter: [['horn', 0, 0.45]], bass: [['bassoon', 0, 0.6], ['pizz', 0, 0.5]], grid: [['snare', 'x.,,x.,,', 0.3], ['box', 'x...,...', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.4]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['tambourine', '..x...x.', 0.3]] },
    ], 1.1),
    // 海と方位盤: 全部
    sea: part([
      { s: 'B', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.45]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7], ['trombone', 0, 0.35]], grid: [['timpani', 'o...f...', 0.4], ['glock', '1...3...', 0.3], ['harp', '12345432', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.45]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.......', 0.4], ['harp', '12345432', 0.4], ['triangle', '....x...', 0.4]] },
    ], 1.1),
    // 1 枚の古地図
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['glock', 0, 0.4], ['trumpet', -12, 0.35]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.45], ['timpani', 'o.......', 0.4], ['cymbal', '....x...|........|x.......|........', 0.25]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x >= 26 || b.z > 28 || (b.x > 15 && b.z > 21.3)) return 'sea';
    if (b.z > 14.5) return 'river';
    if (b.x > 12) return 'mountain';
    return b.x > -3 ? 'forest' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.32 },
};
