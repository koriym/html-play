// 消える湖の曲。ドヴォルザーク「弦楽セレナーデ」第2楽章のワルツ。記憶から起こした編曲で、楽譜と未照合
export default {
  score: {
    main: `
key: C#m
meter: 36
bpm: 144

[A.lead]
G#4/12 C#5/12 D#5/12 | E5/24 G#5/12 | F#5/12 E5/12 D#5/12 | E5/24 C#5/12 |
D#5/12 C#5/12 C5/12 | C#5/24 G#4/12 | A4/12 F#4/12 A4/12 | G#4/36 |
G#4/12 C#5/12 D#5/12 | E5/24 G#5/12 | B5/24 A5/12 | F#5/36 |
A5/12 G#5/12 F#5/12 | E5/24 G#5/12 | F#5/12 E5/12 D#5/12 | C#5/36 |
[A.counter]
E4/36 | G#4/36 | F#4/36 | G#4/36 | F#4/36 | E4/36 | C#4/36 | C4/36 |
E4/36 | G#4/36 | G#4/36 | D#4/36 | C#5/36 | B4/36 | A4/24 G#4/12 | E4/36 |
[A.bass]
C#3/36 | C#3/36 | B2/36 | C#3/36 | G#2/36 | C#3/36 | F#2/36 | G#2/36 |
C#3/36 | C#3/36 | E3/36 | B2/36 | F#2/36 | C#3/36 | G#2/36 | C#3/36 |
[A.chords]
C#m/36 | C#m/36 | B7/36 | C#m/36 | G#7/36 | C#m/36 | F#m/36 | G#7/36 |
C#m/36 | C#m/36 | E/36 | B/36 | F#m/36 | C#m/36 | G#7/36 | C#m/36 |

[B.lead]
B4/24 E5/12 | G#5/24 F#5/12 | E5/12 D#5/12 C#5/12 | B4/36 |
C#5/24 F#5/12 | A5/24 G#5/12 | F#5/12 E5/12 D#5/12 | E5/36 |
[B.counter]
G#4/36 | B4/36 | G#4/36 | G#4/36 | A4/36 | C#5/36 | A4/36 | G#4/36 |
[B.bass]
E2/36 | E3/36 | A2/36 | E3/36 | F#2/36 | F#3/36 | B2/36 | E2/36 |
[B.chords]
E/36 | E/36 | A/36 | E/36 | F#m/36 | F#m/36 | B7/36 | E/36 |
`,
    win: `
key: E
meter: 36
bpm: 120

[A.lead]
B4/12 E5/12 G#5/12 | B5/24 G#5/12 | A5/12 F#5/12 D#5/12 | E5/36 |
[A.bass]
E2/36 | E3/36 | B2/36 | E2/36 |
[A.chords]
E/36 | E/36 | B7/36 | E/36 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', bars: 8, lead: [['flute', 0, 0.55]], bass: [['pizz', 0, 0.6]], grid: [['harp', '.,,', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.8]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.,,', 0.45, 0]] },
        { s: 'B', lead: [['violins', 0, 0.85], ['flute', 12, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45]], grow: true },
        { s: 'A', lead: [['clarinet', -12, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '.5.', 0.3]], loud: 0.7 },
        { s: 'B', lead: [['oboe', 0, 0.6]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['harp', '.,,', 0.4]] },
        { s: 'A', bars: 8, lead: [['violins', 0, 0.9], ['flute', 0, 0.4]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['pizz', '.,,', 0.5], ['triangle', 'x..', 0.3]], lift: true },
        { s: 'B', lead: [['violins', 0, 0.8], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123456', 0.4], ['triangle', 'x..', 0.25]], grow: true },
        { s: 'A', from: 8, lead: [['glock', 12, 0.4], ['clarinet', 0, 0.55]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.35]], slow: 1.08 },
      ],
      loop: 1,
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.9], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '123456', 0.5], ['triangle', 'x..', 0.4]], slow: 1.05 }] },
  },
  scene(mode) { return mode === 'clear' || mode === 'won' ? 'win' : 'main'; },
  world: { air: ['wind', 'birds'] },
};
