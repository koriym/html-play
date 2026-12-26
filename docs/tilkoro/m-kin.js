// 舞踏会は「美しく青きドナウ」、湖の庭はマーラー第5番のアダージェット、大樹と結末は第九の「歓喜の歌」。
export default {
  score: {
    waltz: `
key: D
meter: 36
bpm: 174

[A.lead]
D4/12 F#4/12 A4/12 | A4/12 A5/12 A5/12 | r/12 F#5/12 F#5/12 | D4/12 F#4/12 A4/12 |
A4/12 A5/12 A5/12 | r/12 G5/12 G5/12 | C#4/12 E4/12 B4/12 | B4/12 B5/12 B5/12 |
r/12 G5/12 G5/12 | C#4/12 E4/12 B4/12 | B4/12 B5/12 B5/12 | r/12 F#5/12 F#5/12 |
D4/12 F#4/12 A4/12 | D5/12 D6/12 D6/12 | r/12 A5/12 A5/12 | D4/12 F#4/12 A4/12 |
[A.bass]
D3/36 | D3/36 | A2/36 | D3/36 | D3/36 | A2/36 | A2/36 | E3/36 |
A2/36 | A2/36 | A2/36 | D3/36 | D3/36 | D3/36 | A2/36 | D3/36 |
[A.chords]
D/36 | D/36 | D/36 | D/36 | D/36 | A7/36 | A7/36 | A7/36 |
A7/36 | A7/36 | A7/36 | D/36 | D/36 | D/36 | D/36 | D/36 |

[B.lead]
D5/12 D6/12 D6/12 | r/12 B5/12 B5/12 | E4/12 G4/12 B4/12 | B4/24 G#4/12 |
A4/12 F#5/24 | F#5/24 D5/12 | F#4/12 E4/24 | B4/24 A4/12 |
D4/12 D5/12 D5/12 | D5/36 |
[B.bass]
D3/36 | G2/36 | E3/36 | E3/36 | A2/36 | D3/36 | A2/36 | A2/36 | D3/36 | D3/36 |
[B.chords]
D/36 | G/36 | Em/36 | E7/36 | D/36 | D/36 | A7/36 | A7/36 | D/36 | D/36 |
`,
    garden: `
key: F
meter: 48
bpm: 56

[A.lead]
r/12 C4/12 D4/12 E4/12 | A4/36 G4/12 | F4/24 E4/24 | F4/12 G4/12 A4/24 |
C5/36 A#4/12 | A4/24 G4/24 | A4/12 A#4/12 D5/24 | C5/48 |
F5/36 E5/12 | D5/24 C5/24 | A#4/12 C5/12 D5/24 | C5/24 A4/24 |
A#4/24 A4/12 G4/12 | F4/24 A4/24 | G4/36 F4/12 | F4/48 |
[A.bass]
F2/48 | F2/48 | D2/48 | F2/48 | F2/48 | G2/48 | A#2/48 | C3/48 |
F2/48 | A#2/48 | G2/48 | F2/48 | A#2/48 | D3/48 | C3/48 | F2/48 |
[A.chords]
F/48 | F/48 | Dm/48 | F/48 | F/48 | Gm/48 | A#/48 | C7/48 |
F/48 | A#/48 | Gm7/48 | F/48 | A#/48 | Dm/48 | C7/48 | F/48 |
`,
    joy: `
key: D
meter: 48
bpm: 116

[A.lead]
F#4/12 F#4/12 G4/12 A4/12 | A4/12 G4/12 F#4/12 E4/12 | D4/12 D4/12 E4/12 F#4/12 | F#4/18 E4/6 E4/24 |
F#4/12 F#4/12 G4/12 A4/12 | A4/12 G4/12 F#4/12 E4/12 | D4/12 D4/12 E4/12 F#4/12 | E4/18 D4/6 D4/24 |
[A.bass]
D3/48 | A2/48 | D3/48 | A2/48 | D3/48 | A2/48 | D3/48 | A2/24 D3/24 |
[A.chords]
D/48 | A/48 | D/48 | A/48 | D/48 | A/48 | D/48 | A7/24 D/24 |

[B.lead]
E4/12 E4/12 F#4/12 D4/12 | E4/12 F#4/6 G4/6 F#4/12 D4/12 | E4/12 F#4/6 G4/6 F#4/12 E4/12 | D4/12 E4/12 A3/24 |
F#4/12 F#4/12 G4/12 A4/12 | A4/12 G4/12 F#4/12 E4/12 | D4/12 D4/12 E4/12 F#4/12 | E4/18 D4/6 D4/24 |
[B.bass]
A2/48 | A2/48 | A2/48 | A2/48 | D3/48 | A2/48 | D3/48 | A2/24 D3/24 |
[B.chords]
A/48 | A7/24 D/24 | A7/24 D/24 | D/24 A/24 | D/48 | A/48 | D/48 | A7/24 D/24 |
`,
    win: `
key: D
meter: 48
bpm: 120

[A.lead]
D4/12 D4/12 E4/12 F#4/12 | E4/18 D4/6 D4/24 | F#5/12 A5/12 A5/24 | [D5 F#5 A5]/48 |
[A.chords]
D/48 | A7/24 D/24 | D/48 | D/48 |
[A.bass]
D3/48 | A2/24 D3/24 | D3/48 | D2/48 |
`,
  },
  plan: {
    waltz: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.45], ['violins', 0, 0.55]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.,,', 0.4], ['triangle', 'x..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.8], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [['horn', '.,,', 0.35], ['harp', '135', 0.4]] },
        { s: 'A', lead: [['oboe', 0, 0.55], ['box', 12, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['harp', '135', 0.4]], loud: 0.85 },
        { s: 'B', lead: [['violins', 0, 0.7], ['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['pizz', '.xx', 0.45], ['horn', ',--', 0.4], ['triangle', 'x.,', 0.35]] },
      ],
    },
    garden: {
      score: 'garden',
      form: [
        { s: 'A', bars: 8, lead: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345432', 0.45]] },
        { s: 'A', from: 8, bars: 8, lead: [['violins', 0, 0.65], ['cellos', -24, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '13531353', 0.45], ['celesta', '....x...', 0.25, 12]] },
        { s: 'A', bars: 8, lead: [['clarinet', 0, 0.45], ['violins', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['harp', '12345432', 0.4]] },
        { s: 'A', from: 8, bars: 8, lead: [['violins', 12, 0.45], ['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.45]], grow: true },
      ],
    },
    joy: {
      form: [
        { s: 'A', lead: [['cellos', -12, 0.6]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.55], ['bassoon', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.,.,.,.,', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['horn', 'x---x---', 0.35], ['timpani', 'x...,...', 0.4]] },
        { s: 'B', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x---x---', 0.4], ['timpani', 'x.,.x.,.', 0.45], ['cymbal', 'x.......|........|........|........|........|........|........|........', 0.3]] },
      ],
      loop: 0,
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.55], ['glock', 12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x-------', 0.45], ['timpani', 'x...x...', 0.4], ['harp', '12345678', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'waltz';
    if (ball.vy < -6) return null;
    if (ball.x < 10.6 && ball.z < 9 && ball.y > 4.1) return 'joy';
    if (ball.z < 15.5 && ball.x < 34) return 'garden';
    return 'waltz';
  },
  world: { space: 0.35 },
};
