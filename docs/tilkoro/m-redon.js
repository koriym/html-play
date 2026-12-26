// 夜は「愛のロマンス」、まぶたはヘンデル「オンブラ・マイ・フ」、色の世界はフランス民謡「澄んだ泉で」
export default {
  score: {
    night: `
key: Em
meter: 36
bpm: 88

[I.bass]
E2/36 | E2/36 |
[I.chords]
Em/36 | Em/36 |

[A.lead]
B4/12 B4/12 B4/12 | B4/12 A4/12 G4/12 | G4/12 F#4/12 E4/12 | E4/12 G4/12 B4/12 | E5/12 E5/12 E5/12 | E5/12 D5/12 C5/12 | C5/12 B4/12 A4/12 | A4/12 B4/12 C5/12 |
[A.bass]
E2/36 | E2/36 | E2/36 | E2/36 | E2/36 | E2/36 | A2/36 | A2/36 |
[A.chords]
Em/36 | Em/36 | Em/36 | Em/36 | Em/36 | Em/36 | Am/36 | Am/36 |

[B.lead]
B4/12 C5/12 B4/12 | D#5/12 C5/12 B4/12 | B4/12 A4/12 G4/12 | G4/12 F#4/12 E4/12 | F#4/12 F#4/12 F#4/12 | F#4/12 G4/12 F#4/12 | E4/12 E4/12 E4/12 | E4/36 |
[B.bass]
B1/36 | B1/36 | E2/36 | E2/36 | B1/36 | B1/36 | E2/36 | E2/36 |
[B.chords]
B7/36 | B7/36 | Em/36 | Em/36 | B7/36 | B7/36 | Em/36 | Em/36 |
`,
    lid: `
key: F
meter: 36
bpm: 66

[A.lead]
C5/36 | _/24 C5/12 | F5/18 E5/6 D5/12 | C5/24 A4/12 |
A#4/12 C5/12 D5/12 | C5/24 F4/12 | A4/18 G4/6 G4/12 | F4/36 |
[A.bass]
F2/36 | F2/36 | A#2/36 | F2/36 | G2/36 | A2/36 | C3/36 | F2/36 |
[A.chords]
F/36 | F/36 | A#/36 | F/36 | Gm/36 | F/36 | C7/36 | F/36 |

[B.lead]
C5/24 D5/12 | E5/24 F5/12 | G5/18 F5/6 E5/12 | D5/36 |
F5/18 E5/6 D5/12 | C5/24 A#4/12 | A4/18 G4/6 G4/12 | F4/36 |
[B.bass]
A2/36 | C3/36 | C3/36 | G2/36 | A#2/36 | C3/36 | C3/36 | F2/36 |
[B.chords]
F/36 | C7/36 | C/36 | G7/36 | A#/36 | F/C/36 | C7/36 | F/36 |
`,
    morn: `
key: E
meter: 36
bpm8: 168

[A.lead]
E5/12 E5/6 G#5/12 G#5/6 | F#5/12 G#5/6 F#5/18 | E5/12 E5/6 G#5/12 G#5/6 | F#5/18 G#5/18 |
[A.bass]
E2/18 B2/18 | B1/18 F#2/18 | E2/18 B2/18 | B1/18 E2/18 |
[A.chords]
E/36 | B7/36 | E/36 | B7/18 E/18 |

[B.lead]
G#5/12 G#5/6 F#5/12 E5/6 | G#5/12 B5/6 G#5/18 | B5/12 B5/6 G#5/12 E5/6 | G#5/18 F#5/18 |
[B.bass]
E2/18 B2/18 | E2/18 B2/18 | C#2/18 G#2/18 | A2/18 B2/18 |
[B.chords]
E/36 | E/36 | C#m/36 | A/18 B7/18 |

[C.lead]
[G#5 E5]/12 E5/6 [B5 G#5]/12 G#5/6 | F#5/12 E5/6 [B5 G#5]/18 | F#5/12 F#5/6 G#5/12 F#5/6 | [E5 G#5 E6]/36 |
[C.bass]
E2/18 B2/18 | A2/18 E2/18 | B1/18 B2/18 | E2/36 |
[C.chords]
E/36 | A/18 E/18 | B7/36 | E/36 |
`,
    win: `
key: F
meter: 48
bpm: 72

[A.lead]
C5/12 F5/12 A5/12 C6/12 | _/12 A#5/12 A5/24 | [A4 C5 F5]/48 |
[A.bass]
F2/48 | C3/48 | F2/48 |
[A.chords]
F/48 | C7/48 | F/48 |
`,
  },
  plan: {
    night: {
      vol: 1.35,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.45]], grid: [['harp', '.x-', 0.42]] },
        { s: 'A', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '.x-', 0.42]] },
        { s: 'B', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]], grid: [['harp', '.x-', 0.45], ['celesta', '..x', 0.2, 12]] },
        { s: 'A', lead: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.5]], grid: [['harp', '.x-', 0.4], ['violins', 'x--', 0.14]] },
      ],
      loop: 1,
    },
    lid: {
      score: 'lid',
      form: [
        { s: 'A', lead: [['celesta', 0, 0.75], ['violins', 0, 0.28]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123432', 0.42]] },
        { s: 'B', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123432', 0.45], ['horn', 'x--', 0.2]], grow: true },
      ],
    },
    bloom: {
      score: 'morn', fresh: true,
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135135', 0.45]] },
        { s: 'A', lead: [['oboe', 0, 0.75]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135135', 0.45], ['violins', 'x--x--', 0.2]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123432', 0.5], ['horn', 'x-----', 0.3]], grow: true },
        { s: 'A', lead: [['clarinet', -12, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['celesta', '.3.5.3', 0.4, 12]] },
        { s: 'B', lead: [['flute', 0, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.45]] },
      ],
    },
    sky: {
      score: 'morn', speed: 1.06, vol: 0.85,
      form: [
        { s: 'A', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['horn', 'x--x--', 0.45], ['timpani', 'o..,..', 0.5], ['harp', '123456', 0.45]] },
        { s: 'C', lead: [['violins', 0, 0.85], ['flute', 0, 0.45]], bass: [['cellos', 0, 0.75]], grid: [['horn', 'x--x--', 0.45], ['triangle', 'x.....', 0.5], ['harp', '123456', 0.45]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['celesta', 0, 0.7], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.45]], slow: 1.1 }] },
  },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'night';
    if (ball.vy < -6) return null;
    if (ball.x > 9) return 'night';
    if (ball.x > -7) return 'lid';
    return ball.x < -42 && (ball.z < -19 || ball.y > 8) ? 'sky' : 'bloom';
  },
  world: { air: ['wind'], space: 0.4 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
