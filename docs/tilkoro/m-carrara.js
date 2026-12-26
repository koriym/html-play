// 石の中に眠る人。アルビノーニ「オーボエ協奏曲 作品9-2」第2楽章アダージョの旋律を記憶から書いた（未照合）
const A = `key: Bb
meter: 36
bpm: 46
[A.lead]
F5/24 D5/6 Eb5/6 | F5/18 G5/3 F5/3 Eb5/6 D5/6 | Eb5/24 C5/6 D5/6 | Eb5/18 F5/3 Eb5/3 D5/6 C5/6 |
D5/12 Bb5/18 A5/6 | G5/12 F5/6 Eb5/6 D5/6 C5/6 | D5/6 Bb4/6 C5/18 Bb4/6 | Bb4/36 |
[A.bass]
Bb2/12 D3/12 F3/12 | Bb2/12 F3/12 Bb2/12 | C3/12 Eb3/12 G3/12 | F2/12 C3/12 F3/12 |
Bb2/12 D3/12 Bb2/12 | Eb3/12 C3/12 A2/12 | Bb2/12 F3/12 F2/12 | Bb2/36 |
[A.chords]
Bb/36 | Bb/36 | Cm/36 | F/36 | Bb/36 | Eb/24 Cm/12 | Bb/12 F/24 | Bb/36 |
[B.lead]
D5/12 G5/18 F5/6 | Eb5/6 D5/6 Eb5/12 C5/12 | C5/12 F5/18 Eb5/6 | D5/6 C5/6 D5/12 Bb4/12 |
G5/24 F5/6 Eb5/6 | D5/12 Eb5/6 F5/6 G5/6 A5/6 | Bb5/18 A5/6 G5/6 F5/6 | Eb5/6 D5/6 C5/18 Bb4/6 |
[B.bass]
G2/12 Bb2/12 D3/12 | C3/12 G3/12 A2/12 | F2/12 A2/12 C3/12 | Bb2/12 F3/12 D3/12 |
Eb3/12 G3/12 Bb3/12 | Bb2/12 C3/12 Eb3/12 | D3/12 Eb3/12 F3/12 | C3/12 F2/12 Bb2/12 |
[B.chords]
Gm/36 | Cm/24 F7/12 | F/36 | Bb/36 | Eb/36 | Bb/12 Cm/24 | Bb/12 Eb/12 F/12 | Cm/12 F/12 Bb/12 |
`;
const lead = (n, v, o = 0) => [[n, o, v]];
export default {
  score: { main: A },
  plan: {
    // 夜明け。弦の波の上にオーボエ
    main: { vol: 0.95, form: [
      { s: 'A', lead: lead('oboe', 0.9), grid: [['violins', 'x.......x.......x.......x.......', 0.14]], bass: lead('cellos', 0.4), from: 0, grow: true },
      { s: 'B', lead: lead('oboe', 0.85), grid: [['harp', 'x.x.x.x.x.x.x.x.x.', 0.25]], bass: lead('cellos', 0.45) },
      { s: 'A', lead: [['flute', 0, 0.6], ['violins', 0, 0.25]], grid: [['harp', 'x..x..x..x..', 0.22]], bass: lead('bassoon', 0.35) },
    ] },
    // 帆船。ハープがさざ波になり、ホルンが支える
    sail: { score: "main", vol: 0.95, form: [
      { s: 'B', lead: [['violins', 0, 0.55], ['flute', 0, 0.4]], grid: [['harp', 'xxxxxxxxxxxxxxxxxx', 0.2], ['horn', 'x.................', 0.18]], bass: lead('cellos', 0.5), grow: true },
      { s: 'A', lead: lead('horn', 0.6, -12), grid: [['harp', 'x.x.x.x.x.x.', 0.25], ['triangle', 'x.................', 0.15]], bass: lead('cellos', 0.45) },
    ] },
    // 工房。のみの音のような小さな打ち込み
    shop: { score: "main", vol: 0.95, form: [
      { s: 'A', lead: lead('cellos', 0.65, -24), grid: [['wood', 'x.....x...x.', 0.14], ['pizz', 'x.x.x.x.x.x.', 0.22]], bass: lead('cellos', 0.3) },
      { s: 'B', lead: lead('oboe', 0.85), grid: [['celesta', 'x..x..x..x..', 0.16], ['wood', 'x.....x.....', 0.12]], bass: lead('cellos', 0.45) },
    ] },
    // 広場の夕方。全員でゆっくり
    eve: { score: "main", vol: 1, form: [
      { s: 'A', lead: [['oboe', 0, 0.8], ['violins', 0, 0.4]], grid: [['harp', 'x..x..x..x..', 0.22], ['horn', 'x.................', 0.2]], bass: [['cellos', 0, 0.5], ['bassoon', 0, 0.25]], grow: true },
      { s: 'B', lead: lead('violins', 0.6), grid: [['harp', 'x.x.x.x.x.x.x.x.x.', 0.2], ['horn', 'x.................', 0.22]], bass: lead('cellos', 0.55) },
    ] },
    win: { score: "main", fresh: true, last: true, form: [{ s: 'A', from: 4, bars: 4, lead: [['oboe', 0, 0.9], ['celesta', 1, 0.3]], grid: [['harp', 'xxxxxxxxxxxx', 0.2]], bass: lead('cellos', 0.55) }] },
  },
  scene(mode, ball) {
    if (mode === "clear" || mode === "won") return "win";
    if (mode !== "play") return "main";
    if (!ball) return 'main';
    if (ball.z > 44.5) return 'eve';
    if (ball.z >= 22) return 'shop';
    if (ball.x > 26 && ball.x < 46) return 'sail';
    return 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.5 },
};
