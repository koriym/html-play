// ラモー「めんどり」、ドイツ民謡「もみの木」、フォスター「草競馬」。旋律は記憶による
export default {
  band: { harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 } },
  score: {
    main: `
key: Gm
meter: 48
bpm: 104
[A.lead]
D5/6 D5/6 D5/6 D5/6 D5/6 D5/6 G5/12 | Bb4/6 D5/6 G5/6 Bb5/6 D6/12 r/12 | A5/6 A5/6 A5/6 A5/6 A5/6 A5/6 D6/12 | F#5/6 A5/6 D6/6 C6/6 Bb5/12 r/12 |
D5/6 D5/6 D5/6 D5/6 D5/6 D5/6 Bb5/12 | A5/6 G5/6 F5/6 Eb5/6 D5/12 r/12 | C5/6 Eb5/6 G5/6 C6/6 A5/6 F#5/6 D5/12 | G5/12 D5/12 G4/12 r/12 |
[A.bass]
G2/24 G3/24 | G2/24 r/24 | D3/24 D2/24 | D3/24 G2/24 | G2/24 G3/24 | C3/24 D3/24 | C3/24 D3/24 | G2/36 r/12 |
[A.chords]
Gm/48 | Gm/48 | D/48 | D/24 Gm/24 | Gm/48 | Cm/24 D/24 | Cm/24 D/24 | Gm/48 |
[B.lead]
F5/6 F5/6 F5/6 F5/6 F5/6 F5/6 Bb5/12 | D5/6 F5/6 Bb5/6 D6/6 F6/12 r/12 | Eb6/6 D6/6 C6/6 Bb5/6 C6/6 Bb5/6 A5/6 G5/6 | F5/6 A5/6 C6/6 A5/6 Bb5/12 r/12 |
G5/6 G5/6 G5/6 G5/6 G5/6 G5/6 C6/12 | A5/6 A5/6 A5/6 A5/6 A5/6 A5/6 D6/12 | Bb5/6 G5/6 Eb5/6 C5/6 D5/6 F#5/6 A5/6 C6/6 | Bb5/12 A5/12 G5/24 |
[B.bass]
Bb2/24 Bb3/24 | Bb2/24 r/24 | C3/24 A2/24 | F3/24 Bb2/24 | C3/24 C2/24 | D3/24 D2/24 | Eb3/24 D3/24 | D3/24 G2/24 |
[B.chords]
Bb/48 | Bb/48 | Cm/24 Am/24 | F/24 Bb/24 | Cm/48 | D/48 | Eb/24 D/24 | D/24 Gm/24 |
`,
    fir: `
key: F
meter: 36
bpm: 76
[P.lead]
r/24 C4/12 |
[P.chords]
C7/36 |
[A.lead]
F4/9 F4/3 F4/18 G4/6 | A4/9 A4/3 A4/18 A4/6 | G4/6 A4/6 Bb4/12 E4/12 | G4/12 F4/12 r/6 C5/6 |
[A.counter]
A3/36 | C4/36 | Bb3/36 | Bb3/12 A3/24 |
[A.bass]
F2/24 C3/12 | F2/24 C3/12 | C3/24 C2/12 | C3/12 F2/24 |
[A.chords]
F/36 | F/36 | C7/36 | C7/12 F/24 |
[B.lead]
C5/6 A4/6 D5/18 C5/6 | C5/12 Bb4/12 r/6 Bb4/6 | Bb4/6 G4/6 C5/18 Bb4/6 | Bb4/12 A4/12 C4/12 |
[B.counter]
A3/12 F4/24 | E4/36 | E4/24 G4/12 | F4/24 r/12 |
[B.bass]
F2/12 Bb2/24 | C3/36 | C3/24 E2/12 | F2/24 r/12 |
[B.chords]
F/12 Bb/24 | C7/36 | C7/36 | F/36 |
[C.lead]
F4/9 F4/3 F4/18 G4/6 | A4/9 A4/3 A4/18 A4/6 | G4/6 A4/6 Bb4/12 E4/12 | G4/12 F4/12 C4/12 |
[C.counter]
C4/36 | F4/18 Eb4/18 | D4/12 E4/24 | E4/12 C4/12 r/12 |
[C.bass]
F2/24 E2/12 | D2/24 C2/12 | Bb1/24 C2/12 | C2/12 F2/12 r/12 |
[C.chords]
F/36 | Dm/18 F7/18 | Gm/12 C7/24 | C7/12 F/24 |
`,
    race: `
key: C
meter: 24
bpm: 96
[A.lead]
G4/6 G4/6 E4/6 G4/6 | A4/6 G4/6 E4/12 | r/6 E4/6 D4/12 | r/6 E4/6 D4/12 |
G4/6 G4/6 E4/6 G4/6 | A4/6 G4/6 E4/12 | D4/12 E4/6 D4/6 | C4/18 r/6 |
[A.counter]
E4/12 C4/12 | C4/12 C4/12 | B3/24 | B3/24 |
E4/12 C4/12 | C4/12 C4/12 | B3/12 F3/12 | E3/18 r/6 |
[A.bass]
C2/12 G2/12 | F2/12 C2/12 | G2/12 D2/12 | G2/12 B1/12 |
C2/12 G2/12 | F2/12 C2/12 | G2/12 B1/12 | C2/24 |
[A.chords]
C/24 | F/12 C/12 | G7/24 | G7/24 | C/24 | F/12 C/12 | G7/24 | C/24 |
[B.lead]
C4/9 C4/3 E4/6 G4/6 | C5/24 | A4/9 A4/3 C5/6 A4/6 | G4/24 |
G4/6 G4/6 E4/6 G4/6 | A4/6 G4/6 E4/12 | D4/9 E4/3 F4/3 E4/3 D4/6 | C4/18 r/6 |
[B.counter]
E3/24 | E4/12 G4/12 | F4/24 | E4/12 C4/12 |
E4/12 C4/12 | C4/12 C4/12 | B3/12 G3/12 | E3/18 r/6 |
[B.bass]
C2/12 G2/12 | C2/12 E2/12 | F2/12 C2/12 | C2/12 G2/12 |
C2/12 G2/12 | F2/12 C2/12 | G2/12 B1/12 | C2/24 |
[B.chords]
C/24 | C/24 | F/24 | C/24 | C/24 | F/12 C/12 | G7/24 | C/24 |
`,
    win: `
key: G
meter: 48
bpm: 104
[A.lead]
D5/6 D5/6 D5/6 D5/6 D5/6 D5/6 G5/12 | B4/6 D5/6 G5/6 B5/6 D6/12 r/12 | C6/6 B5/6 A5/6 G5/6 F#5/6 A5/6 D6/12 | [B4 D5 G5]/48 |
[A.bass]
G2/24 G3/24 | G2/24 r/24 | D3/24 D2/24 | G2/48 |
[A.chords]
G/48 | G/48 | D/48 | G/48 |
`,
  },
  plan: {
    main: { form: [
      { s: 'A', loud: 0.8, lead: [['harpsichord', 0, 1]], bass: [['pizz', 0, 0.6]] },
      { s: 'B', lead: [['harpsichord', 0, 1], ['oboe', -12, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['pizz', '.1.3.1.3', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.8]], bass: [['bassoon', 0, 0.6]], grid: [['harpsichord', '15351535', 0.4]] },
      { s: 'B', loud: 1.1, lead: [['violins', 0, 0.75], ['harpsichord', 0, 0.7]], bass: [['cellos', 0, 0.7]], grid: [['pizz', '.3.5.3.5', 0.35]] },
    ] },
    snow: { score: 'fir', form: [
      { s: 'P', loud: 0.6, lead: [['cellos', -12, 0.8]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'A', loud: 0.8, lead: [['cellos', -12, 1]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1.3.5.', 0.5]] },
      { s: 'B', loud: 0.85, lead: [['cellos', -12, 1]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.4]], grid: [['harp', '135853', 0.45]] },
      { s: 'C', loud: 0.75, lead: [['cellos', -12, 1]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1.3.5.', 0.45]] },
      { s: 'A', loud: 0.95, lead: [['violins', 12, 0.7], ['cellos', -12, 0.5]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135853', 0.45]] },
      { s: 'B', loud: 1.05, lead: [['violins', 12, 0.75], ['cellos', -12, 0.5]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135853', 0.45]] },
      { s: 'C', loud: 0.7, lead: [['flute', 12, 0.8]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.45]], grid: [['celesta', '1.5.8.', 0.35, 0]] },
    ] },
    garden: { score: 'race', form: [
      { s: 'A', loud: 0.9, lead: [['cellos', -12, 1], ['bassoon', -12, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['harpsichord', '..5...5.', 0.5]] },
      { s: 'B', lead: [['cellos', -12, 0.9], ['bassoon', -12, 0.7]], counter: [['horn', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harpsichord', '..5...5.', 0.5]] },
      { s: 'A', loud: 0.75, lead: [['flute', 12, 0.7]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '..3...5.', 0.35, 0]] },
      { s: 'B', loud: 0.9, lead: [['oboe', 0, 0.8]], counter: [['clarinet', 0, 0.45]], bass: [['bassoon', 0, 0.6]], grid: [['harpsichord', '..3...5.', 0.45]] },
      { s: 'A', loud: 1.05, lead: [['violins', 12, 0.7], ['horn', 0, 0.5]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['glock', '1...5...', 0.25, 0]] },
      { s: 'B', loud: 1.15, lead: [['violins', 12, 0.75], ['trumpet', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7], ['pizz', 0, 0.6]], grid: [['glock', '1...5...', 0.25, 0]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [
      { s: 'A', lead: [['violins', 0, 0.9], ['harpsichord', 0, 0.8], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['harp', '1358', 0.5]] },
    ] },
  },
  world: { air: ['birds'], space: 0.3 },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    return ball.x >= 123 ? 'garden' : ball.x >= 57 ? 'snow' : 'main';
  },
};
