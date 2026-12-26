// 花の島の籠ぞりの曲。旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // シャブリエ「スペイン」の主題。3/8 拍子
    main: `
key: F
meter: 18
bpm8: 208

[A.lead]
C5/6 F5/6 F5/6 | F5/9 G5/3 A5/6 | G5/6 F5/6 E5/6 | F5/6 C5/6 r/6 | C5/6 E5/6 E5/6 | E5/9 F5/3 G5/6 | A5/6 G5/6 F5/6 | E5/6 C5/6 r/6 |
C5/6 F5/6 F5/6 | F5/9 G5/3 A5/6 | C6/6 Bb5/6 A5/6 | G5/6 D5/6 r/6 | D5/6 G5/6 Bb5/6 | A5/6 F5/6 D5/6 | C5/6 G5/6 E5/6 | F5/12 r/6 |
[A.counter]
r/18 | A4/18 | Bb4/18 | A4/18 | r/18 | G4/18 | C5/18 | G4/18 | r/18 | A4/18 | C5/18 | Bb4/18 | Bb4/18 | A4/18 | Bb4/18 | A4/18 |
[A.bass]
F2/6 C3/6 C3/6 | F2/6 C3/6 C3/6 | C3/6 G3/6 G3/6 | F2/6 C3/6 C3/6 | C3/6 G3/6 G3/6 | C3/6 G3/6 G3/6 | F2/6 C3/6 C3/6 | C3/6 G3/6 G3/6 |
F2/6 C3/6 C3/6 | F2/6 C3/6 C3/6 | F2/6 C3/6 C3/6 | G2/6 D3/6 D3/6 | G2/6 D3/6 D3/6 | F2/6 C3/6 C3/6 | C3/6 G3/6 C3/6 | F2/6 C3/6 F2/6 |
[A.chords]
F/18 | F/18 | C7/18 | F/18 | C7/18 | C7/18 | F/18 | C/18 | F/18 | F/18 | F/18 | Gm/18 | Gm/18 | Dm/18 | C7/18 | F/18 |

[B.lead]
A4/12 D5/6 | D5/12 E5/6 | F5/9 E5/3 D5/6 | A4/18 | Bb4/12 E5/6 | E5/12 F5/6 | G5/9 F5/3 E5/6 | C#5/18 |
D5/12 F5/6 | A5/12 G5/6 | Bb5/9 A5/3 G5/6 | F5/12 D5/6 | Bb4/6 D5/6 G5/6 | F5/6 E5/6 D5/6 | C#5/6 E5/6 G5/6 | D5/12 r/6 |
[B.counter]
F4/18 | F4/18 | A4/18 | F4/18 | G4/18 | G4/18 | Bb4/18 | A4/18 | A4/18 | D5/18 | D5/18 | A4/18 | G4/18 | A4/18 | G4/18 | F4/18 |
[B.bass]
D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | G2/6 D3/6 D3/6 | C3/6 G3/6 G3/6 | C3/6 G3/6 G3/6 | A2/6 E3/6 E3/6 |
D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | G2/6 D3/6 D3/6 | D3/6 A3/6 A3/6 | G2/6 D3/6 D3/6 | D3/6 A3/6 A3/6 | A2/6 E3/6 E3/6 | D3/6 A2/6 D2/6 |
[B.chords]
Dm/18 | Dm/18 | Dm/18 | Dm/18 | Gm/18 | C7/18 | C7/18 | A7/18 | Dm/18 | Dm/18 | Gm/18 | Dm/18 | Gm/18 | Dm/18 | A7/18 | Dm/18 |
`,
    // ヘンデル「王宮の花火の音楽」より「歓び」
    hanabi: `
key: D
meter: 48
bpm: 104

[A.lead]
D5/12 D5/12 D5/6 E5/6 F#5/6 D5/6 | E5/12 E5/12 E5/6 F#5/6 G5/6 E5/6 | F#5/6 G5/6 A5/12 D5/6 E5/6 F#5/6 G5/6 | E5/36 A4/12 |
D5/12 F#5/12 A5/12 F#5/12 | B5/6 A5/6 G5/6 F#5/6 E5/12 A5/12 | F#5/6 E5/6 D5/6 G5/6 E5/9 D5/3 D5/12 | D5/36 r/12 |
[A.counter]
A4/24 F#4/24 | A4/24 C#5/24 | D5/24 A4/24 | C#5/36 r/12 | F#4/24 D5/24 | D5/24 C#5/24 | A4/24 G4/12 F#4/12 | F#4/36 r/12 |
[A.bass]
D3/12 D3/12 D3/12 F#3/12 | A2/12 A2/12 A2/12 C#3/12 | D3/12 F#3/12 B2/12 G2/12 | A2/12 E3/12 A2/24 |
D3/12 A2/12 F#3/12 D3/12 | G2/12 B2/12 C#3/12 A2/12 | D3/12 B2/12 G2/6 A2/6 D3/12 | D3/12 A2/12 D2/24 |
[A.chords]
D/48 | A/48 | D/24 Bm/12 G/12 | A/48 | D/48 | G/24 A/24 | D/24 G/12 D/12 | D/48 |
`,
  },
  plan: {
    // 峰の夜明けと霧の森: 主題を静かにゆっくり。笛とハープ
    dawn: {
      score: 'main', speed: 0.62, vol: 0.85,
      form: [
        { s: 'B', lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.35]], grid: [['harp', '135', 0.45]] },
        { s: 'A', lead: [['flute', 0, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['harp', '135', 0.35]] },
        { s: 'B', lead: [['clarinet', -12, 0.6], ['violins', 0, 0.2]], counter: [['flute', 12, 0.2]], bass: [['cellos', 0, 0.4]], grid: [['celesta', 'x..', 0.3]] },
      ],
    },
    // 水路と花の町: 軽く
    town: {
      score: 'main', speed: 0.85,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [['harp', 'oxx', 0.35], ['triangle', 'x..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['flute', 12, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['tambourine', 'x,,', 0.3]] },
      ],
    },
    // 籠ぞり: 全合奏
    sled: {
      score: 'main', speed: 1.12, fresh: true,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.8], ['violins', 0, 0.55]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.75]], grid: [['tambourine', 'Xxx', 0.55], ['timpani', 'o..', 0.45]] },
        { s: 'B', lead: [['violins', 0, 0.85], ['flute', 12, 0.3]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.75]], grid: [['tambourine', 'Xxx', 0.55], ['triangle', 'x..', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['trombone', -24, 0.6]], bass: [['cellos', 0, 0.8]], grid: [['snare', 'x,,', 0.4], ['cymbal', 'x..|...|...|...', 0.35]] },
      ],
    },
    // ぶどう畑と港の行列
    port: {
      score: 'main', speed: 0.94,
      form: [
        { s: 'A', lead: [['bassoon', -24, 0.75], ['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.75]], grid: [['wood', 'x.x', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['glock', 12, 0.25]], counter: [['cellos', -12, 0.4]], bass: [['pizz', 0, 0.7]], grid: [['snare', 'x,,', 0.3], ['tambourine', '..x', 0.3]] },
        { s: 'B', lead: [['horn', -12, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.35]] },
      ],
    },
    // 大みそかの花火
    hanabi: {
      fresh: true,
      form: [
        { s: 'A', lead: [['trumpet', 0, 0.8]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.o.', 0.5]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['oboe', 0, 0.4]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.75]], grid: [['snare', 'x.,,', 0.35]] },
        { s: 'A', lead: [['trumpet', 0, 0.75], ['violins', 0, 0.45]], counter: [['trombone', -12, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o.o.', 0.55], ['cymbal', 'x...|....|....|....', 0.4]] },
      ],
    },
    win: {
      score: 'hanabi', fresh: true, last: true,
      form: [{ s: 'A', from: 6, bars: 2, slow: 1.15, lead: [['trumpet', 0, 0.8], ['violins', 12, 0.5]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o...', 0.6], ['cymbal', 'x...', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'dawn';
    if (ball.vy < -6) return null;
    if (ball.x > 91 || (ball.x > 87 && ball.z > 86)) return 'hanabi';
    if (ball.z > 67.5) return 'port';
    if (ball.z > 44.5) return 'sled';
    return ball.x > 41 ? 'town' : 'dawn';
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
  bridge: { run: 'harp', roll: 'timpani', swell: 'swell' },
};
