// 水の都、仮面の夜の曲。旋律は記憶から起こした（未照合）
// 1. A.マルチェッロ: オーボエ協奏曲 ニ短調 第2楽章（朝の潟と鏡の広場）
// 2. 「ヴェネツィアの謝肉祭」の民謡（パガニーニの変奏曲の主題。町・工房・踊り・花火）

const adagio = `
key: Dm
meter: 48
bpm: 52
[A.lead]
A4/36 D5/12 | D5/24 C#5/12 D5/12 | E5/36 A4/12 | F5/24 E5/12 D5/12 |
         G5/24 F5/12 E5/12 | F5/24 E5/12 D5/12 | C#5/12 D5/12 E5/12 C#5/12 | D5/48 |
[A.bass]
D2/48 | A2/48 | A2/48 | D2/48 | G2/48 | D2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | A7/48 | A7/48 | Dm/48 | Gm/48 | Dm/48 | A/48 | Dm/48 |
`;

const carnival = `
key: C
meter: 36
bpm8: 176
[A.lead]
r/30 G4/6 | C5/12 C5/6 C5/12 D5/6 | E5/12 C5/6 G4/12 G4/6 | D5/12 D5/6 D5/12 E5/6 | F5/18 D5/12 G4/6 |
         B4/12 B4/6 B4/12 C5/6 | D5/12 B4/6 G4/12 G4/6 | C5/12 C5/6 D5/12 D5/6 | E5/18 C5/12 r/6 |
[A.bass]
r/36 | C3/18 G2/18 | C3/18 G2/18 | G2/18 D3/18 | G2/18 D3/18 | G2/18 D3/18 | G2/18 D3/18 | C3/18 G2/18 | C3/36 |
[A.chords]
r/36 | C/36 | C/36 | G7/36 | G7/36 | G7/36 | G7/36 | C/36 | C/36 |
`;

const win = `
key: C
meter: 36
bpm8: 150
[A.lead]
C5/6 E5/6 G5/6 C6/18 | B5/6 G5/6 D5/6 G5/18 | C6/36 |
[A.bass]
C3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | G/36 | C/36 |
`;

export default {
  score: { main: adagio, carnival, win },
  plan: {
    // 朝もやの潟: オーボエと、櫂のような弦の分散
    main: {
      vol: 1.3,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.9]], bass: [['cellos', 0, 0.45]], grid: [['harp', 'x.x.x.x.', 0.3]], from: 0, bars: 4 },
        { s: 'A', lead: [['oboe', 0, 1]], bass: [['cellos', 0, 0.55]], grid: [['harp', 'xxxxxxxx', 0.28]], grow: true },
      ],
    },
    // 水路の町: 爪弾くマンドリンから木管へ
    town: {
      score: 'carnival', vol: 1.45,
      form: [
        { s: 'A', lead: [['mandolin', 0, 0.9]], bass: [['pizz', 0, 0.55]], grid: [['guitar', '..x.x.', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['guitar', '..x.x.', 0.35]] },
        { s: 'A', lead: [['mandolin', 0, 0.8], ['clarinet', -12, 0.5]], bass: [['pizz', 0, 0.6]], grid: [['guitar', 'x.x.x.', 0.3]], from: 0, bars: 5 },
      ],
    },
    // ガラス工房: 鉄琴のきらめき
    glass: {
      score: 'carnival', speed: 0.82, vol: 1.25,
      form: [
        { s: 'A', lead: [['glock', 12, 0.5]], from: 1, bass: [['cellos', 0, 0.45]], grid: [['celesta', 'xxxxxx', 0.25]] },
        { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', 'x.x.x.', 0.3]] },
      ],
    },
    // 鏡の広場: もう一度アダージョを、ゆっくり静かに
    mirror: {
      score: 'main', speed: 0.92, vol: 0.9,
      form: [
        { s: 'A', lead: [['violins', 0, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['celesta', 'x...x...', 0.22]] },
        { s: 'A', lead: [['oboe', 0, 0.9]], bass: [['cellos', 0, 0.45]], grid: [['harp', 'x.x.x.x.', 0.25]] },
      ],
    },
    // 踊りの輪と時計塔
    dance: {
      score: 'carnival', speed: 1.08,
      form: [
        { s: 'A', lead: [['violins', 0, 1]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '..x.x.', 0.5], ['tambourine', 'x..x..', 0.35]] },
        { s: 'A', lead: [['violins', 12, 0.7], ['mandolin', 0, 0.6]], bass: [['cellos', 0, 0.65]], grid: [['pizz', '..x.x.', 0.5], ['tambourine', 'x.xx.x', 0.35]], lift: true },
      ],
    },
    // 屋根と綱すべり、花火
    finale: {
      score: 'carnival', speed: 1.04,
      form: [
        { s: 'A', lead: [['flute', 12, 0.6], ['violins', 0, 0.9], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['mandolin', 'xxxxxx', 0.3], ['glock', 'x.....', 0.3], ['timpani', 'x.....', 0.4]] },
        { s: 'A', lead: [['trumpet', 0, 0.7], ['violins', 12, 0.6]], bass: [['trombone', 0, 0.5]], grid: [['mandolin', 'xxxxxx', 0.3], ['tambourine', 'x.xx.x', 0.3]], grow: true },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['mandolin', 0, 1], ['glock', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['harp', 'x.x.x.', 0.4], ['timpani', 'x.....', 0.5]] }] },
  },
  scene(mode, ball, want) {
    if (mode === 'won') return 'win';
    if (mode !== 'play' && mode !== 'ready') return want;
    const { x, y, z } = ball;
    if (y > 2 || z > 22) return 'finale';
    if (x > 20) return 'main';
    if (x > 8.5 && z < 9) return 'town';
    if (x > 8.5) return 'glass';
    if (Math.hypot(x - 2, z - 15) < 3.2 || x < -1.5) return 'dance';
    return 'mirror';
  },
  // 撥弦の 2 つ
  band: {
    mandolin: { short: { lo: 55, hi: 100, sec: 1.2, tap: 0.18, parts: [[1, 1, 0.8], [2, 0.75, 0.5], [3, 0.5, 0.35], [4, 0.3, 0.2], [5, 0.2, 0.15]] }, seat: [-0.25, 0.5, 0.3], centre: 74 },
    guitar: { short: { lo: 40, hi: 84, sec: 2, tap: 0.1, parts: [[1, 1, 1.5], [2, 0.55, 0.9], [3, 0.3, 0.6], [4, 0.15, 0.35]] }, seat: [0.3, 0.45, 0.3], centre: 60 },
  },
  world: { air: ['sea', 'birds'], space: 0.34 },
};
