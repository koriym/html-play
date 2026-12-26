// 影の天文台の曲。モーツァルト「アヴェ・ヴェルム・コルプス」とヘンデル「パッサカリア」。旋律は記憶から書き、楽譜と照合していない
const verum = `
key: D
meter: 48
bpm: 58

[A.lead]
A4/24 D5/12 F#4/12 | A4/12 G#4/12 G4/24 | G4/24 B4/12 E4/12 | G4/12 F#4/12 r/24 |
A4/18 A4/6 A4/12 A4/12 | B4/12 C#5/12 D5/24 | D5/12 C#5/12 B4/12 G#4/12 | A4/36 r/12 |
[A.counter]
F#4/48 | E4/48 | E4/24 C#4/24 | D4/48 |
F#4/48 | G4/24 F#4/24 | E4/48 | E4/36 r/12 |
[A.bass]
D3/48 | D3/48 | A2/48 | D3/48 |
D3/48 | G2/24 D3/24 | E3/48 | A2/48 |
[A.chords]
D/48 | A7/48 | A7/48 | D/48 |
D/48 | G/24 D/24 | E7/48 | A/48 |
`;
// ヘンデル「パッサカリア」(ハープシコード組曲 ト短調 HWV432)の主題と和声を記憶で起こした。分散和音の変奏と締めは自作
const passa = `
key: Gm
meter: 48
bpm: 84

[A.lead]
D5/12 D5/9 D5/3 D5/12 D5/12 | D#5/12 D#5/9 D#5/3 D#5/12 D#5/12 | C5/12 C5/9 C5/3 C5/12 C5/12 | D5/12 D5/9 D5/3 D5/12 D5/12 |
A#4/12 A#4/9 A#4/3 A#4/12 A#4/12 | C5/12 C5/9 C5/3 C5/12 C5/12 | A4/12 A4/9 A4/3 A4/12 A4/12 | G4/48 |
[A.counter]
A#4/48 | G4/48 | A4/48 | A#4/48 |
G4/48 | A4/48 | F#4/48 | A#4/48 |
[A.bass]
G2/24 G3/24 | C3/24 C2/24 | F2/24 F3/24 | A#2/24 A#3/24 |
D#3/24 D#2/24 | A2/24 A3/24 | D3/24 D2/24 | G2/48 |
[A.chords]
Gm/48 | Cm/48 | F/48 | A#/48 |
D#/48 | Adim/48 | D7/48 | Gm/48 |

[B.lead]
D5/6 G4/6 A#4/6 D5/6 G5/6 D5/6 A#4/6 D5/6 | D#5/6 G4/6 C5/6 D#5/6 G5/6 D#5/6 C5/6 D#5/6 | C5/6 F4/6 A4/6 C5/6 F5/6 C5/6 A4/6 C5/6 | D5/6 F4/6 A#4/6 D5/6 F5/6 D5/6 A#4/6 D5/6 |
A#4/6 D#4/6 G4/6 A#4/6 D#5/6 A#4/6 G4/6 A#4/6 | C5/6 D#4/6 A4/6 C5/6 D#5/6 C5/6 A4/6 C5/6 | A4/6 D4/6 F#4/6 A4/6 D5/6 C5/6 A#4/6 A4/6 | G4/36 r/12 |
[B.counter]
A#4/48 | G4/48 | A4/48 | A#4/48 |
G4/48 | A4/48 | F#4/48 | A#4/48 |
[B.bass]
G2/12 D3/12 G3/12 D3/12 | C3/12 G3/12 C3/12 G2/12 | F2/12 C3/12 F3/12 C3/12 | A#2/12 F3/12 A#2/12 F2/12 |
D#3/12 A#2/12 D#3/12 G3/12 | A2/12 D#3/12 A3/12 D#3/12 | D3/12 A2/12 D3/12 D2/12 | G2/24 r/24 |
[B.chords]
Gm/48 | Cm/48 | F/48 | A#/48 |
D#/48 | Adim/48 | D7/48 | Gm/48 |

[C.lead]
D5/12 D5/9 D5/3 D5/12 D5/12 | C5/12 C5/9 C5/3 C5/12 C5/12 | A4/12 D5/9 D5/3 F#5/12 F#5/12 | [B4 G5]/48 |
[C.counter]
A#4/48 | G4/48 | F#4/48 | D5/48 |
[C.bass]
G2/24 G3/24 | C3/24 C2/24 | D3/24 D2/24 | G2/48 |
[C.chords]
Gm/48 | Cm/48 | D7/48 | G/48 |
`;
export default {
  score: { main: verum, passa, win: passa },
  plan: {
    // 夜明け前の広場: チェロがひとりで歌い、ホルンと弦が足される
    main: { form: [
      { s: 'A', lead: [['cellos', -12, 0.85]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1...3...', 0.3]], loud: 0.7 },
      { s: 'A', lead: [['violins', 0, 0.6], ['oboe', 0, 0.35]], counter: [['horn', -12, 0.4, 's']], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35]], grow: 0.3 },
    ] },
    // 日時計の列と柱の輪: 笛と爪弾き
    ring: { score: 'passa', speed: 0.94, form: [
      { s: 'A', lead: [['flute', 0, 0.65]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '..3...5.', 0.3]] },
      { s: 'B', lead: [['clarinet', -12, 0.7]], counter: [['flute', 0, 0.3, 's']], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.5.3.5.', 0.3]] },
    ] },
    // 大日時計の背: 弦の合奏で昇る
    climb: { score: 'passa', form: [
      { s: 'A', lead: [['violins', 0, 0.85]], counter: [['cellos', -12, 0.35, 's']], bass: [['cellos', 0, 0.75]], grow: 0.2 },
      { s: 'B', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', -12, 0.4, 's']], bass: [['cellos', 0, 0.75]], grid: [['harp', '13531353', 0.3]] },
    ] },
    // 振り子の間: 低い音が時を刻む
    swing: { score: 'passa', speed: 0.86, form: [
      { s: 'B', lead: [['bassoon', -24, 0.8]], counter: [['clarinet', -12, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x...o...', 0.4], ['triangle', '....x...', 0.25]] },
      { s: 'A', lead: [['horn', -12, 0.6], ['oboe', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'x.......', 0.35], ['wood', '..o...o.', 0.3]] },
    ] },
    // 星の椀と頂: 鍵盤と鈴、高い弦
    stars: { score: 'main', speed: 0.96, form: [
      { s: 'A', lead: [['celesta', 12, 0.75]], counter: [['violins', 0, 0.25, 's']], bass: [['cellos', 0, 0.3]], grid: [['harp', '13531353', 0.4]] },
      { s: 'A', lead: [['violins', 12, 0.55], ['flute', 0, 0.45]], counter: [['horn', -12, 0.35, 's']], bass: [['cellos', 0, 0.5]], grid: [['glock', '1.......', 0.2], ['harp', '1.5.3.5.', 0.35]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [
      { s: 'A', from: 0, bars: 4, lead: [['violins', 0, 0.9], ['trumpet', -12, 0.5]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.9]], grid: [['timpani', 'x...x...', 0.5], ['cymbal', 'x...............................', 0.3]] },
      { s: 'C', lead: [['violins', 0, 0.9], ['flute', 0, 0.5], ['glock', 12, 0.3]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.9]], grid: [['harp', '13531353', 0.5]], slow: 0.2 },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 29) return 'main';
    if (ball.x > 37) return 'ring';
    if (ball.x > 9.5) return 'climb';
    if (ball.z > 3) return 'swing';
    return 'stars';
  },
  world: { air: ['wind', 'birds'], space: 0.34 },
};
