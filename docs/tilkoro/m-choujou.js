// のろしの長い壁の曲。ラヴェル「マ・メール・ロワ」の「パゴダの女王レドロネット」(1937没)と、シューベルト「未完成」(1828没)。
// どちらも記憶から書いた旋律で、楽譜とは照合していない。ラヴェルは五音の形をまねた程度で原曲と違う所がある。編曲は自作
const pagoda = `
key: F#
meter: 48
bpm: 112

[A.lead]
C#6/6 D#6/6 C#6/6 A#5/6 G#5/12 A#5/12 | C#6/6 D#6/6 C#6/6 A#5/6 G#5/24 | F#5/6 G#5/6 A#5/6 C#6/6 D#6/12 C#6/12 | A#5/6 G#5/6 A#5/6 F#5/6 G#5/24 |
C#6/6 D#6/6 C#6/6 A#5/6 G#5/12 A#5/12 | D#6/6 F#6/6 D#6/6 C#6/6 A#5/24 | G#5/6 A#5/6 C#6/6 A#5/6 G#5/6 F#5/6 D#5/12 | F#5/12 G#5/12 F#5/24 |
[A.counter]
A#4/24 G#4/24 | A#4/24 D#4/24 | C#5/24 A#4/24 | F#4/24 D#4/24 |
A#4/24 G#4/24 | C#5/24 F#4/24 | D#4/24 G#4/24 | A#4/48 |
[A.bass]
F#2/12 C#3/12 F#2/12 C#3/12 | D#2/12 A#2/12 D#2/12 A#2/12 | F#2/12 C#3/12 B2/12 F#3/12 | D#2/12 A#2/12 C#2/12 G#2/12 |
F#2/12 C#3/12 F#2/12 C#3/12 | B2/12 F#3/12 D#2/12 A#2/12 | G#2/12 D#3/12 C#2/12 G#2/12 | F#2/12 C#3/12 F#2/24 |
[A.chords]
F#6/48 | D#m7/48 | F#6/24 B/24 | D#m7/24 C#sus4/24 |
F#6/48 | B/24 D#m7/24 | G#m7/24 C#sus4/24 | F#6/48 |

[B.lead]
A#5/12 A#5/6 C#6/6 D#6/12 C#6/12 | F#6/18 D#6/6 C#6/24 | D#6/6 C#6/6 A#5/6 G#5/6 A#5/12 C#6/12 | G#5/36 r/12 |
F#5/12 F#5/6 G#5/6 A#5/12 G#5/12 | C#6/18 A#5/6 G#5/24 | A#5/6 G#5/6 F#5/6 D#5/6 F#5/12 G#5/12 | F#5/48 |
[B.counter]
F#4/48 | A#4/48 | G#4/48 | D#4/48 |
D#4/48 | F#4/48 | D#4/48 | C#4/48 |
[B.bass]
F#2/24 C#3/24 | B2/24 F#3/24 | D#3/24 A#2/24 | C#3/24 G#2/24 |
D#3/24 A#2/24 | F#2/24 C#3/24 | B2/24 C#3/24 | F#2/48 |
[B.chords]
F#6/48 | B/48 | D#m7/48 | C#sus4/48 |
D#m7/48 | F#6/48 | B/24 C#sus4/24 | F#6/48 |

[C.lead]
F#4/24 G#4/24 | D#4/36 C#4/12 | F#4/24 A#4/24 | G#4/48 |
C#5/24 A#4/24 | G#4/36 F#4/12 | D#4/24 G#4/24 | F#4/48 |
[C.counter]
C#5/48 | A#4/48 | C#5/48 | D#5/48 |
F#5/48 | D#5/48 | A#4/48 | C#5/48 |
[C.bass]
F#2/48 | D#2/48 | B2/48 | C#2/48 |
F#2/48 | D#2/48 | G#2/48 | F#2/48 |
[C.chords]
F#6/48 | D#m7/48 | B/48 | C#sus4/48 |
F#6/48 | D#m7/48 | G#m7/48 | F#6/48 |
`;
// シューベルト「未完成」第 1 楽章(1828没)。A は低い弦の冒頭主題(対旋律が上行の 3 音を受け渡す)、B は第 2 主題
const unfinished = `
key: Bm
meter: 36
bpm: 90

[A.lead]
B4/36 | C#5/24 D5/12 | B4/36 | A4/12 F#4/12 G4/12 |
D4/24 C#4/12 | F#4/36 | _/36 | _/36 |
[A.counter]
r/36 | F#4/36 | r/12 C#5/12 D5/12 | D4/24 E4/12 |
B3/24 A#3/12 | r/12 C#4/12 D4/12 | r/12 C#5/12 D5/12 | C#5/36 |
[A.bass]
B2/36 | F#2/24 B2/12 | B2/36 | D3/24 E3/12 |
B2/24 F#2/12 | F#2/36 | F#2/36 | F#2/36 |
[A.chords]
Bm/36 | F#m/24 Bm/12 | Bm/36 | D/24 Em/12 |
Bm/24 F#/12 | F#/36 | F#/36 | F#/36 |

[B.lead]
G4/12 D4/18 G4/6 | F#4/9 G4/3 A4/18 G4/6 | F#4/9 G4/3 A4/6 D4/6 E4/6 F#4/6 | G4/12 D4/24 |
G4/12 D4/18 G4/6 | G#4/9 A4/3 B4/18 A4/6 | G#4/9 A4/3 B4/6 E4/6 F#4/6 G#4/6 | A4/12 E4/18 G#4/6 |
[B.counter]
r/12 G4/12 B4/12 | A4/24 C5/12 | r/12 F#4/12 A4/12 | r/12 G4/12 B4/12 |
D5/36 | r/12 G#4/12 B4/12 | D5/36 | r/12 A4/12 C#5/12 |
[B.bass]
G2/12 D3/12 B2/12 | D3/12 A2/12 C3/12 | D3/12 A2/12 D3/12 | G2/12 D3/12 G2/12 |
G2/12 D3/12 B2/12 | E3/12 B2/12 D3/12 | E2/12 B2/12 E3/12 | A2/12 E3/12 A2/12 |
[B.chords]
G/36 | D7/36 | D7/36 | G/36 |
G/36 | E7/36 | E7/36 | A/36 |
`;
export default {
  score: {
    start: pagoda, umi: pagoda, tou: pagoda, ame: pagoda, aki: pagoda, yuki: pagoda, over: pagoda,
    noroshi: unfinished, asa: unfinished,
    win: `
key: C
meter: 48
bpm: 84

[A.lead]
G5/12 A5/6 C6/6 G5/24 | E5/6 G5/6 A5/6 C6/6 [E5 G5 C6]/24 |
[A.chords]
C/48 | C6/48 |
[A.bass]
C3/48 | C2/48 |
`,
  },
  plan: {
    start: { vol: 1.8, speed: 0.6, form: [
      { s: 'A', bars: 8, lead: [['flute', 0, 0.7]], counter: [['clarinet', 0, 0.2]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.6.', 0.35, 12]] },
      { s: 'C', lead: [['oboe', 0, 0.65]], counter: [['flute', 0, 0.2]], bass: [['cellos', 0, 0.4]], grid: [['celesta', '1...3...', 0.3, 12]] },
    ] },
    // 海と春の尾根: 笛とチェレスタ、二巡目は弦
    umi: { vol: 1.9, form: [
      { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.5.3.', 0.4, 12], ['triangle', '....x...', 0.25]] },
      { s: 'B', lead: [['oboe', -12, 0.8]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.65]], grid: [['harp', '12345678', 0.3, 12], ['wood', '..x...x.', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', ',-,-,-,-', 0.4], ['tambourine', '..x...x.', 0.25]] },
    ] },
    // 暗い塔の中: ゆっくり、オルゴールと低い弦
    tou: { vol: 1.9, speed: 0.7, form: [
      { s: 'C', lead: [['clarinet', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['box', '1...3...', 0.35, 12]] },
      { s: 'C', lead: [['celesta', 12, 0.6]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.35]] },
    ] },
    // 夕立の橋: 太鼓と速い刻み
    ame: { vol: 1.85, speed: 1.06, form: [
      { s: 'B', lead: [['violins', 0, 0.85]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.65, 's']], grid: [['pizz', '12341234', 0.4, 12], ['timpani', 'x.....x.', 0.45], ['cymbal', 'x.......', 0.2]] },
      { s: 'A', lead: [['trumpet', -12, 0.55], ['flute', 0, 0.55]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.65, 's']], grid: [['harp', '12345678', 0.35, 12], ['drum', 'x...x.x.', 0.3], ['triangle', '..x...x.', 0.25]] },
    ] },
    // 紅葉の崩れ壁: 木管
    aki: { vol: 1.9, speed: 0.85, form: [
      { s: 'C', lead: [['oboe', 0, 0.8]], counter: [['clarinet', -12, 0.35]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.-.-.-.-', 0.4], ['wood', 'x.....x.', 0.3]] },
      { s: 'A', lead: [['clarinet', -12, 0.8]], counter: [['cellos', -12, 0.25]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', ',-,-,-,-', 0.45], ['wood', '..x.x...', 0.3]] },
    ] },
    // 雪の尾根: 鈴とチェレスタ
    yuki: { vol: 1.9, speed: 0.82, form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], counter: [['flute', 0, 0.25]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.6.', 0.35, 12], ['sleigh', 'x...x...', 0.18]] },
      { s: 'C', lead: [['violins', 0, 0.6]], counter: [['glock', 12, 0.25]], bass: [['cellos', 0, 0.5]], grid: [['celesta', '1.3.5.3.', 0.3, 12]] },
    ] },
    // のろしの夜: 低い弦ひとりから、楽器が受け渡して厚くなる
    noroshi: { vol: 1.55, form: [
      { s: 'A', lead: [['cellos', -24, 0.85]], counter: [['bassoon', -12, 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.3, 12]] },
      { s: 'B', lead: [['cellos', -12, 0.8]], counter: [['horn', -12, 0.4]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.6.', 0.3, 12], ['timpani', 'x...', 0.3], ['triangle', '..x.', 0.2]] },
      { s: 'B', loud: 1.15, lead: [['violins', 0, 0.75], ['flute', 12, 0.35]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.3, 12], ['timpani', 'x.x.', 0.3], ['glock', 'x...', 0.18]] },
    ] },
    // 朝の砂漠: 同じ節を明るく、足どりをつけて
    asa: { vol: 1.5, speed: 1.25, form: [
      { s: 'A', lead: [['oboe', 0, 0.8], ['violins', 0, 0.45]], counter: [['horn', 0, 0.4]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.5.3.', 0.35, 12], ['tambourine', '..x.', 0.25]] },
      { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.45]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.35, 12], ['timpani', 'x...', 0.3], ['glock', 'x...|....', 0.2]] },
    ] },
    win: { vol: 1.0, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['glock', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45, 12], ['cymbal', 'x.......', 0.2]] }] },
    over: { vol: 1.3, speed: 0.7, fresh: true, last: true, form: [{ s: 'C', bars: 4, lead: [['clarinet', 0, 0.8]], counter: [['flute', 0, 0.2]], bass: [['cellos', 0, 0.45]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.z < -46) return 'asa';
    if (b.x < -52 || b.y > 13.8 && b.x < -44 && b.z < -36) return 'noroshi';
    if (b.z < -19) return 'yuki';
    if (b.x < -19) return 'aki';
    if (b.z < 8.8 && b.x < -3) return 'ame';
    if (b.x < 2.5) return 'tou';
    return 'umi';
  },
  world: { air: ['wind', 'birds', 'sea'], space: 0.34 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
};
