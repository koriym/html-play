// 窓からひとすじの光の曲。旋律はどれも記憶から書いたもので、楽譜との照合はしていない
export default {
  score: {
    // バッハ リュートの前奏曲 ハ短調 BWV 999
    main: `
key: Cm
meter: 36
bpm: 66

[A.lead]
r/6 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 | r/6 C4/3 F4/3 G#4/3 F4/3 C4/3 F4/3 G#4/3 F4/3 C4/3 F4/3 | r/6 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 | r/6 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 | r/6 C4/3 D#4/3 G#4/3 D#4/3 C4/3 D#4/3 G#4/3 D#4/3 C4/3 D#4/3 | r/6 C4/3 D4/3 F#4/3 D4/3 C4/3 D4/3 F#4/3 D4/3 C4/3 D4/3 |
[A.bass]
C3/36 | C3/36 | C3/36 | C3/36 | C3/36 | C3/36 |
[A.chords]
Cm/36 | Fm/C/36 | G/C/36 | Cm/36 | G#/C/36 | D7/C/36 |
[B.lead]
r/6 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 | r/6 A#3/3 D4/3 G4/3 D4/3 A#3/3 D4/3 G4/3 D4/3 A#3/3 D4/3 | r/6 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 | r/6 B3/3 D4/3 F4/3 D4/3 B3/3 D4/3 F4/3 D4/3 B3/3 D4/3 | r/6 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 G4/3 D#4/3 C4/3 D#4/3 | r/6 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 G4/3 D4/3 B3/3 D4/3 |
[B.bass]
B2/36 | A#2/36 | G#2/36 | G2/36 | G2/36 | G2/36 |
[B.chords]
G/36 | Gm/A#/36 | G#maj7/36 | G7/36 | Cm/G/36 | G/36 |
`,
    // ペツォールト メヌエット ト長調 (BWV Anh.114)
    hall: `
key: G
meter: 36
bpm: 116

[A.lead]
D5/12 G4/6 A4/6 B4/6 C5/6 | D5/12 G4/12 G4/12 | E5/12 C5/6 D5/6 E5/6 F#5/6 | G5/12 G4/12 G4/12 | C5/12 D5/6 C5/6 B4/6 A4/6 | B4/12 C5/6 B4/6 A4/6 G4/6 | F#4/12 G4/6 A4/6 B4/6 G4/6 | A4/36 |
D5/12 G4/6 A4/6 B4/6 C5/6 | D5/12 G4/12 G4/12 | E5/12 C5/6 D5/6 E5/6 F#5/6 | G5/12 G4/12 G4/12 | C5/12 D5/6 C5/6 B4/6 A4/6 | B4/12 C5/6 B4/6 A4/6 G4/6 | A4/12 B4/6 A4/6 G4/6 F#4/6 | G4/36 |
[A.bass]
G3/24 A3/12 | B3/36 | C4/36 | B3/36 | A3/36 | G3/36 | D3/12 B3/12 G3/12 | D4/12 D3/6 C4/6 B3/6 A3/6 |
B3/24 A3/12 | G3/12 B3/12 G3/12 | C4/36 | B3/12 C4/6 B3/6 A3/6 G3/6 | A3/24 F#3/12 | G3/24 B3/12 | C4/12 D4/12 D3/12 | G3/24 G2/12 |
[A.chords]
G/36 | G/36 | C/36 | G/36 | Am/36 | G/36 | D/36 | D/36 |
G/36 | G/36 | C/36 | G/36 | Am/36 | G/36 | D7/36 | G/36 |

[B.lead]
B5/12 G5/6 A5/6 B5/6 G5/6 | A5/12 D5/6 E5/6 F#5/6 D5/6 | G5/12 E5/6 F#5/6 G5/6 D5/6 | C#5/12 B4/6 C#5/6 A4/12 | A4/6 B4/6 C#5/6 D5/6 E5/6 F#5/6 | G5/12 F#5/12 E5/12 | F#5/12 A4/12 C#5/12 | D5/36 |
D5/12 G4/6 F#4/6 G4/12 | E5/12 G4/6 F#4/6 G4/12 | D5/12 C5/12 B4/12 | A4/6 G4/6 F#4/6 G4/6 A4/12 | D4/6 E4/6 F#4/6 G4/6 A4/6 B4/6 | C5/12 B4/12 A4/12 | B4/6 D5/6 G4/12 F#4/12 | G4/36 |
[B.bass]
G3/36 | F#3/36 | E3/24 G3/12 | A3/24 A2/12 | A3/36 | B3/12 D4/12 C#4/12 | D4/12 F#3/12 A3/12 | D4/12 D3/12 C4/12 |
B3/36 | C4/36 | B3/12 A3/12 G3/12 | D4/24 r/12 | r/12 D3/12 F#3/12 | E3/12 G3/12 F#3/12 | G3/12 B2/12 D3/12 | G3/24 G2/12 |
[B.chords]
G/36 | D/36 | Em/36 | A/36 | A7/36 | G/24 A/12 | D/24 A7/12 | D/36 |
G/36 | C/36 | G/36 | D/36 | D7/36 | C/36 | G/24 D/12 | G/36 |
`,
    // メヌエット ト短調 (BWV Anh.115)
    map: `
key: Gm
meter: 36
bpm: 108

[A.lead]
A#5/12 A5/12 G5/12 | A5/12 D5/12 D5/12 | G5/12 G4/6 A4/6 A#4/6 C5/6 | D5/36 | D#5/12 D#5/6 F5/6 G5/6 D#5/6 | D5/12 D5/6 D#5/6 F5/6 D5/6 | C5/12 D5/6 C5/6 A#4/6 C5/6 | A4/36 |
A#5/12 A5/12 G5/12 | A5/12 D5/12 D5/12 | G5/12 G4/6 A4/6 A#4/6 C5/6 | D5/36 | D#5/12 D#5/6 F5/6 G5/6 D#5/6 | D5/12 D5/6 D#5/6 F5/6 D5/6 | C5/12 A#4/12 A4/12 | G4/36 |
[A.bass]
G3/36 | F#3/36 | G3/24 G2/12 | D3/12 F#3/12 A3/12 | C4/36 | A#3/36 | A3/36 | D3/24 r/12 |
G3/36 | F#3/36 | G3/24 G2/12 | D3/24 D4/12 | C4/36 | A#3/36 | D#3/12 D3/24 | G2/36 |
[A.chords]
Gm/36 | D/36 | Gm/36 | D/36 | Cm/36 | A#/36 | Am/36 | D/36 |
Gm/36 | D/36 | Gm/36 | D/36 | Cm/36 | A#/36 | Cm/12 D7/24 | Gm/36 |
`,
    win: `
key: G
meter: 36
bpm: 112

[A.lead]
D5/6 G5/6 B5/6 D6/6 B5/6 G5/6 | [B4 D5 G5]/36 |
[A.bass]
G3/36 | G2/36 |
[A.chords]
G/36 | G/36 |
`,
  },
  plan: {
    // 夜明け前の台所。リュートの代わりにハープ
    main: { vol: 0.9, form: [
      { s: 'A', lead: [['harp', 0, 0.75]], bass: [['cellos', 0, 0.3]] },
      { s: 'B', lead: [['harp', 0, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['celesta', 'o..', 0.25, 24]] },
    ] },
    // 朝の市松の床と赤い卓布。チェンバロから笛と弦へ
    hall: { vol: 1.9, form: [
      { s: 'A', lead: [['harpsichord', 0, 0.75]], bass: [['harpsichord', 0, 0.55]] },
      { s: 'B', lead: [['flute', 0, 0.55]], bass: [['pizz', 0, 0.6]], grid: [['harpsichord', '.35', 0.25]] },
      { s: 'A', lead: [['oboe', 0, 0.55], ['harpsichord', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['triangle', 'x..', 0.2]] },
    ] },
    // 地図の海。低い笛とファゴット、波のハープ
    map: { vol: 1.5, form: [
      { s: 'A', lead: [['clarinet', -12, 0.65]], bass: [['pizz', 0, 0.65]], grid: [['harp', '135', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.6]], bass: [['bassoon', 0, 0.55]], grid: [['harp', '135', 0.3], ['wood', 'x..', 0.2]] },
      { s: 'A', lead: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.55]], grid: [['harpsichord', '.35', 0.3]] },
    ] },
    // 昼から夕方の机。同じメヌエットをゆっくり、鈴の音で
    desk: { score: 'hall', speed: 0.72, vol: 2.1, form: [
      { s: 'B', lead: [['celesta', 0, 0.55]], bass: [['cellos', 0, 0.35]] },
      { s: 'A', lead: [['box', 12, 0.45], ['clarinet', -12, 0.3]], bass: [['pizz', 0, 0.45]], grid: [['harp', '135', 0.3]] },
    ] },
    // 窓の外。全合奏
    sky: { score: 'hall', speed: 0.92, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['horn', 'x--', 0.35], ['timpani', 'o..', 0.3]] },
      { s: 'B', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.75]], grid: [['horn', 'x--', 0.35], ['glock', '135', 0.2]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 12, 0.5], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x--', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 38 && ball.y > 8.5 || ball.x > 63.5 && ball.z > 36) return 'sky';
    if (ball.x > 45 && ball.z > 20) return 'desk';
    if (ball.z > 14) return 'map';
    return ball.x > 12.5 ? 'hall' : 'main';
  },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 },
  },
  world: { space: 0.4 },
};
