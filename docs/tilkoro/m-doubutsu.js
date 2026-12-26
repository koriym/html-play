// 眠った動物園の曲。「グリーンスリーブス」(16 世紀イングランドの古い歌、作者不詳)。旋律は記憶で書いた(未照合)。
// 夜は短調で場所ごとに楽器を替え、夜明けは同じ旋律を長調にする
export default {
  score: {
    main: `
key: Am
meter: 36
bpm8: 138

[A.lead]
r/30 A4/6 | C5/12 D5/6 E5/9 F#5/3 E5/6 | D5/12 B4/6 G4/9 A4/3 B4/6 | C5/12 A4/6 A4/9 G#4/3 A4/6 | B4/12 G#4/6 E4/12 A4/6 | C5/12 D5/6 E5/9 F#5/3 E5/6 | D5/12 B4/6 G4/9 A4/3 B4/6 | C5/9 B4/3 A4/6 G#4/9 F#4/3 G#4/6 | A4/18 A4/12 r/6 |
[A.counter]
r/36 | E4/36 | D4/36 | E4/36 | E4/18 D4/18 | C4/36 | D4/36 | C4/18 B3/18 | C4/36 |
[A.bass]
A2/36 | A2/18 E3/18 | G2/18 D3/18 | A2/18 E3/18 | E2/18 B2/18 | A2/18 E3/18 | G2/18 D3/18 | A2/18 E2/18 | A2/36 |
[A.chords]
Am/36 | Am/36 | G/36 | Am/36 | E/36 | Am/36 | G/36 | Am/18 E/18 | Am/36 |
[B.lead]
G5/18 G5/9 F#5/3 E5/6 | D5/12 B4/6 G4/9 A4/3 B4/6 | C5/12 A4/6 A4/9 G#4/3 A4/6 | B4/12 G#4/6 E4/18 | G5/18 G5/9 F#5/3 E5/6 | D5/12 B4/6 G4/9 A4/3 B4/6 | C5/9 B4/3 A4/6 G#4/9 F#4/3 G#4/6 | A4/18 A4/18 |
[B.counter]
E4/36 | D4/36 | C4/36 | B3/36 | E4/36 | D4/36 | C4/18 B3/18 | C4/36 |
[B.bass]
C3/18 G3/18 | G2/18 D3/18 | A2/18 E3/18 | E2/18 B2/18 | C3/18 G3/18 | G2/18 D3/18 | A2/18 E2/18 | A2/36 |
[B.chords]
C/36 | G/36 | Am/36 | E/36 | C/36 | G/36 | Am/18 E/18 | Am/36 |
`,
    win: `
key: A
meter: 36
bpm8: 132

[A.lead]
r/30 A4/6 | C#5/12 D5/6 E5/9 F#5/3 E5/6 | D5/12 B4/6 G#4/9 A4/3 B4/6 | C#5/12 A4/6 A4/9 G#4/3 A4/6 | B4/12 G#4/6 E4/12 A4/6 | C#5/12 D5/6 E5/9 F#5/3 E5/6 | D5/12 B4/6 G#4/9 A4/3 B4/6 | C#5/9 B4/3 A4/6 G#4/9 F#4/3 G#4/6 | A4/18 A4/12 r/6 |
[A.counter]
r/36 | E4/36 | D4/36 | E4/36 | E4/18 D4/18 | C#4/36 | D4/36 | C#4/18 B3/18 | C#4/36 |
[A.bass]
A2/36 | A2/18 E3/18 | G#2/18 D3/18 | A2/18 E3/18 | E2/18 B2/18 | A2/18 E3/18 | G#2/18 D3/18 | A2/18 E2/18 | A2/36 |
[A.chords]
A/36 | A/36 | E/36 | A/36 | E/36 | A/36 | E/36 | A/18 E/18 | A/36 |
[B.lead]
G#5/18 G#5/9 F#5/3 E5/6 | D5/12 B4/6 G#4/9 A4/3 B4/6 | C#5/12 A4/6 A4/9 G#4/3 A4/6 | B4/12 G#4/6 E4/18 | G#5/18 G#5/9 F#5/3 E5/6 | D5/12 B4/6 G#4/9 A4/3 B4/6 | C#5/9 B4/3 A4/6 G#4/9 F#4/3 G#4/6 | A4/18 A4/18 |
[B.counter]
E4/36 | D4/36 | C#4/36 | B3/36 | E4/36 | D4/36 | C#4/18 B3/18 | C#4/36 |
[B.bass]
C#3/18 G#3/18 | G#2/18 D3/18 | A2/18 E3/18 | E2/18 B2/18 | C#3/18 G#3/18 | G#2/18 D3/18 | A2/18 E2/18 | A2/36 |
[B.chords]
C#m/36 | E/36 | A/36 | E/36 | C#m/36 | E/36 | A/18 E/18 | A/36 |
`,
  },
  plan: {
    // 門: オルゴールが回る
    main: { form: [
      { s: 'A', lead: [['box', 12, 0.8]], grid: [['harp', '1..3..', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', '123.3.', 0.45]] },
      { s: 'A', lead: [['clarinet', 0, 0.8]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['box', '...5..', 0.35]] },
    ] },
    // ゾウの丘: 低い弦がゆっくり歌う
    hill: { score: 'main', speed: 0.9, form: [
      { s: 'A', lead: [['cellos', -12, 0.85]], counter: [['horn', 0, 0.25]], grid: [['harp', '1.2.3.', 0.45]] },
      { s: 'B', lead: [['horn', -12, 0.7]], counter: [['violins', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123432', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['celesta', '..1..3', 0.3, 12]] },
    ] },
    // 夜の森: 木の音と笛
    wood: { score: 'main', form: [
      { s: 'A', lead: [['bassoon', -12, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x..,..', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.7]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x.,x.,', 0.3], ['celesta', '....5.', 0.3, 12]] },
      { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.', 0.35]] },
    ] },
    // 氷: 鉄琴とチェレスタ
    ice: { score: 'main', speed: 1.14, form: [
      { s: 'A', lead: [['celesta', 12, 0.85]], bass: [['pizz', 0, 0.75]], grid: [['harp', '123432', 0.45, 12]] },
      { s: 'B', lead: [['glock', 12, 0.6], ['flute', 12, 0.5]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['triangle', 'x.....', 0.4], ['harp', '13.13.', 0.4]] },
    ] },
    // キリンの家: 暖かい弦
    barn: { score: 'main', form: [
      { s: 'B', lead: [['violins', 0, 0.8]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123432', 0.45]] },
      { s: 'A', lead: [['flute', 12, 0.65]], counter: [['cellos', 0, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.', 0.45]] },
    ] },
    win: { fresh: true, last: true, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], counter: [['violins', 0, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['harp', '123432', 0.5]], grow: true },
      { s: 'B', lead: [['violins', 12, 0.8], ['horn', 0, 0.5]], counter: [['cellos', 0, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['harp', '123456', 0.5], ['glock', 'x.....', 0.35, 12], ['timpani', 'x.....', 0.5]] },
      { s: 'B', lead: [['trumpet', 0, 0.55], ['violins', 12, 0.75]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['harp', '123432', 0.45], ['triangle', 'x..x..', 0.3]] },
      { s: 'A', lead: [['box', 12, 0.7]], counter: [['violins', 0, 0.3]], grid: [['harp', '1.3.5.', 0.4]], slow: 1.1 },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const { x, z } = ball;
    return x > 30.5 ? 'barn' : z > 31 && x > 4 ? 'ice' : z > 21.5 ? 'wood' : z > 7 ? 'hill' : 'main';
  },
  world: { air: ['crickets', 'wind'], space: 0.45 },
};
