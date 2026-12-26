// 雪の降る村の曲。旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // そり: チャイコフスキー『四季』11月「トロイカ」
    troika: `
key: E
meter: 48
bpm: 100

[A.lead]
G#5/12 F#5/6 E5/6 C#5/12 B4/12 | C#5/6 E5/6 F#5/6 G#5/6 B5/24 | C#6/12 B5/6 G#5/6 F#5/12 E5/12 | F#5/36 r/12 |
G#5/12 F#5/6 E5/6 C#5/12 B4/12 | C#5/6 E5/6 F#5/6 G#5/6 B5/24 | G#5/6 F#5/6 E5/6 C#5/6 F#5/12 G#5/12 | E5/36 r/12 |
[A.counter]
B4/48 | G#4/24 B4/24 | A4/24 C#5/24 | B4/48 | B4/48 | G#4/24 B4/24 | C#5/24 B4/24 | G#4/48 |
[A.bass]
E3/24 B2/24 | E3/24 G#2/24 | A2/24 A2/24 | B2/24 F#3/24 | E3/24 B2/24 | E3/24 G#2/24 | A2/24 B2/24 | E3/24 B2/24 |
[A.chords]
E/48 | E/48 | A/48 | B/48 | E/48 | E/48 | A/24 B7/24 | E/48 |

[B.lead]
B5/12 C#6/12 B5/12 G#5/12 | E5/12 F#5/12 G#5/24 | B5/12 C#6/12 E6/12 C#6/12 | B5/36 r/12 |
C#6/12 B5/6 G#5/6 F#5/12 G#5/12 | E5/12 C#5/12 B4/24 | C#5/12 E5/12 F#5/12 G#5/12 | E5/36 r/12 |
[B.bass]
E3/24 B2/24 | C#3/24 E3/24 | E3/24 A2/24 | B2/48 | A2/24 B2/24 | C#3/24 G#2/24 | A2/24 B2/24 | E3/48 |
[B.chords]
E/48 | C#m/48 | E/24 A/24 | B/48 | A/24 B7/24 | C#m/24 E/24 | A/24 B7/24 | E/48 |
`,
    // 氷の上と丘: ワルトトイフェル「スケーターズ・ワルツ」
    skate: `
key: C
meter: 36
bpm: 168

[A.lead]
E5/36 | _/24 D#5/12 | E5/36 | G5/36 | _/36 | F5/24 E5/12 | D5/36 | _/24 r/12 |
D5/36 | _/24 C#5/12 | D5/36 | F5/36 | _/36 | A5/24 G5/12 | E5/36 | _/24 r/12 |
[A.counter]
r/36 | r/12 G4/12 C5/12 | r/36 | r/12 C5/12 E5/12 | C5/36 | A4/36 | r/12 B4/12 G4/12 | B4/36 |
r/36 | r/12 G4/12 B4/12 | r/36 | r/12 B4/12 D5/12 | B4/36 | C5/36 | r/12 G4/12 C5/12 | C5/36 |
[A.bass]
C3/36 | G2/36 | C3/36 | E3/36 | C3/36 | F3/36 | G2/36 | D3/36 |
G2/36 | D3/36 | G2/36 | B2/36 | G2/36 | G3/36 | C3/36 | G2/36 |
[A.chords]
C/36 | C/36 | C/36 | C/36 | C/36 | F/36 | G7/36 | G7/36 |
G7/36 | G7/36 | G7/36 | G7/36 | G7/36 | G7/36 | C/36 | C/36 |

[B.lead]
C6/24 B5/12 | A5/24 G5/12 | E5/12 G5/12 C6/12 | E6/36 | D6/24 C6/12 | A5/24 F5/12 | G5/36 | _/36 |
B5/24 A5/12 | G5/24 F5/12 | D5/12 G5/12 B5/12 | D6/36 | C6/24 B5/12 | A5/24 B5/12 | C6/36 | _/24 r/12 |
[B.bass]
C3/36 | F3/36 | C3/36 | E3/36 | F3/36 | D3/36 | C3/36 | G2/36 |
G2/36 | D3/36 | G2/36 | B2/36 | A2/36 | D3/36 | C3/36 | C3/36 |
[B.chords]
C/36 | F/36 | C/36 | C/36 | Dm/36 | Dm7/36 | C/36 | C/36 |
G7/36 | G7/36 | G/36 | G7/36 | Am/36 | D7/24 G7/12 | C/36 | C/36 |
`,
    // 夜の村と坂道: グルーバー「きよしこの夜」
    largo: `
key: C
meter: 36
bpm8: 96

[A.lead]
G5/9 A5/3 G5/6 E5/18 | G5/9 A5/3 G5/6 E5/18 | D6/12 D6/6 B5/18 | C6/12 C6/6 G5/18 |
A5/12 A5/6 C6/9 B5/3 A5/6 | G5/9 A5/3 G5/6 E5/18 | A5/12 A5/6 C6/9 B5/3 A5/6 | G5/9 A5/3 G5/6 E5/18 |
D6/12 D6/6 F6/9 D6/3 B5/6 | C6/18 E6/18 | C6/9 G5/3 E5/6 G5/9 F5/3 D5/6 | C5/36 |
[A.counter]
E5/36 | E5/36 | F5/36 | E5/36 | F5/36 | E5/36 | F5/36 | E5/36 | F5/36 | E5/18 G5/18 | E5/18 D5/18 | E4/36 |
[A.bass]
C3/36 | C3/36 | G2/36 | C3/36 | F3/36 | C3/36 | F3/36 | C3/36 | G2/36 | C3/36 | G2/36 | C3/36 |
[A.chords]
C/36 | C/36 | G7/36 | C/36 | F/36 | C/36 | F/36 | C/36 | G7/36 | C/36 | C/18 G7/18 | C/36 |
`,
    win: `
key: C
meter: 36
bpm: 160

[A.lead]
E5/36 | _/24 D#5/12 | E5/36 | G5/36 | C6/36 |
[A.bass]
C3/36 | G2/36 | C3/36 | E3/36 | C3/36 |
[A.chords]
C/36 | C/36 | C/36 | C/36 | C/36 |
`,
  },
  plan: {
    main: {
      score: 'troika',
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['sleigh', 'x.,.x.,.', 0.35], ['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 0, 0.3]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['sleigh', 'x.,,x.,,', 0.45]] },
        { s: 'B', lead: [['oboe', -12, 0.75]], bass: [['pizz', 0, 0.75]], grid: [['harp', '13525321', 0.35], ['triangle', '....x...', 0.3]] },
      ],
    },
    skate: {
      score: 'skate',
      form: [
        { s: 'A', lead: [['violins', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['harp', '.,,', 0.4], ['celesta', '...|..5|...|..3', 0.3, 12]] },
        { s: 'B', lead: [['flute', 0, 0.65], ['violins', -12, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['horn', '.,,', 0.25], ['triangle', 'x..', 0.3]] },
        { s: 'A', lead: [['cellos', -24, 0.8]], counter: [['celesta', 12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135', 0.3]] },
      ],
    },
    night: {
      score: 'largo',
      form: [
        { s: 'A', lead: [['violins', -12, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '135135', 0.3]] },
        { s: 'A', lead: [['flute', 0, 0.55], ['celesta', 0, 0.25]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135531', 0.25, 12]] },
      ],
    },
    hill: {
      score: 'skate',
      form: [
        { s: 'B', lead: [['violins', 0, 0.75], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '135', 0.4], ['glock', 'x..|...', 0.25, 12]], grow: true },
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.3]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o..', 0.3], ['triangle', 'x..', 0.3], ['harp', '.,,', 0.4]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.55], ['violins', -12, 0.7], ['celesta', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135', 0.45], ['sleigh', 'x,,', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 12.8 && ball.x < 0) return 'hill';
    if (ball.z < 3.2) return 'night';
    return ball.x < 4.5 ? 'skate' : 'main';
  },
  world: { air: ['wind'], space: 0.4 },
};
