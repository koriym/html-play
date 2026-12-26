// お菓子工場の曲。ピチカートとトイピアノと蒸気の笛に、機械の拍を重ねる
// oven の A 節はフランス系カナダ民謡「アルエット」、ほかは自作
const fm = (lead, inst, mech) => ({ lead, bass: [['pizz', 0, 0.75]], grid: [...inst, ...mech] });
const PISTON = ['piston', 'x...,...', 0.5], TICK = ['ratchet', '..,...,.', 0.5], PUFF = ['puff', '......x.', 0.5];

export default {
  score: {
    main: `
key: F
meter: 24
bpm: 104

[A.lead]
C5/6 F5/6 A5/6 F5/6 | G5/6 E5/6 C5/12 | D5/6 F5/6 A#5/6 D6/6 | C6/12 A5/12 |
A#5/6 G5/6 E5/6 G5/6 | A5/6 F5/6 C5/12 | D5/6 E5/6 G5/6 A#5/6 | A5/6 F5/6 F5/12 |
[A.bass]
F2/12 C3/12 | C2/12 G2/12 | A#2/12 F2/12 | F2/12 C3/12 | C2/12 G2/12 | F2/12 C3/12 | A#2/12 C3/12 | F2/12 F2/12 |
[A.chords]
F/24 | C7/24 | Bb/24 | F/24 | C7/24 | F/24 | Bb/12 C7/12 | F/24 |

[B.lead]
A5/9 A#5/3 A5/6 F5/6 | D5/12 F5/12 | G5/9 A5/3 G5/6 E5/6 | C5/12 E5/12 |
F5/6 A5/6 D6/6 C6/6 | A#5/6 A5/6 G5/6 F5/6 | E5/6 G5/6 C6/6 A#5/6 | A5/12 r/12 |
[B.bass]
D2/12 A2/12 | A#2/12 F2/12 | C2/12 G2/12 | C2/12 G2/12 | D2/12 A2/12 | G2/12 D3/12 | C3/12 C2/12 | F2/12 C3/12 |
[B.chords]
Dm/24 | Bb/24 | C/24 | C7/24 | Dm/24 | Gm/24 | C7/24 | F/24 |
`,
    sugar: `
key: G
meter: 24
bpm: 96

[A.lead]
D5/3 r/3 G5/3 r/3 B5/3 r/3 D6/3 r/3 | C6/6 B5/3 A5/3 B5/6 G5/6 | A5/3 r/3 F#5/3 r/3 D5/3 r/3 A5/3 r/3 | B5/6 G5/6 D5/12 |
E5/3 r/3 G5/3 r/3 C6/3 r/3 E6/3 r/3 | D6/6 C6/3 B5/3 C6/6 A5/6 | G5/3 A5/3 B5/3 C6/3 D6/6 F#5/6 | G5/6 r/6 G5/6 r/6 |
[A.bass]
G2/12 D3/12 | G2/12 D3/12 | D2/12 A2/12 | G2/12 D3/12 | C3/12 G2/12 | A2/12 D3/12 | G2/12 D3/12 | G2/12 G2/12 |
[A.chords]
G/24 | G/24 | D7/24 | G/24 | C/24 | Am/12 D7/12 | G/12 D7/12 | G/24 |

[B.lead]
B5/12 A5/6 G5/6 | F#5/3 G5/3 A5/6 B5/12 | C6/12 B5/6 A5/6 | G5/3 A5/3 B5/6 E5/12 |
A5/6 E5/6 C6/6 B5/6 | A5/6 F#5/6 D5/12 | G5/3 r/3 B5/3 r/3 A5/3 r/3 F#5/3 r/3 | G5/12 D6/12 |
[B.bass]
E2/12 B2/12 | B2/12 F#2/12 | C3/12 G2/12 | E2/12 B2/12 | A2/12 E2/12 | D2/12 A2/12 | G2/12 D3/12 | G2/12 D3/12 |
[B.chords]
Em/24 | Bm/24 | C/24 | Em/24 | Am/24 | D7/24 | G/12 D7/12 | G/24 |
`,
    choco: `
key: D
meter: 36
bpm: 156

[A.lead]
F#5/24 A5/12 | D6/24 C#6/12 | B5/12 A5/12 G5/12 | A5/36 |
G5/24 B5/12 | E6/24 D6/12 | C#6/12 B5/12 G5/12 | F#5/36 |
[A.bass]
D3/36 | D3/36 | G2/36 | D3/36 | E3/36 | A2/36 | A2/36 | D3/36 |
[A.counter]
A4/36 | F#4/36 | D4/36 | F#4/36 | B4/36 | G4/36 | E4/36 | A4/36 |
[A.chords]
D/36 | D/36 | G/36 | D/36 | Em7/36 | A7/36 | A7/36 | D/36 |

[B.lead]
B5/12 C#6/12 D6/12 | F#6/24 D6/12 | E6/12 D6/12 B5/12 | C#6/36 |
D6/12 B5/12 G5/12 | A5/24 F#5/12 | G5/12 B5/12 C#6/12 | D6/36 |
[B.bass]
B2/36 | B2/36 | E3/36 | F#2/36 | G2/36 | D3/36 | A2/36 | D3/36 |
[B.counter]
F#4/36 | F#4/36 | G4/36 | A#4/36 | B4/36 | A4/36 | G4/36 | F#4/36 |
[B.chords]
Bm/36 | Bm/36 | Em/36 | F#7/36 | G/36 | D/36 | A7/36 | D/36 |
`,
    cool: `
key: Am
meter: 48
bpm: 92

[A.lead]
E6/6 C6/6 A5/6 C6/6 E6/12 r/12 | F6/6 D6/6 A5/6 D6/6 F6/12 r/12 | G6/6 E6/6 B5/6 E6/6 G6/6 F6/6 E6/6 D6/6 | C6/24 B5/12 r/12 |
A5/6 C6/6 E6/6 A6/6 G6/12 E6/12 | F6/6 D6/6 B5/6 D6/6 F6/24 | E6/12 C6/6 A5/6 B5/12 G#5/12 | A5/36 r/12 |
[A.bass]
A2/24 E3/24 | D3/24 A2/24 | E2/24 B2/24 | A2/24 E2/24 | A2/24 C3/24 | D3/24 G2/24 | C3/24 E2/24 | A2/24 A2/24 |
[A.chords]
Am/48 | Dm/48 | Em/48 | Am/24 E7/24 | Am/48 | Dm/24 G7/24 | C/24 E7/24 | Am/48 |

[B.lead]
C6/24 E6/12 G6/12 | F6/18 E6/6 D6/24 | B5/24 D6/12 F6/12 | E6/18 D6/6 C6/24 |
A5/12 C6/12 F6/12 E6/12 | D6/12 B5/12 G5/24 | C6/12 A5/12 B5/12 D6/12 | E6/24 r/24 |
[B.bass]
C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 | C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 | A2/24 B2/24 | E2/24 E3/24 |
[B.chords]
C/48 | F/48 | G7/48 | C/48 | F/48 | G/48 | Am/24 Bm7/24 | E7/48 |
`,
    oven: `
key: D
meter: 24
bpm: 140

[A.lead]
D5/9 E5/3 F#5/6 F#5/6 | E5/6 D5/6 E5/6 F#5/6 | D5/12 A4/12 | D5/9 E5/3 F#5/6 F#5/6 | E5/6 D5/6 E5/6 F#5/6 | D5/12 F#5/6 G5/6 | A5/9 B5/3 A5/6 G5/6 | F#5/6 G5/6 A5/12 |
[A.bass]
D2/12 A2/12 | A2/12 E2/12 | D2/12 A2/12 | D2/12 A2/12 | A2/12 E2/12 | D2/12 A2/12 | D2/12 A2/12 | D2/12 A2/12 |
[A.chords]
D/24 | A7/24 | D/12 A7/12 | D/24 | A7/24 | D/24 | D/24 | D/12 A7/12 |

[B.lead]
F#5/6 F#5/6 A5/6 A5/6 | D6/12 A5/12 | G5/6 G5/6 B5/6 B5/6 | E6/12 B5/12 |
C#6/6 B5/6 A5/6 G5/6 | F#5/6 A5/6 D6/6 F#6/6 | E6/6 D6/6 C#6/6 E6/6 | D6/12 r/12 |
[B.bass]
D2/12 A2/12 | F#2/12 A2/12 | G2/12 D3/12 | E2/12 B2/12 | A2/12 E2/12 | D2/12 A2/12 | A2/12 A2/12 | D2/12 D3/12 |
[B.chords]
D/24 | D/24 | G/24 | Em/24 | A7/24 | D/24 | A7/24 | D/24 |
`,
    cream: `
key: A
meter: 36
bpm: 132

[A.lead]
E5/9 F#5/3 E5/12 C#5/12 | A5/24 E5/12 | D5/9 E5/3 F#5/12 B5/12 | G#5/24 r/12 |
E5/9 F#5/3 G#5/12 B5/12 | C#6/24 A5/12 | B5/12 G#5/12 E5/12 | A5/24 r/12 |
[A.bass]
A2/36 | C#3/36 | B2/36 | E2/36 | E2/36 | A2/36 | E2/36 | A2/36 |
[A.counter]
C#4/36 | E4/36 | D4/36 | D4/36 | B3/36 | E4/36 | D4/36 | C#4/36 |
[A.chords]
A/36 | A/36 | Bm/36 | E7/36 | E7/36 | A/36 | E7/36 | A/36 |

[B.lead]
C#6/9 B5/3 A5/12 F#5/12 | D6/24 A5/12 | B5/9 A5/3 G#5/12 E5/12 | C#6/24 A5/12 |
A5/9 B5/3 C#6/12 A5/12 | F#5/12 A5/12 D6/12 | C#6/12 B5/12 G#5/12 | A5/36 |
[B.bass]
F#2/36 | D3/36 | E3/36 | A2/36 | F#2/36 | D3/36 | E2/36 | A2/36 |
[B.counter]
A4/36 | F#4/36 | G#4/36 | A4/36 | F#4/36 | F#4/36 | E4/36 | E4/36 |
[B.chords]
F#m/36 | D/36 | E7/36 | A/36 | F#m/36 | D/36 | E7/36 | A/36 |
`,
    pack: `
key: C
meter: 24
bpm: 114

[A.lead]
G5/9 G5/3 C6/12 | E6/6 D6/6 C6/6 G5/6 | A5/9 A5/3 D6/12 | B5/6 A5/6 G5/12 |
C6/9 C6/3 E6/12 | F6/6 E6/6 D6/6 C6/6 | B5/6 D6/6 G5/6 B5/6 | C6/12 r/12 |
[A.bass]
C3/12 G2/12 | C3/12 G2/12 | D3/12 A2/12 | G2/12 D3/12 | C3/12 G2/12 | F2/12 C3/12 | G2/12 D3/12 | C3/12 G2/12 |
[A.chords]
C/24 | C/24 | Dm/24 | G7/24 | C/24 | F/12 Dm/12 | G7/24 | C/24 |

[B.lead]
E5/6 A5/6 C6/6 A5/6 | B5/12 E5/12 | F5/6 A5/6 D6/6 A5/6 | G5/24 |
A5/6 C6/6 F6/6 C6/6 | E6/12 C6/12 | D6/6 C6/6 B5/6 A5/6 | G5/6 A5/6 B5/6 D6/6 |
[B.bass]
A2/12 E3/12 | E2/12 B2/12 | D2/12 A2/12 | G2/12 D3/12 | F2/12 C3/12 | C3/12 G2/12 | D3/12 A2/12 | G2/12 G2/12 |
[B.chords]
Am/24 | Em/24 | Dm/24 | G/24 | F/24 | C/24 | D7/24 | G7/24 |
`,
    win: `
key: C
meter: 48
bpm: 126

[A.lead]
G5/6 C6/6 E6/6 G6/6 E6/12 G6/12 | A6/12 F6/12 D6/12 B5/12 | C6/6 E6/6 G6/6 E6/6 C7/24 |
[A.bass]
C3/24 E3/24 | F3/24 G2/24 | C3/24 C2/24 |
[A.chords]
C/48 | F/24 G7/24 | C/48 |
`,
    over: `
key: Am
meter: 48
bpm: 76

[A.lead]
E6/12 D#6/12 D6/12 C6/12 | B5/18 G#5/6 B5/24 | A5/48 |
[A.bass]
A2/24 F2/24 | E2/48 | A2/48 |
[A.chords]
Am/24 F/24 | E7/48 | Am/48 |
`,
  },
  plan: {
    main: { vol: 1.3,
      form: [
        { s: 'A', ...fm([['toy', 0, 0.8]], [['pizz', '.x.x', 0.4]], [PISTON]) },
        { s: 'A', ...fm([['pizz', 0, 0.85], ['glock', 12, 0.25]], [['harp', '1.3.5.3.', 0.45]], [PISTON, TICK]) },
        { s: 'B', ...fm([['clarinet', 0, 0.7], ['toy', 12, 0.3]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['flute', 0, 0.7], ['pizz', 0, 0.6]], [['horn', ',---,---', 0.25]], [PISTON, TICK, PUFF]) },
        { s: 'B', ...fm([['violins', 0, 0.65], ['box', 12, 0.25]], [['harp', '13531353', 0.4]], [PISTON, TICK]) },
        { s: 'A', ...fm([['toy', 0, 0.75], ['whistle', 0, 0.18]], [['pizz', '.x.x', 0.45]], [PISTON, TICK, PUFF]) },
      ],
    },
    sugar: { vol: 1.4,
      form: [
        { s: 'A', ...fm([['pizz', 0, 0.95]], [['pizz', '.,.,', 0.45]], [TICK]) },
        { s: 'A', ...fm([['pizz', 0, 0.9], ['glock', 12, 0.3]], [['pizz', '.,.,', 0.45]], [PISTON, TICK]) },
        { s: 'B', ...fm([['oboe', -12, 0.65], ['toy', 0, 0.35]], [['harp', '1.3.5.3.', 0.45]], [TICK]) },
        { s: 'A', ...fm([['toy', 0, 0.8]], [['pizz', '.x.x', 0.4]], [PISTON, TICK, PUFF]) },
        { s: 'B', ...fm([['violins', 0, 0.6], ['box', 12, 0.3]], [['pizz', '.x.x', 0.4]], [PISTON, TICK]) },
        { s: 'A', ...fm([['pizz', 0, 0.9], ['flute', 0, 0.45]], [['triangle', '....x...', 0.5]], [PISTON, TICK]) },
      ],
    },
    choco: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '.xx', 0.4], ['harp', '123435', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['box', 0, 0.3]], bass: [['pizz', 0, 0.8]], counter: [['clarinet', 0, 0.35]], grid: [['pizz', '.xx', 0.4], ['piston', 'x..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['glock', 0, 0.2]], bass: [['cellos', 0, 0.65]], counter: [['horn', -12, 0.35]], grid: [['pizz', '.xx', 0.4], ['harp', '123435', 0.4], ['timpani', 'o..', 0.3]] },
        { s: 'A', lead: [['cellos', -24, 0.75], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['box', '135', 0.3], ['pizz', '.xx', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.65], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.65]], counter: [['horn', -12, 0.35]], grid: [['harp', '123454', 0.45], ['triangle', 'x..', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['toy', 12, 0.25]], bass: [['cellos', 0, 0.6]], counter: [['oboe', 0, 0.3]], grid: [['pizz', '.xx', 0.4], ['piston', 'x..', 0.3]] },
      ],
    },
    cool: { vol: 1.6,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['box', '1.3.5.3.', 0.25]] },
        { s: 'B', lead: [['glock', 0, 0.5], ['toy', -12, 0.45]], bass: [['pizz', 0, 0.65]], grid: [['harp', '13531353', 0.35], ['ratchet', '......,.', 0.4]] },
        { s: 'A', lead: [['box', 0, 0.65], ['flute', -12, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '.,.,', 0.35], ['triangle', '....x...', 0.4], ['puff', '.......,', 0.4]] },
        { s: 'B', lead: [['celesta', 0, 0.75], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.65]], grid: [['box', '12345432', 0.25], ['sleigh', ',.,.,.,.', 0.25]] },
      ],
    },
    oven: { vol: 1.15,
      form: [
        { s: 'A', ...fm([['pizz', 0, 0.9], ['toy', 0, 0.4]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['violins', 0, 0.75], ['flute', 0, 0.3]], [['horn', '.,.,', 0.3]], [PISTON, TICK, ['snare', '.,.x', 0.3]]) },
        { s: 'B', ...fm([['clarinet', -12, 0.7], ['glock', 0, 0.25]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['trumpet', -12, 0.6], ['violins', 0, 0.6]], [['trombone', 'o.f.', 0.3]], [PISTON, ['snare', 'x,x,', 0.3], PUFF]) },
        { s: 'B', ...fm([['violins', 0, 0.7], ['toy', 0, 0.3]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['pizz', 0, 0.9], ['box', 12, 0.3]], [['horn', '.,.,', 0.3]], [PISTON, TICK]) },
        { s: 'A', lead: [['violins', 0, 0.75], ['whistle', 0, 0.2], ['flute', 0, 0.3]], bass: [['trombone', 0, 0.45]], grid: [['pizz', '.x.x', 0.45], ['snare', 'x,x,', 0.35], ['cymbal', 'x...', 0.2], PISTON] },
      ],
    },
    cream: { vol: 1.25,
      form: [
        { s: 'A', lead: [['toy', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.xx', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.7]], bass: [['cellos', 0, 0.55]], counter: [['clarinet', 0, 0.35]], grid: [['pizz', '.xx', 0.4], ['tambourine', '.x.', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.7], ['glock', 0, 0.2]], bass: [['pizz', 0, 0.8]], counter: [['horn', -12, 0.3]], grid: [['harp', '135', 0.45], ['piston', 'x..', 0.35]] },
        { s: 'A', lead: [['oboe', 0, 0.65], ['box', 12, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.xx', 0.4], ['ratchet', '..,', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['toy', 0, 0.35]], bass: [['cellos', 0, 0.6]], counter: [['clarinet', 0, 0.35]], grid: [['pizz', '.xx', 0.4], ['tambourine', '.x.', 0.3], ['piston', 'x..', 0.35]] },
        { s: 'A', lead: [['pizz', 0, 0.9], ['flute', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['harp', '135', 0.45], ['triangle', 'x..', 0.4]] },
      ],
    },
    pack: { vol: 1.3,
      form: [
        { s: 'A', ...fm([['toy', 0, 0.8]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['trumpet', -12, 0.6], ['glock', 0, 0.25]], [['horn', '.,.,', 0.3]], [PISTON, TICK, ['snare', 'x.,,', 0.3]]) },
        { s: 'B', ...fm([['violins', 0, 0.7]], [['harp', '1.3.5.3.', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['flute', 0, 0.7], ['box', 0, 0.35]], [['pizz', '.x.x', 0.45]], [PISTON, PUFF]) },
        { s: 'B', ...fm([['clarinet', -12, 0.7], ['toy', 0, 0.35]], [['pizz', '.x.x', 0.45]], [PISTON, TICK]) },
        { s: 'A', ...fm([['violins', 0, 0.7], ['trumpet', -12, 0.45], ['whistle', -12, 0.18]], [['triangle', 'x...', 0.4]], [PISTON, TICK, ['snare', 'x.,,', 0.3]]) },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', -12, 0.7], ['whistle', -12, 0.35]], bass: [['trombone', 0, 0.5]], grid: [['harp', '12345678', 0.5], ['cymbal', 'x.......|........|x.......', 0.35]] }] },
    over: { vol: 1.2, fresh: true, last: true, form: [{ s: 'A', lead: [['toy', -12, 0.8], ['clarinet', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['puff', 'x.......|........|........', 0.6]] }] },
  },
  band: {
    toy: { short: { lo: 55, hi: 100, sec: 1.2, tap: 0.3, parts: [[1, 1, 0.8], [2.76, 0.45, 0.3], [5.4, 0.22, 0.12]] }, seat: [-0.2, 0.45, 0.3], centre: 76 },
    whistle: { long: { lo: 48, hi: 100, sec: 3, voices: 3, spread: 18, vib: 8, attack: 0.07, hiss: 0.2, amp: (k) => [0, 1, 0.12, 0.3, 0.04, 0.1][k] || 0 }, seat: [0.3, 0.3, 0.55], centre: 72 },
    piston: { drum: { sec: 0.22, noise: [0.2, 0.04, 0.05, 0.25], parts: [[0.2, 1, 0.14], [0.45, 0.25, 0.06]] }, seat: [-0.1, 0.32, 0.2] },
    ratchet: { drum: { sec: 0.09, noise: [0.4, 0.02, 0.6, 0.9], parts: [[2.3, 0.4, 0.04], [3.7, 0.2, 0.03]] }, seat: [0.35, 0.14, 0.2] },
    puff: { drum: { sec: 0.5, noise: [0.7, 0.22, 0.45, 0.8], parts: [] }, seat: [0.2, 0.16, 0.35] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play' && mode !== 'pause') return 'main';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 37) return 'pack';
    if (z > 27) return 'cream';
    if (x > 23) return 'oven';
    if (z > 16) return 'cool';
    if (z > 7) return 'choco';
    return 'sugar';
  },
  world: { air: [], space: 0.3 },
  bridge: { run: 'toy', hold: [['pizz', 0.3]], roll: 'ratchet', swell: 'puff' },
  sounds: {
    // 機械の床とお菓子の手ざわり
    bump: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(520, t, 0.16, 0.25 * g + 0.08, 'sine', 210); s.voice('box', 1047, t, 0.3, 0.3 + g * 0.4); },
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(190, t, 0.1, 0.35 * g, 'triangle', 90); s.burst(t, 0.06, 0.2 * g, 1600); },
    jelly: (s, t) => { s.tone(150, t, 0.22, 0.3, 'sine', 420); s.tone(300, t + 0.12, 0.3, 0.18, 'sine', 170); },
    hop: (s, t) => { s.burst(t, 0.3, 0.25, 3000); s.tone(300, t, 0.25, 0.12, 'sine', 700); },
    splash: (s, t) => { s.tone(260, t, 0.5, 0.3, 'sine', 70); s.burst(t, 0.3, 0.3, 500); },
    sink: (s, t) => { s.tone(200, t, 0.8, 0.3, 'sine', 55); [0.15, 0.4, 0.6].forEach((d, i) => s.tone(180 + i * 60, t + d, 0.09, 0.15, 'sine', 420 + i * 80)); },
    fall: (s, t) => { s.tone(980, t, 0.8, 0.18, 'sine', 160); },
    check: (s, t) => { [880, 1175].forEach((f, i) => { s.tone(f, t + i * 0.16, 0.22, 0.14, 'square', f * 1.01); s.burst(t + i * 0.16, 0.18, 0.12, 4000); }); s.voice('glass', 1760, t + 0.32, 1, 0.6); },
    tick: (s, t) => { s.tone(1600, t, 0.03, 0.14, 'square', 900); s.burst(t, 0.02, 0.15, 5000); },
    goal: (s, t) => { [659, 784, 1047, 1319].forEach((f, i) => s.voice('box', f, t + i * 0.1, 1.2, 0.8)); s.burst(t + 0.4, 0.7, 0.3, 3500); },
    timeup: (s, t) => { s.tone(392, t, 0.9, 0.2, 'sawtooth', 150); s.burst(t + 0.1, 0.8, 0.2, 1800); },
  },
};
