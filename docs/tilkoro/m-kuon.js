// コールリッジ＝テイラー「24の黒人の旋律」op.59 の「ディープ・リバー」(1875-1912) と、
// ヘンデル「水上の音楽」のホーンパイプ (1685-1759)。旋律は記憶で書いた(未照合)
export default {
  score: {
    river: `
key: C
meter: 48
bpm: 76

[A.lead]
E5/36 C5/12 | G4/36 A4/12 | C5/12 C5/12 C5/12 D5/12 | E5/48 |
G5/36 E5/12 | C5/36 D5/12 | E5/12 E5/12 D5/12 C5/12 | D5/36 r/12 |
E5/36 C5/12 | G4/36 A4/12 | C5/12 E5/12 G5/24 | A5/36 G5/12 |
E5/24 C5/12 E5/12 | D5/36 C5/12 | C5/48 | _/36 r/12 |
[A.counter]
C4/48 | E4/48 | F4/24 A4/24 | G4/48 |
E4/48 | A4/48 | G4/24 E4/24 | G4/48 |
C4/48 | E4/48 | E4/24 G4/24 | F4/48 |
G4/48 | F4/24 G4/24 | E4/48 | G4/24 E4/24 |
[A.bass]
C3/24 G3/24 | C3/24 E3/24 | F3/24 D3/24 | C3/24 G3/24 |
C3/24 G3/24 | A2/24 E3/24 | C3/24 A2/24 | G2/24 D3/24 |
C3/24 G3/24 | C3/24 E3/24 | C3/24 G3/24 | F3/24 C3/24 |
C3/24 A2/24 | D3/24 G2/24 | C3/24 G3/24 | C3/48 |
[A.chords]
C/48 | C/48 | F/24 Dm/24 | C/48 |
C/48 | Am/48 | C/24 Am/24 | G/48 |
C/48 | C/48 | C/48 | F/48 |
C/24 Am/24 | Dm/24 G7/24 | C/48 | C/48 |

[B.lead]
A5/24 G5/12 A5/12 | C6/36 A5/12 | G5/24 E5/12 G5/12 | E5/36 r/12 |
A5/24 G5/12 A5/12 | C6/24 A5/12 G5/12 | E5/24 D5/24 | C5/36 r/12 |
[B.counter]
C5/48 | E5/48 | E5/24 C5/24 | C5/36 r/12 |
C5/48 | E5/48 | C5/24 B4/24 | G4/36 r/12 |
[B.bass]
F3/24 C3/24 | A2/24 E3/24 | C3/24 G3/24 | C3/48 |
F3/24 C3/24 | A2/24 E3/24 | G2/24 D3/24 | C3/48 |
[B.chords]
F/48 | Am/48 | C/48 | C/48 |
F/48 | Am/48 | C/24 G7/24 | C/48 |
`,
    horn: `
key: D
meter: 72
bpm: 176

[A.lead]
D5/24 D5/12 C#5/12 D5/12 E5/12 | F#5/24 F#5/12 E5/12 F#5/12 G5/12 | A5/24 B5/12 A5/12 G5/12 F#5/12 | E5/48 r/24 |
D5/24 D5/12 C#5/12 D5/12 E5/12 | F#5/24 F#5/12 E5/12 F#5/12 G5/12 | A5/12 G5/12 F#5/24 E5/24 | D5/48 r/24 |
[A.counter]
F#4/48 A4/24 | A4/48 D5/24 | D5/48 B4/24 | C#5/48 r/24 |
F#4/48 A4/24 | A4/48 D5/24 | D5/24 A4/24 G4/24 | F#4/48 r/24 |
[A.bass]
D3/24 A3/24 D3/24 | D3/24 F#3/24 A3/24 | D3/24 G3/24 B2/24 | A2/24 E3/24 A2/24 |
D3/24 A3/24 D3/24 | D3/24 F#3/24 A3/24 | D3/24 A2/24 A2/24 | D3/48 r/24 |
[A.chords]
D/72 | D/72 | D/24 G/48 | A/72 |
D/72 | D/72 | D/24 A7/48 | D/72 |

[B.lead]
A5/12 B5/12 A5/12 G5/12 F#5/12 A5/12 | G5/12 A5/12 G5/12 F#5/12 E5/12 G5/12 | F#5/12 G5/12 F#5/12 E5/12 D5/12 F#5/12 | E5/24 C#5/24 A4/24 |
A4/12 B4/12 C#5/12 D5/12 E5/12 F#5/12 | G5/24 F#5/24 E5/24 | F#5/12 E5/12 D5/24 C#5/24 | D5/48 r/24 |
[B.counter]
D5/72 | B4/72 | A4/72 | C#5/48 r/24 |
E4/48 A4/24 | B4/48 C#5/24 | A4/48 G4/24 | F#4/48 r/24 |
[B.bass]
D3/24 F#3/24 D3/24 | E3/24 G3/24 E3/24 | D3/24 F#3/24 B2/24 | A2/24 E3/24 A2/24 |
A2/24 E3/24 A2/24 | G2/24 A2/24 A2/24 | D3/24 A2/24 A2/24 | D3/48 r/24 |
[B.chords]
D/72 | Em/72 | D/48 Bm/24 | A/72 |
A/72 | G/24 A/48 | D/48 A7/24 | D/72 |
`,
  },
  plan: {
    // 草原の朝。笛がひとりで歌い出し、弦が添う
    dawn: {
      score: 'river', vol: 0.95, loop: 1,
      form: [
        { s: 'A', bars: 8, lead: [['flute', 0, 0.8]], grid: [['harp', '1...3...', 0.3]] },
        { s: 'A', from: 8, lead: [['oboe', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['clarinet', -12, 0.75]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.6]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345432', 0.32], ['timpani', 'o...,...', 0.3]] },
      ],
    },
    // 水が来た。分散和音が波になる
    water: {
      score: 'river', speed: 1.1,
      form: [
        { s: 'A', bars: 8, lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345654', 0.5], ['timpani', 'o..,o...', 0.45], ['box', '....5...', 0.3]] },
        { s: 'A', from: 8, lead: [['clarinet', 0, 0.8]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['harp', '12345654', 0.45]] },
        { s: 'B', grow: true, lead: [['violins', 0, 0.7], ['flute', 0, 0.35]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.45], ['triangle', 'x.......', 0.4]] },
      ],
    },
    // 大舟。太鼓がかいを合わせる
    row: {
      score: 'horn', fresh: true,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.7]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.75], ['bassoon', 0, 0.4]], grid: [['drum', 'X..x..X..x.x', 0.65], ['timpani', 'o...........', 0.5], ['pizz', '..x...x...x.', 0.35]] },
        { s: 'A', loud: 1.05, lead: [['violins', 0, 0.75], ['oboe', 0, 0.4]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.75]], grid: [['drum', 'X..x..X..x.x', 0.65], ['tambourine', '....x.....x.', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['drum', 'x.,x.,x.,x.,', 0.55], ['timpani', 'o.....o.....', 0.4]] },
        { s: 'A', loud: 1.08, lead: [['trumpet', 0, 0.75], ['violins', 0, 0.55]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.8], ['trombone', 0, 0.35]], grid: [['drum', 'X..x..X.xx.x', 0.7], ['cymbal', 'x...........', 0.4]] },
      ],
    },
    // 夕暮れの水面
    dusk: {
      score: 'river', speed: 0.94, vol: 0.95,
      form: [
        { s: 'B', lead: [['horn', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.6.', 0.4]] },
        { s: 'A', bars: 8, lead: [['horn', -12, 0.7]], counter: [['flute', 12, 0.25]], grid: [['harp', '1.3.5.3.', 0.35], ['celesta', '......5.', 0.3]] },
        { s: 'A', from: 8, lead: [['oboe', 0, 0.7]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
      ],
    },
    // 丘の村。ホーンパイプがゆったり踊りになる
    village: {
      score: 'horn', speed: 0.86,
      form: [
        { s: 'B', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.75]], grid: [['drum', 'x.....x..x..', 0.45], ['harp', '1.3.5.', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['violins', 0, 0.45]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['drum', 'x..x..x..x.x', 0.5], ['triangle', '......x.....', 0.35]] },
      ],
    },
    win: {
      score: 'horn', fresh: true, last: true,
      form: [{ s: 'A', from: 4, lead: [['trumpet', 0, 0.8], ['violins', 0, 0.6]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.8]], grid: [['drum', 'X.xX.xX.xxxx', 0.65], ['cymbal', 'x...........', 0.45], ['glock', 'x.....x.....', 0.3]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    if (ball.x < -28) return 'village';
    if (ball.x < -8) return 'dusk';
    if (ball.x < -3 && ball.z < 3) return 'row';
    return ball.x < 16 || ball.z < 20 ? 'water' : 'dawn';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
  sounds: {
    'ride:great': (s, t) => [0, 0.32, 0.64].forEach((d, i) => s.burst(t + d, 0.3, 0.35 - i * 0.06, 220)),
    'ride:dugout': (s, t) => s.burst(t, 0.5, 0.25, 900),
    'ride:hippo': (s, t) => { s.tone(130, t, 0.5, 0.3, 'sine', 70); s.burst(t + 0.2, 0.4, 0.2, 700); },
  },
};
