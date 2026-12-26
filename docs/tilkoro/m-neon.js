// 雨の未来都市の組曲。ジムノペディ1番とグノシエンヌ1番(サティ)の主題のほかは自作
const beat = 'x.....x.', back = '..x...x.';
export default {
  score: {
    // 屋上: ジムノペディ1番。3拍子
    main: `
key: D
meter: 36
bpm: 78

[A.lead]
r/36 | r/36 | r/36 | r/36 |
r/12 F#5/12 A5/12 | G5/12 F#5/12 C#5/12 | B4/12 C#5/12 D5/12 | A4/36 |
F#4/36 | _/36 | _/36 | _/36 |
[A.bass]
G2/36 | D2/36 | G2/36 | D2/36 |
G2/36 | D2/36 | G2/36 | D2/36 |
G2/36 | D2/36 | G2/36 | D2/36 |
[A.chords]
Gmaj7/36 | Dmaj7/36 | Gmaj7/36 | Dmaj7/36 |
Gmaj7/36 | Dmaj7/36 | Gmaj7/36 | Dmaj7/36 |
Gmaj7/36 | Dmaj7/36 | Gmaj7/36 | Dmaj7/36 |

[B.lead]
r/12 F#5/12 A5/12 | G5/12 F#5/12 C#5/12 | B4/12 C#5/12 D5/12 | A4/36 |
C#5/36 | F#5/36 | E5/36 | _/36 |
D5/12 E5/12 F#5/12 | A5/24 G5/12 | F#5/12 D5/12 B4/12 | D5/36 |
[B.bass]
G2/36 | D2/36 | G2/36 | D2/36 |
F#2/36 | B2/36 | E2/36 | A2/36 |
G2/36 | E2/36 | A2/36 | D2/36 |
[B.chords]
Gmaj7/36 | Dmaj7/36 | Gmaj7/36 | Dmaj7/36 |
F#m7/36 | Bm7/36 | Em7/36 | A7/36 |
Gmaj7/36 | Em7/36 | A7/36 | Dmaj7/36 |
`,
    // 樋と空飛ぶ車: 自作
    sky: `
key: Am
meter: 48
bpm: 104

[A.lead]
A4/12 E5/18 D5/6 C5/12 | D5/12 C5/6 A4/30 | C5/12 G5/18 E5/6 D5/12 | E5/48 |
A4/12 E5/18 D5/6 C5/12 | F5/12 E5/6 C5/30 | D5/12 C5/12 B4/12 G4/12 | A4/48 |
[A.bass]
A2/12 A2/12 E3/12 A2/12 | F2/12 F2/12 C3/12 F2/12 | C3/12 C3/12 G2/12 C3/12 | G2/12 G2/12 D3/12 G2/12 |
A2/12 A2/12 E3/12 A2/12 | F2/12 F2/12 C3/12 F2/12 | G2/12 G2/12 D3/12 G2/12 | A2/12 A2/12 E3/12 E2/12 |
[A.chords]
Am7/48 | Fmaj7/48 | Cmaj7/48 | G6/48 |
Am7/48 | Fmaj7/48 | G/48 | Am/48 |

[B.lead]
E5/24 A5/24 | G5/12 F5/12 E5/24 | D5/24 G5/24 | E5/36 C5/12 |
F5/24 A5/24 | G5/12 E5/12 C5/24 | B4/12 D5/12 F5/12 D5/12 | E5/48 |
[B.bass]
F2/24 C3/24 | C3/24 G2/24 | G2/24 D3/24 | A2/24 E3/24 |
D3/24 A2/24 | C3/24 G2/24 | B2/24 F3/24 | E2/24 B2/24 |
[B.chords]
Fmaj7/48 | Cmaj7/48 | G/48 | Am7/48 |
Dm7/48 | Cmaj7/48 | Bm7/48 | E7/48 |
`,
    // 雨の高架: 自作
    road: `
key: Em
meter: 48
bpm: 92

[A.lead]
B4/36 G4/12 | A4/24 B4/24 | D5/36 B4/12 | A4/48 |
B4/36 D5/12 | E5/24 D5/12 B4/12 | A4/24 F#4/24 | G4/48 |
[A.bass]
E2/24 B2/24 | C3/24 G2/24 | G2/24 D3/24 | D3/24 A2/24 |
E2/24 B2/24 | C3/24 G2/24 | D3/24 A2/24 | E2/24 B2/24 |
[A.chords]
Em7/48 | Cmaj7/48 | G/48 | Dsus4/48 |
Em7/48 | Cmaj7/48 | D/48 | Em/48 |

[B.lead]
G5/24 F#5/12 E5/12 | D5/48 | E5/24 D5/12 C5/12 | B4/48 |
C5/24 E5/24 | D5/24 B4/24 | A4/12 B4/12 C5/12 D5/12 | B4/48 |
[B.bass]
C3/24 G3/24 | G2/24 D3/24 | A2/24 E3/24 | E2/24 B2/24 |
A2/24 E3/24 | G2/24 D3/24 | A2/24 C3/24 | B2/24 F#2/24 |
[B.chords]
Cmaj7/48 | G/48 | Am7/48 | Em/48 |
Am7/48 | G/48 | Am7/48 | B7/48 |
`,
    // 屋台: グノシエンヌ1番の主題(うしろは自作)
    alley: `
key: Fm
meter: 48
bpm: 72

[A.lead]
C5/12 Eb5/6 D5/6 C5/24 | C5/12 Eb5/6 D5/6 C5/24 | C5/12 B4/12 C5/12 B4/12 | C5/48 |
F5/12 Eb5/6 D5/6 C5/24 | F5/12 Eb5/6 D5/6 C5/24 | C5/12 B4/12 G4/24 | C5/48 |
[A.bass]
F2/48 | F2/48 | F2/48 | F2/48 |
Bb2/48 | Bb2/48 | F2/48 | F2/48 |
[A.chords]
Fm/48 | Fm/48 | Fm/48 | Fm/48 |
Bbm/48 | Bbm/48 | Fm/48 | Fm/48 |

[B.lead]
Ab4/12 B4/6 C5/6 D5/24 | Eb5/12 D5/6 C5/6 B4/24 | C5/12 D5/12 Eb5/12 F5/12 | G5/48 |
F5/12 Eb5/12 D5/24 | Eb5/12 D5/12 C5/24 | D5/12 C5/12 B4/12 Ab4/12 | C5/48 |
[B.bass]
F2/48 | F2/48 | C3/48 | C3/48 |
Bb2/48 | F2/48 | G2/48 | F2/48 |
[B.chords]
Fm/48 | Fm/48 | Cm/48 | Cm/48 |
Bbm/48 | Fm/48 | G7/48 | Fm/48 |
`,
    // 光の広場と金魚: 自作
    plaza: `
key: C
meter: 48
bpm: 96

[A.lead]
E5/6 G5/6 B5/12 A5/24 | G5/12 E5/12 D5/24 | C5/6 E5/6 G5/12 F5/12 E5/12 | D5/48 |
E5/6 G5/6 C6/12 B5/24 | A5/12 G5/12 E5/24 | F5/12 A5/12 G5/12 D5/12 | E5/48 |
[A.bass]
C3/24 G3/24 | A2/24 E3/24 | F2/24 C3/24 | G2/24 D3/24 |
C3/24 G3/24 | A2/24 E3/24 | F2/24 G2/24 | C3/24 G2/24 |
[A.chords]
Cmaj7/48 | Am7/48 | Fmaj7/48 | G6/48 |
Cmaj7/48 | Am7/48 | F/24 G/24 | Cmaj7/48 |

[B.lead]
A5/24 C6/24 | B5/36 G5/12 | A5/12 G5/12 F5/12 E5/12 | G5/48 |
F5/24 A5/24 | G5/36 E5/12 | D5/12 E5/12 F5/12 A5/12 | G5/48 |
[B.bass]
F2/24 C3/24 | E2/24 B2/24 | D3/24 A2/24 | C3/24 G2/24 |
D3/24 A2/24 | E2/24 B2/24 | D3/24 F3/24 | G2/24 D3/24 |
[B.chords]
Fmaj7/48 | Em7/48 | Dm7/48 | Cmaj7/48 |
Dm7/48 | Em7/48 | Dm7/48 | G7/48 |
`,
    // 雨上がりの屋上庭園: 自作
    garden: `
key: G
meter: 36
bpm: 80

[A.lead]
B4/24 D5/12 | G5/36 | F#5/12 E5/12 D5/12 | E5/36 |
C5/24 E5/12 | D5/24 B4/12 | A4/12 B4/12 C5/12 | B4/36 |
[A.bass]
G2/36 | E2/36 | D3/36 | C3/36 |
A2/36 | G2/36 | D3/36 | G2/36 |
[A.chords]
G/36 | Em7/36 | D/36 | Cmaj7/36 |
Am7/36 | G/36 | D7/36 | G/36 |

[B.lead]
E5/24 G5/12 | A5/36 | B5/12 A5/12 G5/12 | D5/36 |
E5/12 D5/12 C5/12 | B4/24 D5/12 | C5/12 A4/12 F#4/12 | G4/36 |
[B.bass]
C3/36 | D3/36 | E3/36 | B2/36 |
C3/36 | G2/36 | D3/36 | G2/36 |
[B.chords]
Cmaj7/36 | D/36 | Em7/36 | Bm7/36 |
C/36 | G/36 | D7/36 | Gmaj7/36 |
`,
    // はじまりの画面: 自作
    menu: `
key: Bm
meter: 48
bpm: 76

[A.lead]
F#5/24 D5/24 | E5/36 C#5/12 | D5/24 B4/24 | A4/48 |
F#5/24 A5/24 | G5/36 E5/12 | F#5/12 E5/12 D5/12 C#5/12 | B4/48 |
[A.bass]
B2/48 | A2/48 | G2/48 | F#2/48 |
D3/48 | E3/48 | F#2/48 | B2/48 |
[A.chords]
Bm7/48 | A/48 | Gmaj7/48 | F#m7/48 |
Dmaj7/48 | Em7/48 | F#7/48 | Bm/48 |

[B.lead]
D5/12 E5/12 F#5/24 | A5/48 | G5/12 F#5/12 E5/24 | C#5/48 |
D5/12 E5/12 F#5/24 | B5/48 | A5/12 G5/12 E5/12 C#5/12 | D5/48 |
[B.bass]
G2/48 | D3/48 | E3/48 | A2/48 |
B2/48 | G2/48 | A2/48 | D3/48 |
[B.chords]
Gmaj7/48 | Dmaj7/48 | Em7/48 | A/48 |
Bm7/48 | Gmaj7/48 | A7/48 | Dmaj7/48 |
`,
    win: `
key: D
meter: 48
bpm: 104

[A.lead]
F#5/6 A5/6 D6/12 C#6/12 A5/12 | B5/12 D6/12 F#6/24 | G5/12 B5/12 A5/12 C#6/12 | D6/48 |
[A.bass]
D3/48 | B2/48 | G2/24 A2/24 | D3/48 |
[A.chords]
Dmaj7/48 | Bm7/48 | G/24 A/24 | D/48 |
`,
    over: `
key: Fm
meter: 48
bpm: 64

[A.lead]
C5/24 Ab4/24 | Bb4/24 G4/24 | Ab4/12 G4/12 F4/12 E4/12 | F4/48 |
[A.bass]
F2/48 | Eb2/48 | Db2/24 C2/24 | F2/48 |
[A.chords]
Fm/48 | Eb/48 | Db/24 C7/24 | Fm/48 |
`,
  },
  plan: {
    main: { vol: 1.8, form: [
      { s: 'A', lead: [['lead', 0, 0.75]], bass: [['synthbass', 0, 0.5]], grid: [['epiano', '.xx', 0.45], ['pad', 'o--', 0.22]] },
      { s: 'B', lead: [['lead', 0, 0.75], ['celesta', 12, 0.2]], bass: [['synthbass', 0, 0.5]], grid: [['epiano', '.xx', 0.45], ['pad', 'x--', 0.25]] },
      { s: 'A', lead: [['epiano', 0, 0.9]], bass: [['synthbass', 0, 0.45]], grid: [['pad', 'x--', 0.3], ['harp', '135', 0.25], ['wadaiko', 'x..', 0.2]] },
      { s: 'B', lead: [['glass', 0, 0.55], ['lead', -12, 0.4]], bass: [['synthbass', 0, 0.5]], grid: [['epiano', '.xx', 0.4], ['pad', 'x--', 0.3], ['hat', 'x,,', 0.4]] },
    ] },
    sky: { vol: 1.55, form: [
      { s: 'A', lead: [['lead', 0, 0.7]], bass: [['synthbass', 0, 0.8, 's']], grid: [['epiano', '..x...x.', 0.45], ['kick', beat, 0.8], ['hat', ',x,x,x,x', 0.5]] },
      { s: 'B', lead: [['lead', 0, 0.75]], bass: [['synthbass', 0, 0.8]], grid: [['pad', 'x-------', 0.3], ['harp', '13531353', 0.3], ['kick', beat, 0.8], ['snare', back, 0.3]] },
      { s: 'A', lead: [['epiano', 0, 0.8], ['glock', 12, 0.18]], bass: [['synthbass', 0, 0.8, 's']], grid: [['pad', 'x---x---', 0.25], ['kick', 'x..x..x.', 0.75], ['hat', 'x,x,x,x,', 0.5]] },
      { s: 'B', lead: [['lead', 0, 0.6], ['glass', 0, 0.3]], bass: [['synthbass', 0, 0.8]], grid: [['pad', 'x-------', 0.3], ['epiano', 'x..x..x.', 0.4], ['kick', beat, 0.8], ['snare', back, 0.3], ['hat', ',,,,,,,,', 0.6]] },
    ] },
    road: { vol: 1.55, form: [
      { s: 'A', lead: [['epiano', 0, 0.85]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.3], ['kick', 'x.......', 0.7], ['hat', ',.,.,.,.', 0.6]] },
      { s: 'B', lead: [['lead', 0, 0.65]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.3], ['epiano', '1.3.5.3.', 0.4], ['kick', beat, 0.7], ['tom', '......x.', 0.5]] },
      { s: 'A', lead: [['glass', 0, 0.6]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.3], ['harp', '15351535', 0.3], ['kick', beat, 0.65], ['snare', back, 0.22]] },
      { s: 'B', lead: [['lead', 0, 0.55], ['celesta', 12, 0.22]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x---x---', 0.28], ['epiano', '..x...x.', 0.4], ['wadaiko', 'x.......', 0.35], ['hat', ',x,x,x,x', 0.45]] },
    ] },
    alley: { vol: 1.55, form: [
      { s: 'A', lead: [['lead', 0, 0.7]], bass: [['synthbass', 0, 0.6]], grid: [['epiano', 'o.x.x.x.', 0.45], ['wadaiko', 'x.......', 0.3]] },
      { s: 'B', lead: [['clarinet', 0, 0.55]], bass: [['synthbass', 0, 0.6]], grid: [['epiano', 'o.x.x.x.', 0.45], ['pad', 'x-------', 0.2], ['wood', '..x...x.', 0.3]] },
      { s: 'A', lead: [['epiano', 0, 0.85], ['celesta', 12, 0.2]], bass: [['synthbass', 0, 0.6]], grid: [['pad', 'x-------', 0.28], ['harp', 'o.x.x.x.', 0.35], ['tom', 'x...x...', 0.3]] },
      { s: 'B', lead: [['lead', 0, 0.7], ['glass', 12, 0.2]], bass: [['synthbass', 0, 0.6]], grid: [['epiano', 'o.x.x.x.', 0.45], ['wadaiko', 'x.......', 0.35], ['hat', ',,x,,,x,', 0.45]] },
    ] },
    plaza: { vol: 1.55, form: [
      { s: 'A', lead: [['glass', 0, 0.65]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.32], ['harp', '12345432', 0.3], ['kick', beat, 0.7], ['hat', ',x,x,x,x', 0.45]] },
      { s: 'B', lead: [['lead', 0, 0.65]], bass: [['synthbass', 0, 0.75]], grid: [['pad', 'x-------', 0.3], ['epiano', 'x.x..x.x', 0.4], ['kick', beat, 0.75], ['snare', back, 0.3], ['hat', ',,,,,,,,', 0.55]] },
      { s: 'A', lead: [['lead', 0, 0.6], ['celesta', 12, 0.25]], bass: [['synthbass', 0, 0.7, 's']], grid: [['pad', 'x---x---', 0.28], ['epiano', '..x...x.', 0.45], ['kick', 'x.x...x.', 0.7], ['snare', back, 0.28]] },
      { s: 'B', lead: [['glass', 0, 0.55], ['violins', -12, 0.3]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.35], ['harp', '54321234', 0.3], ['wadaiko', 'x.......', 0.35], ['hat', 'x,x,x,x,', 0.45]] },
    ] },
    garden: { vol: 1.55, form: [
      { s: 'A', lead: [['epiano', 0, 0.9]], bass: [['synthbass', 0, 0.45]], grid: [['pad', 'x--', 0.3], ['harp', '135', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['pad', 'x--', 0.28], ['harp', '135', 0.35], ['triangle', 'x..', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['celesta', 12, 0.22]], bass: [['cellos', 0, 0.45]], grid: [['epiano', '.xx', 0.4], ['pad', 'x--', 0.22]] },
      { s: 'B', lead: [['lead', 0, 0.55]], bass: [['synthbass', 0, 0.45]], grid: [['pad', 'x--', 0.3], ['epiano', '153', 0.35], ['wadaiko', 'x..', 0.2]] },
    ] },
    menu: { vol: 1.55, form: [
      { s: 'A', lead: [['glass', 0, 0.55]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x-------', 0.35], ['epiano', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['lead', 0, 0.65]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x-------', 0.32], ['epiano', 'x...x...', 0.45], ['wadaiko', 'x.......', 0.25]] },
      { s: 'A', lead: [['epiano', 0, 0.85]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x-------', 0.35], ['harp', '12345432', 0.25], ['kick', 'x.......', 0.45]] },
      { s: 'B', lead: [['glass', 0, 0.4], ['lead', -12, 0.45]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x-------', 0.35], ['celesta', '..5...3.', 0.3]] },
    ] },
    win: { fresh: true, last: true, vol: 1.35, form: [{ s: 'A', lead: [['lead', 0, 0.7], ['glock', 0, 0.3]], bass: [['synthbass', 0, 0.7]], grid: [['pad', 'x-------', 0.35], ['harp', '12345678', 0.35], ['kick', beat, 0.6], ['cymbal', 'x.......', 0.25]] }] },
    over: { fresh: true, last: true, vol: 1.35, form: [{ s: 'A', lead: [['epiano', 0, 0.9]], bass: [['synthbass', 0, 0.55]], grid: [['pad', 'x-------', 0.35], ['wadaiko', 'x.......', 0.35]] }] },
  },
  band: {
    epiano: { short: { lo: 40, hi: 96, sec: 2.2, tap: 0.04, parts: [[1, 1, 1.8], [2, 0.35, 0.9], [3, 0.1, 0.45], [7, 0.06, 0.08]] }, seat: [-0.2, 0.55, 0.4], centre: 66 },
    lead: { long: { lo: 45, hi: 93, sec: 4, voices: 3, spread: 12, vib: 9, attack: 0.05, amp: (k, f) => (k % 2 ? 1 : 0.45) / k / (1 + (f / 2600) ** 2) }, seat: [0.12, 0.42, 0.5], centre: 72 },
    glass: { long: { lo: 55, hi: 98, sec: 3.5, voices: 4, spread: 10, vib: 6, attack: 0.03, amp: (k) => [0, 1, 0.3, 0.05, 0.18][k] || 0 }, seat: [0.25, 0.42, 0.65], centre: 76 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.42, 0.55], centre: 62 },
    synthbass: { long: { lo: 28, hi: 60, sec: 3, voices: 2, spread: 7, vib: 0, attack: 0.01, amp: (k, f) => 1 / k / (1 + (f / 500) ** 2) }, seat: [0, 0.6, 0.1], centre: 43, low: 33 },
    kick: { drum: { sec: 0.4, noise: [0.08, 0.02, 0, 0.15], parts: [[0.12, 1, 0.3], [0.22, 0.3, 0.1]] }, seat: [0, 0.55, 0.15] },
    hat: { drum: { sec: 0.12, noise: [0.7, 0.06, 0.85, 1], parts: [] }, seat: [0.3, 0.13, 0.2] },
    tom: { drum: { sec: 0.45, noise: [0.12, 0.05, 0, 0.3], parts: [[0.25, 1, 0.35], [0.38, 0.4, 0.18]] }, seat: [-0.25, 0.32, 0.3] },
    wadaiko: { drum: { sec: 1.2, noise: [0.25, 0.08, 0, 0.12], parts: [[0.16, 1, 1], [0.27, 0.5, 0.5], [0.39, 0.25, 0.25]] }, seat: [0, 0.55, 0.45] },
  },
  bridge: { run: 'harp', hold: [['pad', 0.25]], roll: 'wadaiko', swell: 'swell' },
  world: { air: ['rain', 'wind'], space: 0.35 },
  sounds: {
    goal: (s, t) => [587, 740, 880, 1109, 1175].forEach((f, i) => s.voice('glass', f, t + i * 0.1, 1.4, 0.7)),
    timeup: (s, t) => [349, 311, 262, 175].forEach((f, i) => s.voice('synth', f, t + i * 0.22, 0.6, 0.6)),
    // 雨にぬれた床: 短い水しぶきを重ねる
    hop: (s, t) => { s.tone(330, t, 0.1, 0.12, 'sine', 620); s.burst(t, 0.12, 0.2, 2400); },
    spring: (s, t) => { s.tone(180, t, 0.3, 0.28, 'triangle', 720); s.burst(t, 0.18, 0.18, 3000); },
    ride: (s, t) => { s.tone(110, t, 0.6, 0.16, 'sawtooth', 220); s.tone(880, t + 0.05, 0.14, 0.1, 'sine'); s.tone(1175, t + 0.2, 0.2, 0.1, 'sine'); },
    bump: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(150, t, 0.14, 0.35 * k, 'sine', 70); s.tone(990, t, 0.08, 0.1 * k, 'square', 660); },
    splash: (s, t) => { s.burst(t, 0.35, 0.3, 1800); s.tone(520, t, 0.2, 0.08, 'sine', 200); },
    ding: (s, t) => { s.tone(1319, t, 0.5, 0.14, 'sine'); s.tone(1976, t, 0.35, 0.06, 'sine'); },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'menu';
    if (mode !== 'play') return null;
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 46) return 'garden';
    if (x > 39 && z > 28) return 'plaza';
    if (z > 34 && x > 25) return 'alley';
    if (z > 31.5) return 'road';
    return z > 7 || x > 12 ? 'sky' : 'main';
  },
};
