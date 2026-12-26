// 巨人の石段の曲。ロンドンデリーの歌（アイルランド民謡の古い旋律だけ。記憶で書いた・未照合）。編曲は自作
const derry = `
key: C
meter: 48
bpm: 76

[A.lead]
r/30 B4/6 C5/6 D5/6 |
E5/18 D5/6 E5/6 A5/6 G5/6 E5/6 | D5/6 C5/6 A4/18 C5/6 E5/6 F5/6 | G5/18 A5/6 G5/6 E5/6 C5/6 E5/6 | D5/30 B4/6 C5/6 D5/6 |
E5/18 D5/6 E5/6 A5/6 G5/6 E5/6 | D5/6 C5/6 A4/18 B4/6 C5/6 D5/6 | E5/18 F5/6 E5/6 D5/6 C5/6 D5/6 | C5/30 G5/6 A5/6 B5/6 |
[A.counter]
r/48 |
G4/48 | A4/48 | E4/24 G4/24 | G4/48 |
G4/48 | A4/48 | G4/24 F4/24 | E4/48 |
[A.bass]
r/48 |
C3/24 G3/24 | F2/24 C3/24 | C3/24 G3/24 | G2/24 D3/24 |
C3/24 E3/24 | F2/24 C3/24 | C3/24 G2/24 | C3/24 G2/24 |
[A.chords]
C/48 |
C/48 | F/48 | C/48 | G/48 |
C/48 | F/48 | C/24 G/24 | C/24 G/24 |

[B.lead]
C6/18 B5/6 B5/6 A5/6 G5/6 A5/6 | G5/6 E5/6 C5/18 G5/6 A5/6 B5/6 | C6/18 B5/6 B5/6 A5/6 G5/6 E5/6 | D5/30 G5/6 G5/6 G5/6 |
E6/18 D6/6 D6/6 C6/6 A5/6 C6/6 | G5/6 E5/6 C5/18 B4/6 C5/6 D5/6 | E5/18 A5/6 G5/6 E5/6 D5/6 C5/6 | C5/48 |
[B.counter]
E5/24 F5/24 | E5/48 | E5/48 | B4/48 |
G5/24 F5/24 | E5/24 D5/24 | C5/24 B4/24 | G4/48 |
[B.bass]
C3/24 F2/24 | C3/24 G3/24 | C3/24 A2/24 | G2/24 D3/24 |
C3/24 F2/24 | C3/24 G2/24 | A2/24 G2/24 | C3/48 |
[B.chords]
C/24 F/24 | C/48 | C/24 Am/24 | G/48 |
C/24 F/24 | C/24 G/24 | Am/24 G7/24 | C/48 |
`;
export default {
  score: { main: derry, win: `
key: C
meter: 48
bpm: 92

[A.lead]
G5/12 C6/12 E6/24 | D6/12 B5/12 D6/24 | [E5 G5 C6]/48 |
[A.bass]
C3/48 | G2/48 | C3/48 |
[A.chords]
C/48 | G7/48 | C/48 |
` },
  plan: {
    // 朝の草地。笛と竪琴
    main: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.5]] },
        { s: 'B', lead: [['oboe', -12, 0.7], ['violins', 0, 0.4]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13531353', 0.45]] },
      ],
    },
    // 荒れる海。速くして低い弦と太鼓
    sea: {
      score: 'main', speed: 1.3,
      form: [
        { s: 'B', lead: [['horn', -12, 0.8], ['violins', 0, 0.55]], counter: [['trombone', -24, 0.4]], bass: [['cellos', 0, 0.85]], grid: [['timpani', 'x...,.x.', 0.55], ['violins', '1515,515', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.35]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'x.......', 0.5], ['swell', 'x.......', 0.45]] },
      ],
    },
    // 霧。ゆっくり、まばらに
    fog: {
      score: 'main', speed: 0.72,
      form: [{ s: 'A', lead: [['clarinet', -12, 0.7], ['celesta', 0, 0.25]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1...5...', 0.4]] }],
    },
    cave: {
      score: 'main', speed: 0.85,
      form: [{ s: 'B', lead: [['celesta', 0, 0.75]], counter: [['flute', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.5.3.5.', 0.55], ['glock', '......x.', 0.2]] }],
    },
    // 夕日の手のひら
    dusk: {
      score: 'main', speed: 0.95,
      form: [{ s: 'B', lead: [['violins', 0, 0.85], ['horn', -12, 0.55]], counter: [['cellos', -24, 0.5]], bass: [['cellos', -12, 0.6]], grid: [['harp', '13531353', 0.55], ['swell', 'x.......', 0.35]] }],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', -12, 0.8], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const x = ball.x;
    return x < 26 ? 'main' : x < 65.5 ? 'sea' : x < 73.5 ? 'fog' : x < 84 ? 'cave' : 'dusk';
  },
  world: { air: ['sea', 'wind', 'birds'], space: 0.3 },
};
