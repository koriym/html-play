// 海より低い国の曲。旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // 冬の朝と夜明け: スウェーリンク「わが青春は過ぎ去りて」による変奏曲の主題
    jeugd: `
key: F
meter: 48
bpm: 76

[A.lead]
F5/12 F5/12 F5/12 E5/12 | D5/12 E5/12 F5/24 | G5/12 A5/12 G5/12 F5/12 | E5/48 |
A5/12 A5/12 A5/12 G5/12 | F5/12 G5/12 A5/24 | G5/12 F5/12 E5/12 E5/12 | D5/48 |
[A.counter]
A4/48 | F4/24 A4/24 | Bb4/24 D5/24 | C#5/48 | C5/48 | A4/24 C5/24 | Bb4/24 A4/24 | F#4/48 |
[A.bass]
D3/24 A2/24 | Bb2/24 D3/24 | G2/24 D3/24 | A2/48 | F2/24 C3/24 | D3/24 F3/24 | G2/24 A2/24 | D3/48 |
[A.chords]
Dm/48 | Bb/24 Dm/24 | Gm/48 | A/48 | F/48 | Dm/48 | Gm/24 A/24 | D/48 |

[B.lead]
C5/12 C5/12 D5/12 E5/12 | F5/24 E5/24 | D5/12 C5/12 Bb4/12 A4/12 | A4/36 r/12 |
D5/12 E5/12 F5/12 G5/12 | A5/24 F5/24 | G5/12 F5/12 E5/24 | D5/48 |
[B.counter]
A4/48 | A4/24 G4/24 | F4/24 G4/24 | E4/48 | F4/24 Bb4/24 | C5/24 A4/24 | Bb4/24 A4/24 | F#4/48 |
[B.bass]
F2/24 C3/24 | F3/24 C3/24 | Bb2/24 G2/24 | A2/48 | Bb2/24 Eb3/24 | F3/24 D3/24 | G2/24 A2/24 | D3/48 |
[B.chords]
F/48 | F/24 C/24 | Bb/24 Gm/24 | A/48 | Bb/48 | F/24 Dm/24 | Gm/24 A/24 | D/48 |
`,
    // 水ねじと花の舟: グリーグ『抒情小品集』第3集「春に寄す」
    spring: `
key: F
meter: 36
bpm: 112

[A.lead]
C5/36 | D5/12 C5/12 A4/12 | F4/36 | _/24 r/12 | C5/36 | D5/12 F5/12 D5/12 | C5/36 | _/24 r/12 |
F5/36 | G5/12 F5/12 D5/12 | C5/36 | _/24 A4/12 | Bb4/24 D5/12 | G4/24 C5/12 | F4/36 | _/24 r/12 |
[A.counter]
A4/36 | Bb4/36 | A4/36 | C4/36 | A4/36 | Bb4/36 | A4/36 | G4/36 |
A4/36 | Bb4/36 | A4/36 | F4/36 | F4/36 | E4/36 | A3/36 | C4/36 |
[A.bass]
F2/36 | Bb2/36 | F2/36 | C3/36 | F2/36 | Bb2/36 | A2/36 | C3/36 |
D3/36 | Bb2/36 | F3/36 | D3/36 | G2/36 | C3/36 | F2/36 | C3/36 |
[A.chords]
F/36 | Bb/36 | F/36 | C7/36 | F/36 | Bb/36 | F/36 | C/36 |
Dm/36 | Bb/36 | F/36 | Dm/36 | Gm7/36 | C7/36 | F/36 | F/36 |

[B.lead]
A5/36 | G5/12 F5/12 E5/12 | F5/36 | _/24 r/12 | C6/36 | Bb5/12 A5/12 G5/12 | A5/36 | _/24 r/12 |
[B.bass]
F2/36 | C3/36 | D3/36 | A2/36 | F3/36 | C3/36 | F2/36 | C3/36 |
[B.chords]
F/36 | C7/36 | Dm/36 | Am/36 | F/36 | C7/36 | F/36 | C7/36 |
`,
    // 嵐の堤: ベートーヴェン ピアノソナタ第17番「テンペスト」第3楽章
    storm: `
key: F
meter: 36
bpm: 132

[A.lead]
A5/9 F5/9 E5/9 D5/9 | A5/9 F5/9 E5/9 D5/9 | A5/9 E5/9 D5/9 C#5/9 | A5/9 E5/9 D5/9 C#5/9 |
Bb5/9 G5/9 F5/9 E5/9 | Bb5/9 G5/9 F5/9 E5/9 | A5/9 F5/9 E5/9 D5/9 | C#5/18 r/18 |
[A.bass]
D3/36 | D3/36 | C#3/36 | A2/36 | G2/36 | C#3/36 | D3/36 | A2/36 |
[A.chords]
Dm/36 | Dm/36 | A7/36 | A7/36 | Gm/36 | A7/36 | Dm/36 | A/36 |

[B.lead]
D6/9 A5/9 G5/9 F5/9 | D6/9 A5/9 G5/9 F5/9 | D6/9 Bb5/9 A5/9 G5/9 | D6/9 Bb5/9 A5/9 G5/9 |
E6/9 C#6/9 Bb5/9 A5/9 | E6/9 C#6/9 Bb5/9 A5/9 | F6/18 E6/18 | D6/36 |
[B.bass]
D3/36 | F3/36 | G3/36 | G2/36 | A2/36 | C#3/36 | D3/18 A2/18 | D3/36 |
[B.chords]
Dm/36 | Dm/36 | Gm/36 | Gm/36 | A7/36 | A7/36 | Dm/18 A7/18 | Dm/36 |
`,
    win: `
key: D
meter: 48
bpm: 80

[A.lead]
F#5/12 F#5/12 F#5/12 G5/12 | A5/24 G5/12 F#5/12 | E5/24 E5/24 | D5/48 |
[A.bass]
D3/24 A2/24 | F#2/24 D3/24 | A2/48 | D3/48 |
[A.chords]
D/48 | D/48 | A7/48 | D/48 |
`,
  },
  plan: {
    main: {
      score: 'jeugd',
      form: [
        { s: 'A', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.55]], grid: [['celesta', '...|..5|...|..3', 0.3, 12]] },
        { s: 'A', lead: [['oboe', -12, 0.7]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['sleigh', 'x.,.x.,.', 0.25], ['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13525321', 0.3], ['triangle', '....x...', 0.25]] },
      ],
    },
    screw: {
      score: 'spring',
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.45], ['horn', '.,,', 0.25]], grow: true },
      ],
    },
    flower: {
      score: 'spring',
      form: [
        { s: 'B', lead: [['flute', 0, 0.65]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '135', 0.3, 12], ['triangle', 'x..', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['cellos', -24, 0.4]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4], ['glock', 'x..|...', 0.2, 12]] },
        { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['pizz', 0, 0.65]], grid: [['harp', '.,,', 0.4]] },
      ],
    },
    storm: {
      score: 'storm',
      form: [
        { s: 'A', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.75]], grid: [['pizz', '135', 0.45], ['timpani', 'o..', 0.25]] },
        { s: 'A', lead: [['cellos', -24, 0.8]], bass: [['cellos', -12, 0.5]], grid: [['pizz', '153', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['horn', '.,,', 0.35], ['timpani', 'o..|o.o', 0.35], ['snare', '..,', 0.2]], grow: true },
        { s: 'A', lead: [['trumpet', -12, 0.6], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o..', 0.4]] },
      ],
    },
    dawn: {
      score: 'jeugd', speed: 0.92,
      form: [
        { s: 'B', lead: [['flute', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.55], ['celesta', 12, 0.25]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13525321', 0.3]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.45], ['violins', 0, 0.75], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '1353', 0.45]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 18) return 'main';
    if (ball.x < -48 && ball.z < -64) return 'dawn';
    if (ball.x < -48 && ball.z < -19) return 'storm';
    return ball.x < -30 ? 'flower' : 'screw';
  },
  world: { air: ['wind'], space: 0.4 },
};
