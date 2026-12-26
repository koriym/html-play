// 空にのぼる田んぼの曲。旋律はどれも記憶から書き起こしたもので、楽譜との照合はしていない
export default {
  score: {
    // 水鏡の夜明けと星の夜: マクダウェル「野ばらに寄す」
    rose: `
key: A
meter: 24
bpm: 58

[A.lead]
C#5/6 E5/6 E5/12 | C#5/6 E5/6 E5/12 | F#5/6 E5/6 C#5/6 B4/6 | C#5/18 r/6 |
C#5/6 E5/6 E5/12 | F#5/6 A5/6 A5/12 | G#5/6 F#5/6 E5/6 C#5/6 | B4/18 r/6 |
[A.counter]
E4/24 | E4/24 | D4/24 | E4/24 | E4/24 | F#4/24 | E4/24 | D4/24 |
[A.bass]
A2/24 | A2/24 | D3/24 | A2/24 | A2/24 | D3/24 | E3/24 | E2/24 |
[A.chords]
A/24 | A/24 | D/24 | A/24 | A/24 | D/24 | A/24 | E7/24 |

[B.lead]
E5/6 F#5/6 A5/12 | F#5/6 E5/6 C#5/12 | D5/6 F#5/6 B5/12 | A5/6 F#5/6 E5/12 |
C#5/6 E5/6 E5/12 | F#5/6 E5/6 C#5/6 B4/6 | B4/12 C#5/12 | A4/18 r/6 |
[B.counter]
C#5/24 | A4/24 | B4/24 | C#5/24 | A4/24 | A4/24 | G#4/24 | E4/24 |
[B.bass]
A2/24 | F#2/24 | B2/24 | A2/24 | A2/24 | D3/24 | E3/24 | A2/24 |
[B.chords]
A/24 | F#m/24 | Bm/24 | A/24 | A/24 | D/24 | E7/24 | A/24 |
`,
    // 雨の苗の田: マクダウェル「睡蓮に寄す」
    lily: `
key: F#
meter: 36
bpm: 69

[A.lead]
C#5/24 A#4/12 | C#5/24 D#5/12 | F#5/24 D#5/12 | C#5/36 |
A#5/24 F#5/12 | G#5/24 F#5/12 | D#5/24 C#5/12 | C#5/36 |
[A.bass]
F#2/36 | F#2/36 | B2/36 | F#2/36 | D#3/36 | B2/36 | G#2/36 | C#3/36 |
[A.chords]
F#/36 | F#/36 | B/36 | F#/36 | D#m/36 | B/36 | G#m/36 | C#7/36 |
`,
    // 収穫の夕方: ドヴォルザーク交響曲第8番第3楽章
    harvest: `
key: Gm
meter: 18
bpm: 112

[A.lead]
D6/12 C#6/6 | D6/6 Bb5/6 G5/6 | A5/12 G5/6 | F#5/6 G5/6 D5/6 |
Eb5/12 G5/6 | C6/12 Bb5/6 | A5/6 G5/6 F#5/6 | G5/12 D5/6 |
D6/12 C#6/6 | D6/6 Bb5/6 G5/6 | Eb6/12 D6/6 | C6/6 Bb5/6 A5/6 |
Bb5/12 G5/6 | C6/6 Bb5/6 A5/6 | G5/6 A5/6 F#5/6 | G5/18 |
[A.bass]
G2/18 | G2/18 | D3/18 | D3/18 | C3/18 | C3/18 | D3/18 | G2/18 |
G2/18 | Bb2/18 | Eb3/18 | C3/18 | G2/18 | C3/18 | D3/18 | G2/18 |
[A.chords]
Gm/18 | Gm/18 | D/18 | D/18 | Cm/18 | Cm/18 | D7/18 | Gm/18 |
Gm/18 | Gm/18 | Eb/18 | Cm/18 | Gm/18 | Cm/18 | D7/18 | Gm/18 |

[B.lead]
B5/12 A5/6 | G5/6 B5/6 D6/6 | E6/12 D6/6 | B5/18 |
C6/12 B5/6 | A5/6 C6/6 E6/6 | D6/6 B5/6 A5/6 | G5/18 |
[B.bass]
G2/18 | G2/18 | C3/18 | G2/18 | A2/18 | A2/18 | D3/18 | G2/18 |
[B.chords]
G/18 | G/18 | C/18 | G/18 | Am/18 | Am/18 | D7/18 | G/18 |
`,
    win: `
key: A
meter: 24
bpm: 56

[A.lead]
C#5/6 E5/6 E5/12 | F#5/6 A5/6 A5/12 | G#5/6 F#5/6 E5/6 B4/6 | C#5/12 A4/12 |
[A.bass]
A2/24 | D3/24 | E3/24 | A2/24 |
[A.chords]
A/24 | D/24 | E7/24 | A/24 |
`,
  },
  plan: {
    main: {
      score: 'rose',
      form: [
        { s: 'A', lead: [['flute', 0, 0.65]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['horn', 0, 0.22]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '..5.|...3', 0.25, 12]] },
        { s: 'B', lead: [['violins', 0, 0.6], ['flute', 0, 0.25]], counter: [['horn', -12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1353', 0.35]], grow: true },
        { s: 'A', lead: [['oboe', 0, 0.55]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1..3', 0.3], ['glock', '...|x..', 0.15, 12]] },
      ],
    },
    rain: {
      score: 'lily',
      form: [
        { s: 'A', lead: [['celesta', 0, 0.55], ['flute', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['harp', '135', 0.4]] },
        { s: 'A', lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '.53', 0.25], ['triangle', '..x', 0.15]] },
      ],
    },
    harvest: {
      score: 'harvest',
      form: [
        { s: 'A', lead: [['violins', 0, 0.7]], bass: [['pizz', 0, 0.65]], grid: [['harp', '.53', 0.35], ['triangle', 'x..', 0.18]] },
        { s: 'B', lead: [['flute', 0, 0.6], ['oboe', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.53', 0.35], ['tambourine', '..x|.xx', 0.2]] },
        { s: 'A', lead: [['cellos', -36, 0.75], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['horn', '.,,', 0.25], ['timpani', 'o..', 0.2]], grow: true },
      ],
    },
    night: {
      score: 'rose', speed: 0.9,
      form: [
        { s: 'B', lead: [['celesta', 0, 0.5]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.', 0.25]] },
        { s: 'A', lead: [['horn', -12, 0.5]], counter: [['violins', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['glock', '...|..x', 0.15, 12]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 12, 0.35], ['violins', 0, 0.7], ['flute', 0, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['harp', '1353', 0.45]] }] },
  },
  // 季節は山の中心からの距離で決まる
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const r = Math.hypot(ball.x + 30, ball.z + 30);
    return r < 90 ? 'main' : r < 125 ? 'rain' : r < 158 ? 'harvest' : 'night';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
