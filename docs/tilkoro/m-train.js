// 蒸気機関車の旅の曲 (自作)。朝の駅 → 走る貨車 → 夕方の鉄橋 → トンネル → 雪の夜 → 着いた村の鐘
export default {
  score: {
    main: `
key: G
meter: 48
bpm: 104

[S.lead]
D5/12 G5/12 B5/18 A5/6 | G5/12 E5/12 D5/24 | E5/12 G5/12 C6/18 B5/6 | A5/36 r/12 |
D5/12 G5/12 B5/18 D6/6 | C6/12 B5/12 G5/24 | E5/12 A5/12 G5/12 F#5/12 | G5/36 r/12 |
[S.bass]
G2/24 D3/24 | C3/24 G2/24 | C3/24 E3/24 | D3/24 A2/24 |
G2/24 D3/24 | E3/24 B2/24 | C3/24 D3/24 | G2/24 D3/24 |
[S.chords]
G/48 | C/24 G/24 | C/48 | D7/48 |
G/48 | Em/48 | C/24 D7/24 | G/48 |

[R.lead]
G5/6 A5/6 B5/12 D6/12 B5/12 | C6/6 B5/6 A5/12 E5/24 | F#5/6 G5/6 A5/12 C6/12 A5/12 | B5/18 A5/6 G5/24 |
B5/6 C6/6 D6/12 G6/12 D6/12 | E6/6 D6/6 C6/12 G5/24 | A5/12 C6/12 B5/12 A5/12 | G5/24 D6/12 r/12 |
[R.counter]
B4/24 D5/24 | C5/24 A4/24 | A4/24 D5/24 | D5/24 B4/24 |
D5/24 G5/24 | G5/24 E5/24 | E5/24 F#5/24 | D5/48 |
[R.bass]
G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 E3/12 | D3/12 A2/12 D3/12 A2/12 | G2/12 D3/12 G2/12 B2/12 |
G2/12 D3/12 G2/12 D3/12 | C3/12 G2/12 C3/12 E3/12 | A2/12 E3/12 D3/12 A2/12 | G2/12 D3/12 G2/12 D3/12 |
[R.chords]
G/48 | Am/48 | D7/48 | G/48 |
G/48 | C/48 | Am/24 D7/24 | G/48 |

[D.lead]
E5/24 G5/12 B5/12 | A5/36 G5/12 | F#5/24 A5/12 D6/12 | B5/48 |
C6/24 B5/12 A5/12 | G5/24 E5/24 | A5/12 G5/12 F#5/12 D#5/12 | E5/48 |
[D.bass]
E2/24 B2/24 | A2/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 |
C3/24 G3/24 | E3/24 B2/24 | B2/48 | E2/48 |
[D.chords]
Em/48 | Am/48 | D/48 | G/48 |
C/48 | Em/48 | B7/48 | Em/48 |

[T.lead]
E4/36 r/12 | r/12 G4/12 F#4/24 | C5/36 r/12 | r/12 B4/12 D#5/24 |
E5/36 r/12 | r/12 D5/12 C5/24 | A4/24 B4/24 | E4/48 |
[T.bass]
E2/48 | D2/48 | C2/48 | B1/48 |
E2/48 | A1/48 | B1/48 | E2/48 |
[T.chords]
Em/48 | D/48 | C/48 | B7/48 |
Em/48 | Am/48 | B7/48 | Em/48 |

[N.lead]
G5/24 E5/12 G5/12 | C6/36 B5/12 | A5/24 F5/12 A5/12 | G5/48 |
E5/12 G5/12 C6/12 E6/12 | D6/24 A5/24 | B5/12 C6/12 D6/12 B5/12 | C6/48 |
[N.counter]
E5/48 | E5/48 | C5/48 | D5/48 |
C5/48 | F5/48 | D5/48 | E5/48 |
[N.bass]
C3/24 G3/24 | A2/24 E3/24 | F2/24 C3/24 | G2/24 D3/24 |
C3/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 | C3/48 |
[N.chords]
C/48 | Am/48 | F/48 | G/48 |
C/48 | Dm7/48 | G7/48 | C/48 |
`,
    win: `
key: C
meter: 48
bpm: 96

[A.lead]
G5/12 C6/12 E6/12 G6/12 | E6/24 D6/12 E6/12 | [C5 E5 G5 C6]/48 | [C5 E5 G5 C6]/48 |
[A.counter]
E5/24 G5/24 | F5/24 G5/24 | E5/48 | E5/48 |
[A.bass]
C3/48 | G2/48 | C3/48 | C2/48 |
[A.chords]
C/48 | G7/48 | C/48 | C/48 |
`,
  },
  band: {
    // 汽笛と、蒸気の音
    whistle: { long: { lo: 55, hi: 91, sec: 3, voices: 3, spread: 12, vib: 6, attack: 0.12, hiss: 0.1, amp: (k) => [0, 1, 0.1, 0.35, 0.02, 0.1][k] || 0 }, seat: [-0.2, 0.4, 0.6], centre: 72 },
    chuff: { drum: { sec: 0.18, noise: [0.8, 0.09, 0.25, 0.55], parts: [[0.3, 0.2, 0.05]] }, seat: [0.2, 0.2, 0.2] },
    tubular: { short: { lo: 55, hi: 91, sec: 4, tap: 0.1, parts: [[1, 1, 3.4], [2, 0.5, 2.2], [2.76, 0.35, 1.6], [5.4, 0.2, 0.8]] }, seat: [0, 0.4, 0.6], centre: 72 },
  },
  plan: {
    main: {
      form: [
        { s: 'S', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.45], ['chuff', 'x...x...', 0.25]] },
        { s: 'S', lead: [['clarinet', 0, 0.75], ['glock', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['horn', ',---,---', 0.35], ['chuff', 'x.,.x.,.', 0.3]] },
      ],
    },
    run: {
      score: 'main', speed: 1.14,
      form: [
        { s: 'R', lead: [['violins', 0, 0.75]], bass: [['pizz', 0, 0.85]], grid: [['chuff', 'X,,,x,,,', 0.45], ['harp', '.3.5.3.5', 0.35]] },
        { s: 'R', lead: [['trumpet', -12, 0.65], ['flute', 0, 0.45]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['chuff', 'X,,,x,,,', 0.45], ['snare', '..x...x.', 0.3], ['triangle', '....x...', 0.5]] },
      ],
    },
    dusk: {
      score: 'main', speed: 0.9,
      form: [
        { s: 'D', lead: [['horn', -12, 0.8]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123454321234', 0.4]] },
        { s: 'D', lead: [['violins', 0, 0.7], ['whistle', -12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['pizz', '.3.5.3.5', 0.5], ['chuff', 'x...x...', 0.2]] },
      ],
    },
    cave: {
      score: 'main', speed: 0.92, vol: 0.9,
      form: [
        { s: 'T', lead: [['bassoon', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '..5...3.', 0.55], ['timpani', 'o.......', 0.35]] },
        { s: 'T', lead: [['clarinet', 0, 0.55], ['celesta', 12, 0.4]], bass: [['pizz', 12, 0.7]], grid: [['wood', 'x..,x...', 0.4], ['celesta', '.3...5..', 0.45]] },
      ],
    },
    snow: {
      score: 'main', speed: 0.96,
      form: [
        { s: 'N', lead: [['celesta', 0, 0.85], ['flute', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['sleigh', 'x.,.x.,.', 0.3], ['harp', '1.3.5.3.', 0.35]] },
        { s: 'N', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['sleigh', 'x.,,x.,,', 0.3], ['glock', '5...3...', 0.3, 12]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['tubular', 0, 0.8], ['violins', 0, 0.5]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345432', 0.45], ['sleigh', 'x...x...', 0.25]] }] },
  },
  // 玉のいる場所で曲を替える
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z < -42 || ball.x < -51) return 'snow';
    if (ball.x < -38 && ball.z < -27) return 'cave';
    if (ball.x >= 0 && ball.z > -8) return ball.z > 29 ? 'main' : 'run';
    return 'dusk';
  },
  world: { air: ['rail', 'wind'], space: 0.3 },
  bridge: { run: 'harp', hold: [['horn', 0.25]], roll: 'timpani', swell: 'swell' },
};
