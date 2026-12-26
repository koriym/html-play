// 旋律は記憶から書いた (未照合)
export default {
  score: {
    // ビゼー「アルルの女」第2組曲 メヌエット
    room: `
key: Eb
meter: 36
bpm: 84

[A.lead]
Eb5/12 G5/12 Bb5/12 | Ab5/18 G5/6 F5/12 | G5/12 Eb5/12 C5/12 | Bb4/24 r/12 | C5/12 D5/6 Eb5/6 F5/12 | G5/18 F5/6 Eb5/12 | F5/12 D5/12 Bb4/12 | Eb5/36 |
[A.counter]
r/36 | r/36 | r/36 | F4/12 G4/12 Ab4/12 | G4/36 | Eb4/36 | D4/36 | r/12 G4/12 Bb4/12 |
[A.bass]
Eb3/36 | Bb2/36 | C3/36 | Bb2/36 | Ab2/36 | Eb3/36 | Bb2/36 | Eb3/36 |
[A.chords]
Eb/36 | Bb7/36 | Cm/36 | Bb/36 | Ab/36 | Eb/36 | Bb7/36 | Eb/36 |
`,
    // フォーレ「シチリアーノ」
    sicile: `
key: Gm
meter: 36
bpm8: 150

[A.lead]
D5/6 G5/9 A5/3 G5/6 Bb5/12 | A5/9 G5/3 F#5/6 G5/18 | Eb5/6 G5/9 F5/3 Eb5/6 D5/12 | C5/9 D5/3 C5/6 D5/18 |
[A.counter]
r/36 | r/18 Bb4/18 | G4/18 Bb4/18 | A4/18 F#4/18 |
[A.bass]
G2/18 D3/18 | D3/18 G2/18 | Eb3/18 Bb2/18 | A2/18 D3/18 |
[A.chords]
Gm/36 | D7/18 Gm/18 | Eb/36 | Am7/18 D7/18 |

[B.lead]
Bb5/12 C6/6 D6/12 Bb5/6 | C6/9 Bb5/3 A5/6 G5/18 | A5/6 Bb5/9 A5/3 G5/6 F#5/12 | G5/30 r/6 |
[B.counter]
D5/18 F5/18 | Eb5/18 Bb4/18 | C5/18 A4/18 | Bb4/36 |
[B.bass]
Bb2/18 F3/18 | C3/18 Eb3/18 | A2/18 D3/18 | G2/36 |
[B.chords]
Bb/36 | Cm/18 Eb/18 | Am7/18 D7/18 | Gm/36 |
`,
    // ビゼー「アルルの女」第1組曲 カリヨン
    bell: `
key: E
meter: 36
bpm: 108

[A.lead]
G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 |
[A.counter]
r/36 | r/36 | B4/24 C#5/12 | B4/36 |
[A.bass]
E3/36 | B2/36 | E3/36 | B2/36 |
[A.chords]
E/36 | E/36 | E/36 | E/36 |

[B.lead]
G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 | G#4/12 E4/12 F#4/12 |
[B.counter]
E5/24 F#5/12 | G#5/24 F#5/12 | E5/12 C#5/12 D#5/12 | E5/36 |
[B.bass]
E3/36 | C#3/36 | A2/24 B2/12 | E3/36 |
[B.chords]
E/36 | C#m/36 | A/24 B7/12 | E/36 |
`,
  },
  plan: {
    room: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.9]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123432', 0.5]] },
        { s: 'A', lead: [['flute', 0, 0.8]], counter: [['clarinet', 0, 0.6]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123432', 0.45]] },
      ],
    },
    cloth: {
      score: 'sicile',
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123432', 0.55]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['flute', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135.53', 0.5]] },
        { s: 'A', lead: [['cellos', -24, 0.8]], counter: [['flute', 0, 0.5]], bass: [['pizz', 0, 0.5]], grid: [['harp', '123432', 0.45]] },
      ],
    },
    pine: {
      score: 'sicile', speed: 1.08,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.75]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.53.5', 0.45], ['triangle', 'x.....', 0.35]] },
        { s: 'B', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.33.55', 0.3], ['tambourine', 'x..,,.', 0.3]] },
      ],
    },
    village: {
      score: 'bell',
      form: [
        { s: 'A', lead: [['glock', 12, 0.45], ['horn', 0, 0.55]], counter: [['violins', 0, 0.55]], bass: [['pizz', 0, 0.6]], grid: [['triangle', 'x.....', 0.3]] },
        { s: 'B', lead: [['celesta', 12, 0.55], ['clarinet', 0, 0.45]], counter: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.', 0.4]] },
      ],
    },
    mountain: {
      score: 'bell', speed: 0.92,
      form: [
        { s: 'A', lead: [['horn', 0, 0.55], ['harp', 12, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['violins', '---...', 0.2, -12]] },
        { s: 'B', lead: [['celesta', 12, 0.45], ['horn', 0, 0.55]], counter: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45]], grow: true },
        { s: 'B', lead: [['glock', 12, 0.4], ['trumpet', 0, 0.45]], counter: [['violins', 12, 0.55], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'o.....', 0.45], ['harp', '135.53', 0.4]] },
      ],
    },
    win: {
      score: 'room', fresh: true, last: true,
      form: [{ s: 'A', from: 4, bars: 4, lead: [['violins', 0, 0.85], ['flute', 12, 0.4]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.55], ['glock', 'x.....', 0.3]], slow: 1.1 }],
    },
  },
  scene(mode, ball, was) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'room';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 71 && x > 48) return 'room';
    if (z > 57) return 'cloth';
    if (z > 44) return 'pine';
    if (z > 28 || x > 14.5) return 'village';
    return 'mountain';
  },
  sounds: {
    goal: (s, t) => [311, 392, 466, 622, 784].forEach((f, i) => s.voice('harp', f, t + i * 0.11, 1.6, 0.9)),
    check: (s, t) => { s.voice('glass', 622, t, 0.8, 0.6); s.voice('glass', 932, t + 0.12, 0.9, 0.5); },
    // 色の面が置かれる音。筆が走って、低く鳴る
    gust: (s, t) => { s.burst(t, 0.35, 0.3, 2600); s.burst(t + 0.18, 0.3, 0.22, 1800); [330, 415, 494].forEach((f, i) => s.voice('harp', f, t + 0.9 + i * 0.07, 1.2, 0.55)); },
    spring: (s, t) => { s.burst(t, 0.5, 0.35, 900); s.voice('flute', 587, t, 0.3, 0.5); s.voice('flute', 784, t + 0.16, 0.7, 0.5); },
    tip: (s, t) => { s.tone(150, t, 0.16, 0.3, 'triangle', 90); s.tone(110, t + 0.1, 0.14, 0.2, 'triangle', 80); },
  },
  world: { air: ['birds', 'crickets'], space: 0.35 },
};
