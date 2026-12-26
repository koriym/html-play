// 墨と孔雀の夜会の曲。ショパンの前奏曲イ長調 作品28-7 と「子犬のワルツ」作品64-1、モーツァルト(1756-1791)の交響曲第40番第1楽章。
// 旋律は記憶で書き、譜面とは照合していない(記憶・未照合)。編曲は自作
const prelude = `
key: A
meter: 36
bpm: 84

[A.lead]
r/24 E4/12 | C#5/9 D5/3 B4/12 B4/12 | B4/24 C#4/12 | E5/9 F#5/3 A5/12 A5/12 |
A5/24 B4/12 | B#4/9 C#5/3 G#5/12 G#5/12 | G#5/24 G#4/12 | C#5/9 D5/3 A5/12 A5/12 |
A5/24 E4/12 | C#5/9 D5/3 B4/12 B4/12 | B4/24 E4/12 | E5/9 F#5/3 C#6/12 C#6/12 |
C#6/24 E5/12 | F#5/9 F#5/3 B5/12 B5/12 | C#5/9 D5/3 A4/12 A4/12 | A4/24 r/12 |
[A.counter]
r/36 | G#4/36 | G#4/36 | C#5/36 |
C#5/36 | E5/36 | E5/36 | E5/36 |
E5/36 | G#4/36 | G#4/36 | A#4/36 |
A#4/36 | D5/36 | G#4/36 | C#4/36 |
[A.bass]
r/36 | E2/12 E3/12 E3/12 | E2/12 E3/12 E3/12 | A2/12 E3/12 E3/12 |
A2/12 E3/12 E3/12 | E2/12 G#3/12 G#3/12 | E2/12 G#3/12 G#3/12 | A2/12 C#3/12 C#3/12 |
A2/12 E3/12 E3/12 | E2/12 E3/12 E3/12 | E2/12 E3/12 E3/12 | F#2/12 C#3/12 C#3/12 |
F#2/12 C#3/12 C#3/12 | B2/12 F#3/12 F#3/12 | E2/12 E3/12 E3/12 | A2/36 |
[A.chords]
A/36 | E7/36 | E7/36 | A/36 |
A/36 | E7/36 | E7/36 | A/36 |
A/36 | E7/36 | E7/36 | F#7/36 |
F#7/36 | Bm/36 | E7/36 | A/36 |
`;
const puppy = `
key: Db
meter: 36
bpm: 228

[A.lead]
G4/6 Ab4/6 C5/6 Bb4/6 G4/6 Ab4/6 | C5/6 Bb4/6 G4/6 Ab4/6 C5/6 Bb4/6 | G4/6 Ab4/6 C5/6 Bb4/6 G4/6 Ab4/6 | C5/6 Bb4/6 G4/6 Ab4/6 C5/6 Bb4/6 |
Ab4/6 Bb4/6 C5/6 Db5/6 Eb5/6 F5/6 | G5/6 Ab5/6 Bb5/12 Bb5/12 | Bb5/6 A5/6 Bb5/6 C6/6 Bb5/6 Ab5/6 | F5/12 Ab5/24 |
G4/6 Ab4/6 C5/6 Bb4/6 G4/6 Ab4/6 | C5/6 Bb4/6 G4/6 Ab4/6 C5/6 Bb4/6 | G4/6 Ab4/6 C5/6 Bb4/6 G4/6 Ab4/6 | C5/6 Bb4/6 G4/6 Ab4/6 C5/6 Bb4/6 |
Ab4/6 C5/6 Eb5/6 Ab5/6 C6/6 Eb6/6 | Db6/12 C6/12 Bb5/12 | Ab5/6 G5/6 F5/6 Eb5/6 C5/6 Eb5/6 | Db5/24 r/12 |
[A.bass]
Db3/12 r/24 | Db3/12 r/24 | Db3/12 r/24 | Db3/12 r/24 |
Ab2/12 r/24 | Ab2/12 r/24 | Ab2/12 r/24 | Db3/12 r/24 |
Db3/12 r/24 | Db3/12 r/24 | Db3/12 r/24 | Db3/12 r/24 |
Ab2/12 r/24 | Ab2/12 r/24 | Ab2/12 r/24 | Db3/36 |
[A.chords]
Db/36 | Db/36 | Db/36 | Db/36 |
Ab7/36 | Ab7/36 | Ab7/36 | Db/36 |
Db/36 | Db/36 | Db/36 | Db/36 |
Ab7/36 | Ab7/36 | Ab7/36 | Db/36 |
`;
const forty = `
key: Gm
meter: 48
bpm: 196

[A.lead]
r/36 Eb5/6 D5/6 | D5/12 Eb5/6 D5/6 D5/12 Eb5/6 D5/6 | D5/12 Bb5/12 r/12 Bb5/6 A5/6 | G5/12 G5/6 F5/6 Eb5/12 Eb5/6 D5/6 |
C5/12 C5/12 r/12 D5/6 C5/6 | C5/12 D5/6 C5/6 C5/12 D5/6 C5/6 | C5/12 A5/12 r/12 A5/6 G5/6 | F#5/12 F#5/6 Eb5/6 D5/12 D5/6 C5/6 |
Bb4/12 Bb4/12 r/12 Eb5/6 D5/6 | D5/12 Eb5/6 D5/6 D5/12 Eb5/6 D5/6 | D5/12 D6/12 r/12 D6/6 C6/6 | Bb5/12 Bb5/6 A5/6 G5/12 G5/6 F#5/6 |
G5/24 D5/24 | Eb5/24 C#5/24 | D5/12 G5/12 F#5/12 A5/12 | G5/24 r/24 |
[A.bass]
r/48 | G2/12 r/12 D3/12 r/12 | G2/12 r/12 D3/12 r/12 | C3/12 r/12 C2/12 r/12 |
A2/12 r/12 D3/12 r/12 | D2/12 r/12 A2/12 r/12 | D2/12 r/12 A2/12 r/12 | D3/12 r/12 D2/12 r/12 |
G2/12 r/12 D3/12 r/12 | G2/12 r/12 D3/12 r/12 | G2/12 r/12 D3/12 r/12 | C3/12 r/12 Eb3/12 r/12 |
D3/24 Bb2/24 | C3/24 A2/24 | D3/24 D2/24 | G2/24 r/24 |
[A.chords]
Gm/48 | Gm/48 | Gm/48 | Cm/48 |
D7/48 | D7/48 | D7/48 | D7/48 |
Gm/48 | Gm/48 | Gm/48 | Cm/48 |
Gm/24 Bb/24 | Cm/24 A7/24 | Gm/24 D7/24 | Gm/48 |
`;
export default {
  score: { main: prelude, puppy, forty },
  plan: {
    // 白い紙と庭。独奏の笛とハープ
    main: { form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['harp', 12, 0.6]] },
      { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['celesta', '..x.x.', 0.3, 12]] },
    ] },
    // 孔雀の扇。回る羽
    fan: { score: 'puppy', fresh: true, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['harp', '..x.x.', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.6, 's']], grid: [['harp', '..x.x.', 0.4], ['triangle', 'x.....', 0.35]] },
    ] },
    // 仮面の広間。白黒が返る
    hall: { score: 'forty', fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.9]], bass: [['cellos', 0, 0.8]], grid: [['pizz', '..x...x.', 0.45]] },
      { s: 'A', lead: [['clarinet', 0, 0.8], ['violins', -12, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['horn', 'x...,...', 0.3], ['timpani', 'o.......', 0.35]] },
    ] },
    // ろうそくの列。前奏曲をオルゴールで
    candle: { score: 'main', speed: 0.9, fresh: true, form: [
      { s: 'A', lead: [['box', 0, 0.9]], bass: [['cellos', 0, 0.4]] },
      { s: 'A', lead: [['celesta', 12, 0.7]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.6]] },
      { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135...', 0.35]] },
    ] },
    // 月の池
    moon: { score: 'main', speed: 0.85, fresh: true, form: [
      { s: 'A', lead: [['cellos', -24, 0.8]], bass: [['harp', 12, 0.5]], grid: [['harp', '1.3.5.', 0.35, 12]] },
      { s: 'A', lead: [['flute', 0, 0.7]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['celesta', '..x...', 0.25, 12]] },
      { s: 'A', lead: [['violins', 0, 0.7]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135.3.', 0.35]] },
    ] },
    // 金のしずくと額
    win: { score: 'main', fresh: true, last: true, form: [{ s: 'A', from: 8, bars: 8, lead: [['violins', 0, 0.8], ['glock', 12, 0.5]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['harp', '135135', 0.45], ['triangle', 'x.....', 0.3]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.x < 24) return 'main';
    if (b.z < 22) return b.x < 41.5 ? 'fan' : 'hall';
    return b.z < 36 ? 'candle' : 'moon';
  },
  world: { air: ['wind'], space: 0.35 },
};
