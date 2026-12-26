// かけらの海の曲。コレッリ「ラ・フォリア」の主題（記憶・未照合）と、クレメンティのソナチネ Op.36-1 冒頭（記憶・未照合、3小節目から先は近い形）。変奏と編曲は自作
const folia = `
key: Dm
meter: 36
bpm: 76

[A.lead]
D5/12 D5/18 E5/6 | C#5/24 A4/12 | D5/12 D5/18 E5/6 | E5/24 C5/12 |
F5/12 F5/18 G5/6 | E5/24 C5/12 | D5/12 D5/18 E5/6 | C#5/24 A4/12 |
D5/12 D5/18 E5/6 | C#5/24 A4/12 | D5/12 D5/18 E5/6 | E5/24 C5/12 |
F5/12 F5/18 G5/6 | E5/24 C5/12 | D5/12 C#5/18 D5/6 | D5/36 |
[A.counter]
F4/36 | E4/36 | F4/36 | G4/36 | A4/36 | G4/36 | F4/36 | E4/36 |
F4/36 | E4/36 | F4/36 | G4/36 | A4/36 | G4/36 | F4/12 E4/24 | F4/36 |
[A.bass]
D3/24 A2/12 | A2/24 E3/12 | D3/24 A2/12 | C3/24 G3/12 | F3/24 C3/12 | C3/24 G2/12 | D3/24 A2/12 | A2/24 A3/12 |
D3/24 F3/12 | A2/24 C#3/12 | D3/24 F3/12 | C3/24 E3/12 | F3/24 A3/12 | C3/24 E3/12 | D3/12 A2/24 | D3/36 |
[A.chords]
Dm/36 | A/36 | Dm/36 | C/36 | F/36 | C/36 | Dm/36 | A/36 |
Dm/36 | A/36 | Dm/36 | C/36 | F/36 | C/36 | Dm/12 A/24 | Dm/36 |

[B.lead]
D5/6 F5/6 A5/6 F5/6 D5/6 E5/6 | C#5/6 E5/6 A5/6 E5/6 C#5/6 A4/6 | D5/6 F5/6 A5/6 F5/6 D5/6 E5/6 | C5/6 E5/6 G5/6 E5/6 D5/6 C5/6 |
F5/6 A5/6 C6/6 A5/6 F5/6 G5/6 | E5/6 G5/6 C6/6 G5/6 E5/6 C5/6 | D5/6 F5/6 A5/6 D6/6 A5/6 F5/6 | E5/6 C#5/6 A4/6 C#5/6 E5/6 A5/6 |
[B.counter]
A4/36 | A4/36 | A4/36 | G4/36 | C5/36 | C5/36 | A4/36 | A4/36 |
[B.bass]
D3/12 A3/12 F3/12 | A2/12 E3/12 C#3/12 | D3/12 A3/12 F3/12 | C3/12 G3/12 E3/12 | F3/12 C4/12 A3/12 | C3/12 G3/12 E3/12 | D3/12 A3/12 F3/12 | A2/12 E3/12 A3/12 |
[B.chords]
Dm/36 | A/36 | Dm/36 | C/36 | F/36 | C/36 | Dm/36 | A/36 |

[C.lead]
D5/3 E5/3 F5/3 E5/3 D5/3 C#5/3 D5/3 E5/3 F5/3 G5/3 A5/3 F5/3 | E5/3 D5/3 C#5/3 B4/3 A4/3 B4/3 C#5/3 D5/3 E5/6 A5/6 | F5/3 G5/3 A5/3 G5/3 F5/3 E5/3 D5/3 E5/3 F5/3 D5/3 A4/3 D5/3 | E5/3 F5/3 G5/3 F5/3 E5/3 D5/3 C5/3 D5/3 E5/6 G5/6 |
A5/3 G5/3 F5/3 G5/3 A5/3 A#5/3 C6/3 A#5/3 A5/3 G5/3 F5/3 A5/3 | G5/3 F5/3 E5/3 D5/3 C5/3 D5/3 E5/3 F5/3 G5/6 C6/6 | A5/3 F5/3 D5/3 F5/3 A5/3 F5/3 D6/3 A5/3 F5/3 A5/3 D5/3 F5/3 | E5/3 A4/3 C#5/3 E5/3 A5/3 E5/3 C#6/3 A5/3 E5/12 |
[C.bass]
D3/6 r/6 D3/6 r/6 A2/6 r/6 | A2/6 r/6 A2/6 r/6 E3/6 r/6 | D3/6 r/6 D3/6 r/6 F3/6 r/6 | C3/6 r/6 C3/6 r/6 G3/6 r/6 | F3/6 r/6 F3/6 r/6 C3/6 r/6 | C3/6 r/6 E3/6 r/6 G3/6 r/6 | D3/6 r/6 F3/6 r/6 A3/6 r/6 | A2/6 r/6 E3/6 r/6 A2/12 |
[C.chords]
Dm/36 | A/36 | Dm/36 | C/36 | F/36 | C/36 | Dm/36 | A/36 |
`;
const sonatina = `
key: C
meter: 48
bpm: 112

[A.lead]
C5/12 E5/6 C5/6 G4/12 G4/12 | C5/12 E5/6 C5/6 G4/12 G5/12 | F5/6 E5/6 D5/6 C5/6 C5/6 B4/6 C5/6 D5/6 | E5/12 C5/12 G4/12 r/12 |
C5/12 E5/6 C5/6 G4/12 G4/12 | C5/12 E5/6 C5/6 G4/12 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/6 C5/6 B4/6 D5/6 | C5/24 r/24 |
[A.counter]
E4/48 | E4/48 | A4/24 G4/24 | G4/48 | E4/48 | E4/48 | F4/24 D4/24 | E4/48 |
[A.bass]
C3/24 E3/24 | C3/24 E3/24 | F3/24 G3/24 | C3/12 G3/12 E3/12 G3/12 | C3/24 E3/24 | C3/24 E3/24 | F3/24 G3/24 | C3/12 G2/12 C3/24 |
[A.chords]
C/48 | C/48 | F/24 G/24 | C/48 | C/48 | C/48 | F/24 G/24 | C/48 |
`;
const fin = `
key: D
meter: 36
bpm: 80

[A.lead]
D5/12 D5/18 E5/6 | C#5/24 A4/12 | D5/12 D5/18 E5/6 | F#5/36 |
[A.bass]
D3/36 | A2/36 | D3/36 | D2/36 |
[A.chords]
Dm/36 | A/36 | Dm/36 | D/36 |
`;
export default {
  score: { main: folia, garden: sonatina, fin },
  plan: {
    main: {
      form: [
        { s: 'A', bars: 8, lead: [['flute', 0, 0.75]], grid: [['harp', 'o.53.5', 0.45]] },
        { s: 'A', from: 8, lead: [['oboe', 0, 0.65]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135.3.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.6]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '..5..3', 0.3]] },
      ],
    },
    sea: {
      score: 'main', speed: 1.08,
      form: [
        { s: 'A', bars: 8, lead: [['violins', 0, 0.75], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123454', 0.55]], grow: true },
        { s: 'B', lead: [['flute', 0, 0.8]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135315', 0.5], ['triangle', 'x.....', 0.3]] },
      ],
    },
    garden: {
      vol: 1.2,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.75]], grid: [['wood', '..x...x.', 0.3]] },
        { s: 'A', lead: [['flute', 0, 0.65], ['glock', 12, 0.3]], counter: [['violins', 0, 0.35]], bass: [['bassoon', 0, 0.55, 's']], grid: [['harp', '.3.5.3.5', 0.35]] },
        { s: 'A', bars: 4, lead: [['pizz', 0, 0.8]], bass: [['cellos', 0, 0.5, 's']], grid: [['tambourine', '..x...x.', 0.3]] },
      ],
    },
    bridge: {
      score: 'main', speed: 1.1,
      form: [
        { s: 'C', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.75]], grid: [['wood', 'x.,.x,', 0.4], ['timpani', 'o.....', 0.4]] },
        { s: 'C', lead: [['flute', 0, 0.6], ['clarinet', -12, 0.4]], bass: [['bassoon', 0, 0.6]], grid: [['pizz', '.x.x.x', 0.45]] },
      ],
    },
    seasons: {
      score: 'main', speed: 0.92, vol: 0.9,
      form: [
        { s: 'A', bars: 4, lead: [['celesta', 0, 0.8]], grid: [['harp', 'o.....', 0.4]] },
        { s: 'A', from: 4, bars: 4, lead: [['flute', 0, 0.65]], grid: [['pizz', '.35.35', 0.35]] },
        { s: 'A', from: 8, bars: 4, lead: [['horn', -12, 0.6]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.5]] },
        { s: 'A', from: 12, lead: [['oboe', 0, 0.65]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.', 0.35]] },
      ],
    },
    finale: {
      score: 'main', fresh: true,
      form: [
        { s: 'A', from: 8, lead: [['trumpet', 0, 0.55], ['violins', 0, 0.75]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.....', 0.55], ['harp', '123456', 0.45]], grow: true },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135315', 0.45], ['triangle', 'x.....', 0.3]] },
      ],
    },
    win: { score: 'fin', fresh: true, last: true, form: [{ s: 'A', slow: 1.1, lead: [['violins', 0, 0.75], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123456', 0.5], ['timpani', 'o.....', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const { x, y, z } = ball;
    if (ball.vy < -6) return null;
    if (z > 32.6 && x < 8) return y > 7.9 ? 'finale' : 'seasons';
    if (z > 23 && x < 3) return 'seasons';
    if (z > 26 && x < 11) return 'bridge';
    if (z > 10) return 'garden';
    return x > 11 ? 'sea' : 'main';
  },
};
