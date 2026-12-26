// 傘をたたむ市場の曲。旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // 朝の運河と夜の川: チャイコフスキー『四季』6月「舟歌」
    main: `
key: Gm
meter: 48
bpm: 76

[A.lead]
D4/12 G4/12 A4/12 Bb4/12 | C5/12 D5/36 | Eb5/12 D5/12 C5/12 Bb4/12 | A4/36 r/12 |
D4/12 A4/12 Bb4/12 C5/12 | D5/12 Eb5/36 | F5/12 Eb5/12 D5/12 C5/12 | Bb4/36 r/12 |
[A.counter]
r/48 | r/24 F4/24 | G4/48 | F#4/24 D4/24 | r/48 | r/24 G4/24 | A4/24 F#4/24 | G4/48 |
[A.bass]
G2/24 D3/24 | Bb2/24 D3/24 | C3/24 G2/24 | D3/24 D2/24 | D3/24 A2/24 | C3/24 G2/24 | D3/24 D2/24 | G2/48 |
[A.chords]
Gm/48 | Gm/48 | Cm/48 | D/48 | D7/48 | Cm/48 | D7/48 | Gm/48 |

[B.lead]
D5/12 G5/12 F5/12 Eb5/12 | D5/24 Bb4/24 | C5/12 F5/12 Eb5/12 D5/12 | C5/24 A4/24 | Bb4/12 Eb5/12 D5/12 C5/12 | Bb4/12 A4/12 G4/24 | A4/12 Bb4/12 C5/12 F#4/12 | G4/36 r/12 |
[B.counter]
Bb4/48 | G4/48 | A4/48 | F4/48 | G4/48 | D4/48 | C4/24 A3/24 | Bb3/48 |
[B.bass]
G2/24 D3/24 | G2/24 D3/24 | F2/24 C3/24 | F2/24 C3/24 | Eb3/24 C3/24 | D3/24 G2/24 | D3/24 D2/24 | G2/48 |
[B.chords]
Gm/48 | Gm/48 | F/48 | F/48 | Eb/24 Cm/24 | Gm/48 | D7/48 | Gm/48 |
`,
    // 鐘と列車: ビゼー『アルルの女』第2組曲「ファランドール」の王の行進の主題
    march: `
key: Dm
meter: 48
bpm: 112

[A.lead]
D5/12 A4/12 D5/6 E5/6 F5/6 D5/6 | F5/6 G5/6 A5/24 r/12 | A5/12 Bb5/6 A5/6 G5/6 F5/6 G5/6 A5/6 | D5/36 r/12 |
D5/12 A4/12 D5/6 E5/6 F5/6 D5/6 | F5/6 G5/6 A5/24 r/12 | A5/6 G5/6 F5/6 E5/6 F5/6 D5/6 C#5/6 E5/6 | D5/36 r/12 |
[A.counter]
r/48 | D4/12 A3/12 D4/6 E4/6 F4/6 D4/6 | F4/6 G4/6 A4/24 r/12 | A4/12 Bb4/6 A4/6 G4/6 F4/6 G4/6 A4/6 |
D4/36 r/12 | D4/12 A3/12 D4/6 E4/6 F4/6 D4/6 | F4/6 G4/6 A4/24 r/12 | F4/36 r/12 |
[A.bass]
D3/12 A2/12 D3/12 A2/12 | D3/12 A2/12 D3/12 A2/12 | F3/12 C3/12 G2/12 A2/12 | D3/12 A2/12 D2/24 | D3/12 A2/12 D3/12 A2/12 | D3/12 A2/12 D3/12 A2/12 | F3/12 D3/12 A2/12 A2/12 | D3/12 A2/12 D2/24 |
[A.chords]
Dm/48 | Dm/48 | F/24 C/24 | Dm/48 | Dm/48 | Dm/48 | Dm/24 A7/24 | Dm/48 |

[B.lead]
D5/12 A4/12 D5/6 E5/6 F#5/6 D5/6 | F#5/6 G5/6 A5/24 r/12 | A5/12 B5/6 A5/6 G5/6 F#5/6 G5/6 A5/6 | D5/36 r/12 |
D6/12 A5/12 D6/6 E6/6 F#6/6 D6/6 | F#5/6 G5/6 A5/24 r/12 | A5/6 G5/6 F#5/6 E5/6 F#5/6 D5/6 C#5/6 E5/6 | D5/36 r/12 |
[B.bass]
D3/12 A2/12 D3/12 A2/12 | D3/12 A2/12 D3/12 A2/12 | F#3/12 D3/12 G2/12 A2/12 | D3/12 A2/12 D2/24 | D3/12 A2/12 D3/12 A2/12 | D3/12 A2/12 D3/12 A2/12 | F#3/12 D3/12 A2/12 A2/12 | D3/12 A2/12 D2/24 |
[B.chords]
D/48 | D/48 | D/24 G/12 A/12 | D/48 | D/48 | D/48 | D/24 A7/24 | D/48 |
`,
    win: `
key: D
meter: 48
bpm: 108

[A.lead]
D5/12 A4/12 D5/6 E5/6 F#5/6 D5/6 | F#5/6 G5/6 A5/36 | D6/48 |
[A.bass]
D3/12 A2/12 D3/24 | D3/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 | D/48 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], counter: [['cellos', -12, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 12, 0.25]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['harp', '13535353', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.55]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1...3...', 0.4]] },
      ],
    },
    march: {
      score: 'march', fresh: true,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7], ['oboe', 0, 0.4]], bass: [['pizz', 0, 0.75]], grid: [['tambourine', 'x.,,x.,,', 0.45]] },
        { s: 'A', lead: [['violins', 0, 0.75]], counter: [['horn', 0, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['snare', 'x.,,x.x.', 0.4], ['tambourine', 'x.,,x.,,', 0.35]] },
        { s: 'B', lead: [['trumpet', -12, 0.65], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.75], ['bassoon', 0, 0.4]], grid: [['timpani', '1...1...', 0.55], ['tambourine', 'x.x.x.x.', 0.35], ['horn', ',-,-,-,-', 0.3]] },
        { s: 'A', lead: [['flute', 12, 0.45], ['clarinet', 0, 0.5]], counter: [['bassoon', -12, 0.55]], bass: [['pizz', 0, 0.7]], grid: [['triangle', '....x...', 0.5]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['tambourine', 'xxx.x.x.', 0.35], ['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['timpani', '1.......', 0.45]] },
      ],
    },
    night: {
      score: 'main', speed: 0.9, fresh: true,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.55], ['cellos', -24, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13535353', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.65]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1...3...', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.6], ['glock', 12, 0.2]], counter: [['cellos', -12, 0.45]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.7], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['timpani', '1...1...', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.z > 24) return 'night';
    return ball.z > 9 ? 'march' : 'main';
  },
  world: { air: ['birds', 'wind'] },
};
