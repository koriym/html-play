// 船出はグリーグ「ホルベア組曲」前奏曲、霧の竜はグリーグのピアノ協奏曲の冒頭の動機。旋律は記憶で書いた(記憶・未照合)。編曲は自作
export default {
  score: {
    main: `
key: G
meter: 48
bpm: 96

[Y.lead]
B4/24 D5/24 | G5/36 F#5/12 | E5/24 C5/24 | D5/48 | B4/24 D5/24 | B5/36 A5/12 | G5/24 F#5/24 | G5/48 |
[Y.counter]
D4/48 | B4/48 | A4/48 | F#4/48 | G4/48 | D5/48 | B4/24 A4/24 | B4/48 |
[Y.bass]
G2/48 | G2/48 | C3/48 | D3/48 | G2/48 | B2/48 | C3/24 D3/24 | G2/48 |
[Y.chords]
G/48 | G/48 | C/48 | D/48 | G/48 | Bm/48 | C/24 D/24 | G/48 |

[V.lead]
B4/6 B4/3 B4/3 D5/6 D5/3 D5/3 G5/6 G5/3 G5/3 B5/6 B5/3 B5/3 | D6/6 D6/3 D6/3 B5/6 B5/3 B5/3 G5/6 G5/3 G5/3 D5/6 D5/3 D5/3 | C5/6 C5/3 C5/3 E5/6 E5/3 E5/3 A5/6 A5/3 A5/3 C6/6 C6/3 C6/3 | B5/6 B5/3 B5/3 A5/6 A5/3 A5/3 F#5/6 F#5/3 F#5/3 D5/6 D5/3 D5/3 | B4/6 B4/3 B4/3 E5/6 E5/3 E5/3 G5/6 G5/3 G5/3 B5/6 B5/3 B5/3 | C6/6 C6/3 C6/3 A5/6 A5/3 A5/3 E5/6 E5/3 E5/3 A5/6 A5/3 A5/3 | F#5/6 F#5/3 F#5/3 A5/6 A5/3 A5/3 D6/6 D6/3 D6/3 C6/6 C6/3 C6/3 | B5/12 D6/12 G5/24 |
[V.counter]
G4/24 B4/24 | D5/48 | E4/24 A4/24 | A4/24 F#4/24 | G4/24 E4/24 | A4/48 | A4/24 D5/24 | D5/12 B4/12 B4/24 |
[V.bass]
G2/12 D3/12 G2/12 D3/12 | G2/12 D3/12 B2/12 D3/12 | A2/12 E3/12 A2/12 C3/12 | D3/12 A2/12 F#2/12 D3/12 | E2/12 B2/12 E3/12 B2/12 | A2/12 E3/12 C3/12 E3/12 | D2/12 A2/12 D3/12 F#3/12 | G2/24 D3/12 G2/12 |
[V.chords]
G/48 | G/48 | Am/48 | D7/48 | Em/48 | Am/48 | D7/48 | G/48 |
`,
    fog: `
key: Am
meter: 48
bpm: 66

[F.lead]
A5/9 G#5/3 E5/12 r/24 | A4/9 G#4/3 E4/12 r/24 | C6/9 B5/3 G5/12 r/24 | F5/9 E5/3 C5/12 r/24 | A5/9 G#5/3 E5/12 E5/9 D#5/3 B4/12 | A4/48 |
[F.counter]
E4/48 | C4/48 | G4/48 | A4/48 | B4/48 | E4/48 |
[F.bass]
A1/48 | A1/48 | C2/48 | F2/48 | E2/48 | A1/48 |
[F.chords]
Am/48 | Am/48 | C/48 | F/48 | E7/48 | Am/48 |
`,
    win: `
key: G
meter: 48
bpm: 104

[A.lead]
B4/6 B4/3 B4/3 D5/6 D5/3 D5/3 G5/6 G5/3 G5/3 B5/6 B5/3 B5/3 | D6/24 B5/12 D6/12 | [G5 B5 D6 G6]/48 |
[A.bass]
G2/24 D3/24 | G2/24 D2/24 | G2/48 |
[A.chords]
G/48 | G/48 | G/48 |
`,
  },
  plan: {
    yard: {
      score: 'main', vol: 1.4, speed: 0.85,
      form: [
        { s: 'Y', lead: [['flute', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.2.3.2.', 0.4]] },
        { s: 'Y', lead: [['oboe', 0, 0.6]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.4], ['box', '........|....3...', 0.25, 12]], grow: true },
      ],
    },
    voyage: {
      score: 'main', vol: 1.1,
      form: [
        { s: 'V', lead: [['violins', 0, 0.65, 's']], bass: [['cellos', 0, 0.6]], grid: [['harp', 'x...x...', 0.4]] },
        { s: 'V', lead: [['violins', 0, 0.6, 's'], ['flute', 0, 0.25]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o.......|....f...', 0.45]] },
        { s: 'Y', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.4]] },
        { s: 'V', lead: [['violins', 0, 0.7, 's'], ['trumpet', -12, 0.35]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...o.o.', 0.5], ['cymbal', 'x.......|........', 0.3]] },
      ],
    },
    fog: {
      score: 'fog', vol: 1.5, fresh: true,
      form: [
        { s: 'F', lead: [['horn', -12, 0.75]], bass: [['cellos', 0, 0.5]], counter: [['violins', 0, 0.2]], grid: [['timpani', '~.......|........', 0.35]] },
        { s: 'F', lead: [['celesta', 0, 0.55], ['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1...3...', 0.3]] },
      ],
    },
    island: {
      score: 'main', vol: 1.15, speed: 0.9,
      form: [
        { s: 'Y', lead: [['violins', 0, 0.7], ['horn', -12, 0.5]], counter: [['flute', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.45], ['triangle', 'x.......', 0.3]] },
        { s: 'V', lead: [['trumpet', -12, 0.55], ['violins', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'o...f...', 0.45]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, vol: 0.7, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['trumpet', -12, 0.45], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.5], ['timpani', 'o.....~~', 0.5], ['cymbal', 'x.......', 0.35]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'yard';
    if (ball.vy < -6) return null;
    if (ball.z < -15) return 'island';
    if (ball.x < -16 && ball.z < 14) return 'fog';
    if (ball.z > 25 && ball.x > 16) return 'yard';
    return 'voyage';
  },
  sounds: {
    goal: (s, t) => [392, 494, 587, 784, 988].forEach((f, i) => s.voice('glass', f, t + i * 0.11, 1.4, 0.8)),
    spring: (s, t) => { s.tone(92, t, 0.7, 0.55, 'sine', 55); s.burst(t, 0.18, 0.3, 500); },
    'gust': (s, t) => s.burst(t, 1.1, 0.25, 900),
    check: (s, t) => [587, 880].forEach((f, i) => s.voice('harp', f, t + i * 0.13, 1, 0.9)),
  },
  world: { air: ['sea', 'wind', 'birds'], space: 0.4 },
};
