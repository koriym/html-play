// 銀河鉄道の夜の組曲。町と終点は伝わる旋律、川・野・火は自作。
const air = (k) => [0, 1, 0.05, 0.02][k] || 0;

export default {
  score: {
    // 星めぐりの歌(宮沢賢治)
    main: `
key: G
meter: 24
bpm: 84

[A.lead]
r/21 D4/3 | G4/9 A4/3 B4/9 D5/3 | D5/9 D5/3 E5/9 D5/3 | B4/12 G4/9 G4/3 | G4/9 A4/3 B4/9 D5/3 | D5/9 D5/3 A4/9 G4/3 | E4/12 r/9 D4/3 |
G4/9 A4/3 B4/9 D5/3 | D5/9 D5/3 E5/9 D5/3 | B4/12 G4/9 G4/3 | G4/9 A4/3 B4/9 D5/3 | D5/9 D5/3 A4/9 G4/3 | E4/12 D5/9 D5/3 |
E5/9 D5/3 B4/9 A4/3 | G4/9 A4/3 B4/9 G4/3 | E4/12 r/9 D4/3 | D4/9 D4/3 E4/9 G4/3 | A4/9 D5/3 B4/9 A4/3 | G4/24 |
[A.bass]
D3/24 | G2/24 | G2/12 C3/12 | G2/12 D3/12 | G2/24 | D3/24 | C3/24 |
G2/24 | G2/12 C3/12 | G2/12 D3/12 | G2/24 | D3/24 | C3/12 D3/12 |
E3/12 D3/12 | G2/24 | C3/24 | G2/12 E3/12 | D3/12 D2/12 | G2/24 |
[A.chords]
D7/24 | G/24 | G/12 C/12 | G/24 | G/24 | D/24 | C/24 |
G/24 | G/12 C/12 | G/24 | G/24 | D/24 | C/12 D7/12 |
Em/24 | G/24 | C/24 | G/12 Em/12 | D7/24 | G/24 |

[B.lead]
B5/12 D6/12 | E6/24 | D6/12 B5/12 | A5/24 | G5/12 B5/12 | C6/12 E6/12 | D6/24 | _/24 |
[B.bass]
G2/24 | C3/24 | G2/24 | D3/24 | E3/24 | C3/24 | D3/24 | D3/24 |
[B.chords]
G/24 | Cmaj7/24 | G/24 | D/24 | Em/24 | C/24 | D/24 | D7/24 |
`,
    // 天の川(自作)
    sky: `
key: D
meter: 48
bpm: 76

[A.lead]
F#5/36 E5/12 | G#5/48 | A5/24 F#5/12 D5/12 | E5/48 | F#5/24 A5/24 | B5/36 G#5/12 | A5/24 C#6/24 | B5/48 |
[A.counter]
A4/48 | B4/48 | D5/48 | B4/24 G#4/24 | A4/48 | E5/48 | F#5/48 | E5/48 |
[A.bass]
D3/48 | D3/48 | B2/48 | E3/48 | D3/48 | D3/48 | F#2/48 | E2/48 |
[A.chords]
Dmaj7/48 | E/D/48 | Bm7/48 | E/48 | Dmaj7/48 | E/D/48 | F#m7/48 | E/48 |

[B.lead]
D6/24 B5/12 G5/12 | A5/48 | C#6/24 A5/12 F#5/12 | G#5/48 | B5/24 G5/12 D5/12 | F#5/24 A5/24 | B5/24 C#6/24 | A5/48 |
[B.counter]
B4/48 | C#5/48 | A4/48 | B4/48 | G4/48 | A4/48 | D5/24 E5/24 | C#5/48 |
[B.bass]
G2/48 | A2/48 | F#2/48 | E3/48 | G2/48 | D3/48 | G2/24 A2/24 | D3/48 |
[B.chords]
Gmaj7/48 | A/48 | F#m7/48 | E/48 | Gmaj7/48 | D/48 | G/24 A/24 | D/48 |
`,
    // 交響曲「新世界より」第2楽章(ドヴォルザーク)
    train: `
key: C
meter: 48
bpm: 66

[A.lead]
E5/18 G5/6 G5/24 | E5/18 D5/6 C5/24 | D5/18 E5/6 G5/18 E5/6 | D5/48 | E5/18 G5/6 G5/24 | E5/18 D5/6 C5/24 | D5/12 E5/12 D5/18 C5/6 | C5/48 |
[A.counter]
G4/48 | E4/48 | F4/48 | G4/24 F4/24 | G4/48 | E4/48 | F4/24 F4/24 | E4/48 |
[A.bass]
C3/24 G2/24 | A2/24 E3/24 | D3/24 A2/24 | G2/24 D3/24 | C3/24 G2/24 | A2/24 E3/24 | D3/24 G2/24 | C3/48 |
[A.chords]
C/48 | Am/48 | Dm7/48 | G7/48 | C/48 | Am/48 | Dm7/24 G7/24 | C/48 |

[B.lead]
A5/18 C6/6 C6/24 | B5/12 G5/12 A5/24 | A5/12 C6/12 B5/12 G5/12 | A5/48 | A5/18 C6/6 C6/24 | B5/12 G5/12 A5/24 | A5/12 C6/12 B5/12 G5/12 | A5/48 |
[B.counter]
E5/48 | E5/48 | E5/24 D5/24 | E5/48 | F5/48 | E5/48 | E5/24 D5/24 | E5/24 D5/24 |
[B.bass]
A2/48 | E3/24 A2/24 | A2/24 G2/24 | A2/48 | F2/48 | E3/24 A2/24 | A2/24 G2/24 | A2/24 G2/24 |
[B.chords]
Am/48 | Em/24 Am/24 | Am/24 G/24 | Am/48 | F/48 | Em/24 Am/24 | Am/24 G/24 | Am/24 G7/24 |
`,
    // りんどうの野(自作のワルツ)
    meadow: `
key: E
meter: 36
bpm: 96

[A.lead]
B4/12 E5/12 G#5/12 | F#5/24 E5/12 | C#5/12 E5/12 A5/12 | G#5/36 | B4/12 E5/12 G#5/12 | B5/24 A5/12 | G#5/12 F#5/12 D#5/12 | E5/36 |
[A.bass]
E3/36 | B2/36 | A2/36 | E3/36 | C#3/36 | A2/36 | B2/36 | E3/36 |
[A.chords]
E/36 | B/36 | A/36 | E/36 | C#m/36 | F#m7/36 | B7/36 | E/36 |

[B.lead]
C#6/24 B5/12 | A5/24 G#5/12 | B5/12 A5/12 F#5/12 | G#5/36 | A5/24 G#5/12 | F#5/24 E5/12 | D#5/12 F#5/12 A5/12 | G#5/24 r/12 |
[B.bass]
A2/36 | F#2/36 | B2/36 | G#2/36 | F#2/36 | A2/36 | B2/36 | E3/36 |
[B.chords]
A/36 | F#m/36 | B7/36 | G#m/36 | F#m/36 | A/36 | B7/36 | E/36 |
`,
    // さそりの火(自作)
    fire: `
key: Am
meter: 48
bpm: 92

[A.lead]
A3/18 E4/6 E4/24 | F4/12 E4/12 D4/12 E4/12 | C4/18 A3/6 B3/12 C4/12 | B3/48 | A3/18 E4/6 A4/24 | G4/12 F4/12 E4/12 D4/12 | E4/12 C4/12 B3/18 A3/6 | A3/48 |
[A.bass]
A2/48 | D2/48 | A2/48 | E2/48 | A2/48 | D2/24 G2/24 | E2/48 | A2/48 |
[A.chords]
Am/48 | Dm/48 | Am/48 | E7/48 | Am/48 | Dm/24 G/24 | E7/48 | Am/48 |

[B.lead]
C5/24 A4/12 C5/12 | E5/36 D5/12 | D5/24 B4/12 D5/12 | C5/48 | A4/24 F4/12 A4/12 | C5/24 E5/24 | D5/12 C5/12 B4/24 | A4/48 |
[B.bass]
F2/48 | C3/48 | G2/48 | A2/48 | F2/48 | C3/48 | E2/48 | A2/48 |
[B.chords]
F/48 | C/48 | G/48 | Am/48 | F/48 | C/48 | E7/48 | Am/48 |
`,
    // 賛美歌「主よみもとに近づかん」(L. メーソン)
    cross: `
key: C
meter: 48
bpm: 72

[A.lead]
E5/24 D5/24 | C5/36 C5/12 | A4/24 A4/24 | G4/48 | C5/24 E5/24 | D5/48 |
[A.counter]
G4/48 | A4/48 | F4/48 | E4/48 | E4/24 G4/24 | G4/48 |
[A.bass]
C3/48 | F2/48 | F2/48 | C3/48 | C3/24 E3/24 | G2/48 |
[A.chords]
C/48 | F/48 | F/48 | C/48 | C/48 | G/48 |

[B.lead]
E5/24 D5/24 | C5/36 C5/12 | A4/24 A4/24 | G4/48 | C5/24 B4/12 C5/12 | D5/48 | C5/48 |
[B.counter]
G4/48 | A4/48 | F4/48 | E4/48 | E4/48 | F4/48 | E4/48 |
[B.bass]
C3/48 | F2/48 | F2/48 | C3/48 | C3/24 E3/24 | G2/48 | C3/48 |
[B.chords]
C/48 | F/48 | F/48 | C/48 | C/48 | G7/48 | C/48 |

[C.lead]
G5/24 A5/24 | G5/36 G5/12 | E5/24 G5/24 | G5/24 A5/24 | G5/36 E5/12 | D5/48 |
[C.counter]
E5/24 F5/24 | E5/48 | C5/48 | E5/24 F5/24 | E5/48 | B4/48 |
[C.bass]
C3/24 F2/24 | C3/48 | C3/48 | C3/24 F2/24 | C3/48 | G2/48 |
[C.chords]
C/24 F/24 | C/48 | C/48 | C/24 F/24 | C/48 | G/48 |
`,
    win: `
key: C
meter: 48
bpm: 96

[A.lead]
C5/12 E5/12 G5/12 C6/12 | A5/24 A5/24 | G5/36 E5/12 | [E5 G5 C6]/48 | _/48 |
[A.bass]
C3/48 | F2/48 | C3/24 G2/24 | C2/48 | _/48 |
[A.chords]
C/48 | F/48 | C/24 G7/24 | C/48 | C/48 |
`,
    timeup: `
key: Am
meter: 48
bpm: 66

[A.lead]
E5/24 D5/24 | C5/24 B4/24 | [A4 C5 E5]/48 |
[A.bass]
C3/48 | E2/48 | A2/48 |
[A.chords]
C/48 | E7/48 | Am/48 |
`,
  },
  band: {
    organ: { long: { lo: 36, hi: 96, sec: 4, voices: 3, spread: 5, vib: 2, attack: 0.08, amp: (k) => [0, 1, 0.6, 0.25, 0.35, 0, 0.12, 0, 0.1][k] || 0 }, seat: [0, 0.3, 0.6], centre: 60 },
    whistle: { long: { lo: 57, hi: 100, sec: 3, voices: 1, spread: 0, vib: 22, attack: 0.07, hiss: 0.05, amp: air }, seat: [0.2, 0.34, 0.55], centre: 79 },
    choir: { long: { lo: 48, hi: 84, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.45, 0.65], centre: 64 },
    // 汽車の蒸気の拍
    chuff: { drum: { sec: 0.2, noise: [0.8, 0.09, 0.2, 0.5], parts: [] }, seat: [-0.15, 0.2, 0.25] },
  },
  plan: {
    main: {
      vol: 1.35,
      form: [
        { s: 'A', lead: [['whistle', 12, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.', 0.45]] },
        { s: 'B', lead: [['celesta', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['box', '1324', 0.35, 12]] },
        { s: 'A', lead: [['flute', 12, 0.6], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['violins', 'x-', 0.25], ['harp', '12345432', 0.35], ['triangle', 'x...', 0.3], ['tambourine', '..,.', 0.3]] },
      ],
    },
    sky: {
      vol: 1.35,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.75]], counter: [['choir', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345432', 0.4, 12]] },
        { s: 'B', lead: [['flute', 0, 0.6]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45], ['triangle', 'x.......', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['glock', 0, 0.25]], counter: [['horn', -12, 0.35]], bass: [['organ', 0, 0.35]], grid: [['box', '13243546', 0.3]] },
        { s: 'B', lead: [['whistle', 0, 0.6]], counter: [['choir', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1.2.3.4.', 0.35, 12]] },
      ],
    },
    train: {
      vol: 1.25,
      form: [
        { s: 'A', lead: [['oboe', 0, 0.65]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['chuff', 'X,x,X,x,', 0.55]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['chuff', 'X,x,X,x,', 0.5], ['harp', '1353', 0.35]] },
        { s: 'A', lead: [['cellos', -24, 0.8], ['whistle', 0, 0.3]], counter: [['organ', 0, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['chuff', 'X,x,X,x,', 0.45], ['glock', '....3...', 0.3, 12]] },
      ],
    },
    meadow: {
      vol: 1.35,
      form: [
        { s: 'A', lead: [['glock', 12, 0.45], ['celesta', 0, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['harp', '.xx', 0.3]] },
        { s: 'B', lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['violins', '.,,', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['box', '135', 0.4], ['triangle', 'x..', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.55], ['glock', 0, 0.25]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135', 0.45]] },
      ],
    },
    fire: {
      vol: 1.05,
      form: [
        { s: 'A', lead: [['cellos', -12, 0.85]], bass: [['organ', 0, 0.3]], grid: [['timpani', 'o.....o.', 0.45], ['violins', '~-', 0.18]] },
        { s: 'B', lead: [['horn', 0, 0.65]], bass: [['cellos', 0, 0.65]], grid: [['violins', 'xxxx', 0.25], ['timpani', 'o...f...', 0.45]] },
        { s: 'A', lead: [['violins', 12, 0.65], ['trumpet', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345432', 0.3], ['timpani', 'o..o..o.', 0.45], ['swell', 'x', 0.2]] },
      ],
    },
    cross: {
      vol: 1.4,
      form: [
        { s: 'A', lead: [['organ', 0, 0.55]], counter: [['organ', 0, 0.25]], bass: [['organ', 0, 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.6]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'C', lead: [['violins', 0, 0.65], ['choir', 0, 0.35]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.65], ['organ', 0, 0.25]], grid: [['glock', '1...3...', 0.25, 12]] },
        { s: 'B', lead: [['choir', 0, 0.55], ['celesta', 12, 0.3]], counter: [['organ', 0, 0.25]], bass: [['organ', 0, 0.35]], grid: [['box', '13245342', 0.25]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.5], ['violins', 0, 0.6], ['choir', 0, 0.35]], bass: [['organ', 0, 0.35]], grid: [['harp', '12345678', 0.35]] }] },
    timeup: { fresh: true, last: true, form: [{ s: 'A', lead: [['box', 0, 0.7]], bass: [['cellos', 0, 0.5]] }] },
  },
  // 玉の居る場所で曲を替える
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'timeup';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x < 9 && ball.y < 6) return 'main';
    if (ball.z > 44 && ball.x < 39) return 'cross';
    if (ball.z > 39.5) return 'fire';
    if (ball.z > 26.5 && ball.x > 40) return 'meadow';
    return ball.x > 28.3 ? 'train' : 'sky';
  },
  sounds: {
    // 玉は硝子のように澄んで当たる
    hit: (s, t, v) => { const a = Math.min(v / 9, 1); s.tone(523, t, 0.16, a * 0.16, 'sine', 494); s.tone(1568, t, 0.07, a * 0.05); s.burst(t, 0.05, a * 0.12, 900); },
    // 汽笛
    ride: (s, t) => { for (const f of [392, 466, 587]) { s.tone(f, t, 0.45, 0.07, 'triangle'); s.tone(f, t + 0.55, 0.9, 0.07, 'triangle', f * 0.98); } s.burst(t, 1.2, 0.08, 1600); },
    check: (s, t) => [784, 1175, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 1.2, 0.6)),
    goal: (s, t) => [523, 784, 1047, 1319, 1568, 2093].forEach((f, i) => s.voice('box', f, t + i * 0.1, 1.6, 0.8)),
  },
  world: { air: ['wind', 'crickets'], space: 0.45 },
  bridge: { run: 'harp', hold: [['choir', 0.2]], roll: 'timpani', swell: 'swell' },
};
