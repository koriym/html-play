// 「船の階段」の曲。旋律は作曲者が 1955 年より前に亡くなったクラシックを、記憶から写したもの(譜面とは未照合)。
export default {
  score: {
    // ブラームス交響曲第1番 第4楽章の主題(前の8小節は記憶で起こし、後ろの8小節は自作)
    brahms: `
key: C
meter: 48
bpm: 72

[A.lead]
C5/18 B4/6 C5/12 A4/12 | G4/12 C5/24 D5/12 | E5/12 D5/6 E5/6 F5/12 D5/12 | D5/36 G4/12 | C5/18 B4/6 C5/12 A4/12 | G4/12 C5/24 D5/12 | E5/12 F5/12 D5/12 E5/12 | C5/48 |
[A.counter]
E4/48 | E4/24 G4/24 | G4/24 A4/24 | B4/48 | E4/24 F4/24 | E4/48 | G4/24 B4/24 | E4/48 |
[A.bass]
C3/24 F3/24 | C3/24 E3/24 | C3/24 D3/24 | G2/48 | C3/24 F3/24 | C3/24 A2/24 | G2/24 G2/24 | C3/48 |
[A.chords]
C/24 F/24 | C/48 | C/24 Dm/24 | G/48 | C/24 F/24 | C/24 Am/24 | C/24 G7/24 | C/48 |

[B.lead]
E5/18 D5/6 E5/12 C5/12 | B4/12 E5/24 F5/12 | G5/18 F5/6 E5/12 C5/12 | D5/48 | A5/18 G5/6 F5/12 D5/12 | G5/18 F5/6 E5/12 C5/12 | F5/12 E5/12 D5/12 B4/12 | C5/48 |
[B.counter]
G4/48 | G4/48 | C5/48 | B4/48 | F4/48 | G4/48 | A4/24 G4/24 | E4/48 |
[B.bass]
C3/24 A2/24 | E3/24 D3/24 | C3/24 E3/24 | G2/48 | D3/24 F3/24 | C3/24 E3/24 | F3/24 G2/24 | C3/48 |
[B.chords]
C/24 Am/24 | Em/24 G/24 | C/48 | G/48 | Dm/48 | C/48 | F/24 G7/24 | C/48 |
`,
    // スメタナ「モルダウ」(6/8)
    moldau: `
key: Em
meter: 36
bpm8: 190

[A.lead]
E4/12 F#4/6 G4/12 A4/6 | B4/12 B4/6 B4/18 | C5/18 C5/18 | B4/36 |
A4/18 A4/12 A4/6 | G4/18 G4/18 | F#4/12 F#4/6 F#4/12 F#4/6 | E4/36 |
[A.bass]
E2/18 B2/18 | E2/18 B2/18 | A2/18 E3/18 | E2/18 B2/18 | A2/18 E3/18 | E2/18 B2/18 | B2/18 F#2/18 | E2/36 |
[A.chords]
Em/36 | Em/36 | Am/36 | Em/36 | Am/36 | Em/36 | B7/36 | Em/36 |
`,
    // 水が下りる側は、同じ旋律を長調で
    home: `
key: E
meter: 36
bpm8: 176

[A.lead]
E4/12 F#4/6 G#4/12 A4/6 | B4/12 B4/6 B4/18 | C#5/18 C#5/18 | B4/36 |
A4/18 A4/12 A4/6 | G#4/18 G#4/18 | F#4/12 F#4/6 F#4/12 F#4/6 | E4/36 |
[A.bass]
E2/18 B2/18 | E2/18 B2/18 | A2/18 E3/18 | E2/18 B2/18 | A2/18 E3/18 | E2/18 B2/18 | B2/18 F#2/18 | E2/36 |
[A.chords]
E/36 | E/36 | A/36 | E/36 | A/36 | E/36 | B7/36 | E/36 |
`,
    // ビゼー「カルメン」ハバネラ
    habanera: `
key: Dm
meter: 24
bpm: 70

[A.lead]
D5/12 C#5/12 | C5/4 C5/4 C5/4 B4/6 Bb4/6 | A4/6 A4/6 A4/6 G#4/6 | G4/4 A4/4 G4/4 F4/6 G4/6 |
F4/12 E4/12 | D5/12 C#5/12 | C5/4 C5/4 C5/4 B4/6 Bb4/6 | A4/4 Bb4/4 A4/4 G4/6 F4/6 | E4/4 F4/4 E4/4 D4/6 E4/6 | D4/24 |
[A.bass]
D2/9 A2/3 F3/6 A2/6 | D2/9 A2/3 F3/6 A2/6 | D2/9 A2/3 F3/6 A2/6 | A2/9 E3/3 C#4/6 E3/6 |
D2/9 A2/3 F3/6 A2/6 | D2/9 A2/3 F3/6 A2/6 | D2/9 A2/3 F3/6 A2/6 | D2/9 A2/3 F3/6 A2/6 | A2/9 E3/3 C#4/6 E3/6 | D2/9 A2/3 F3/6 A2/6 |
[A.chords]
Dm/24 | Dm/24 | Dm/24 | A7/24 | Dm/24 | Dm/24 | Dm/24 | Dm/24 | A7/24 | Dm/24 |
`,
    // モーツァルト交響曲第25番 第1楽章の冒頭(4小節は記憶で起こし、後ろの4小節は自作)
    storm: `
key: Gm
meter: 48
bpm: 116

[A.lead]
G4/6 G4/12 G4/12 G4/12 G4/6 | D4/6 D4/12 D4/12 D4/12 D4/6 | D#4/6 D#4/12 D#4/12 D#4/12 D#4/6 | F#4/6 F#4/12 F#4/12 F#4/12 F#4/6 | G4/12 A#4/12 D5/12 G5/12 | F#5/6 G5/6 A5/6 F#5/6 D5/24 | D#5/12 C5/12 A4/12 F#4/12 | G4/36 r/12 |
[A.bass]
G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 | F#2/6 F#3/6 F#2/6 F#3/6 F#2/6 F#3/6 F#2/6 F#3/6 | G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 | D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 | G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 G2/6 G3/6 | D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 | D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 D2/6 D3/6 | G2/48 |
[A.chords]
Gm/48 | D/48 | Cm/48 | D7/48 | Gm/48 | D/48 | D7/48 | Gm/48 |
`,
    win: `
key: C
meter: 48
bpm: 76

[A.lead]
C5/18 B4/6 C5/12 A4/12 | G4/12 C5/24 D5/12 | [E5 G5 C6]/48 |
[A.chords]
C/24 F/24 | C/24 G7/24 | C/48 |
`,
  },
  plan: {
    // 夜明けの港
    port: { score: 'brahms', vol: 1.6, form: [
      { s: 'A', loud: 0.85, lead: [['oboe', 0, 0.85]], bass: [['cellos', 0, 0.4]], grid: [['violins', ',---,---', 0.22]] },
      { s: 'B', lead: [['flute', 0, 0.7]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.45]] },
    ] },
    // 水門。低い弦から始めて、水が満ちるほど大きく
    lock: { score: 'moldau', vol: 0.95, form: [
      { s: 'A', grow: true, lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123432', 0.55], ['timpani', 'o-----', 0.3]] },
      { s: 'A', lead: [['violins', 12, 0.65], ['horn', 0, 0.55]], bass: [['cellos', 0, 0.8]], grid: [['clarinet', '135135', 0.3, 0], ['cymbal', 'x.....|......|......|......', 0.3]] },
    ] },
    // 湖の島。ハバネラ
    lake: { score: 'habanera', vol: 1.25, form: [
      { s: 'A', lead: [['clarinet', 0, 0.85]], bass: [['pizz', 0, 0.85]], grid: [['harp', '..x.x.', 0.3], ['tambourine', 'x..xx.', 0.25]] },
      { s: 'A', lead: [['flute', 12, 0.6], ['oboe', 0, 0.45]], bass: [['pizz', 0, 0.85]], grid: [['wood', 'x..xx.', 0.4]] },
    ] },
    // 切り通し。低い弦でゆっくり
    cut: { score: 'brahms', speed: 0.92, form: [
      { s: 'A', lead: [['cellos', -24, 0.9]], counter: [['horn', -12, 0.4]], bass: [['cellos', -12, 0.45]], grid: [['timpani', 'o.......', 0.35]] },
    ] },
    squall: { score: 'storm', form: [
      { s: 'A', lead: [['trumpet', 0, 0.55], ['horn', -12, 0.6]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.o.o.o.', 0.45], ['violins', '~...~...', 0.28], ['cymbal', 'x.......|........', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['oboe', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o...o...', 0.45], ['violins', '~...~...', 0.3]] },
    ] },
    down: { score: 'home', form: [
      { s: 'A', lead: [['flute', 12, 0.6], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['harp', '543212', 0.55]] },
    ] },
    // 夕日の海
    west: { score: 'brahms', form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['horn', -12, 0.5]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['oboe', 0, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['harp', '12345432', 0.45], ['horn', 'x-------', 0.3]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.45], ['glock', 12, 0.35]], grid: [['horn', 'x-------', 0.4], ['timpani', 'o...o...|o...o...|rrrrrrrr', 0.3], ['harp', '12345678', 0.4]] }] },
  },
  // 場所で曲を替える。落ちている間はそのまま
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'port';
    if (ball.vy < -6) return null;
    if (ball.z > 40) return 'port';
    if (ball.x > -8) return 'lock';
    if (ball.x > -38) return 'lake';
    if (ball.z > -3) return 'cut';
    if (ball.z > -28) return 'squall';
    return ball.z > -47 ? 'down' : 'west';
  },
  world: { air: ['sea', 'birds'], space: 0.3 },
};
