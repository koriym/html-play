// 朝焼けと花の町はアメリカ民謡「ダウン・イン・ザ・ヴァレー」、町はフォスター、坑道と砂嵐は「新世界より」終楽章。旋律は記憶で書いた（未照合）
export default {
  score: {
    main: `
key: C
meter: 36
bpm: 84

[I.chords]
C/36 | Ab/12 C/24 |

[A.lead]
G4/12 C5/12 D5/12 | E5/24 C5/12 | E5/12 D5/12 C5/12 | D5/36 | G4/12 B4/12 D5/12 | F5/24 D5/12 | F5/12 E5/12 D5/12 | C5/36 |
[A.counter]
E4/36 | G4/36 | G4/24 E4/12 | B3/36 | D4/36 | B3/24 D4/12 | G4/24 F4/12 | E4/36 |
[A.bass]
C3/24 G2/12 | C3/24 G2/12 | C3/24 E3/12 | G2/24 D3/12 | G2/24 D3/12 | G2/24 B2/12 | D3/24 G2/12 | C3/36 |
[A.chords]
C/36 | C/36 | C/36 | G/36 | G7/36 | G7/36 | G7/36 | C/36 |

[B.lead]
E5/12 G5/12 G5/12 | G5/24 E5/12 | G5/12 F5/12 E5/12 | G5/36 | D5/12 G5/12 G5/12 | B5/24 G5/12 | A5/12 G5/12 F5/12 | E5/36 |
[B.bass]
C3/12 E3/12 G3/12 | C3/12 E3/12 G3/12 | A2/24 C3/12 | G2/12 B2/12 D3/12 | G2/12 B2/12 D3/12 | G2/12 D3/12 F3/12 | F3/12 D3/12 G2/12 | C3/36 |
[B.chords]
C/36 | C/36 | Am/36 | G/36 | G/36 | G7/36 | G7/36 | C/36 |
`,
    town: `
key: C
meter: 24
bpm: 104

[A.lead]
E5/6 G5/6 G5/9 A5/3 | G5/6 E5/6 C5/9 D5/3 | E5/6 E5/6 D5/6 C5/6 | D5/18 C5/3 D5/3 | E5/6 G5/6 G5/9 A5/3 | G5/6 E5/6 C5/9 D5/3 | E5/6 E5/6 D5/6 D5/6 | C5/18 r/6 |
[A.bass]
C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 | G2/12 D3/12 | C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 |
[A.chords]
C/24 | C/24 | C/24 | G7/24 | C/24 | C/24 | C/12 G7/12 | C/24 |

[B.lead]
F5/12 F5/12 | A5/6 A5/12 A5/6 | G5/6 G5/6 E5/6 C5/6 | D5/18 C5/3 D5/3 | E5/6 G5/6 G5/9 A5/3 | G5/6 E5/6 C5/9 D5/3 | E5/6 E5/6 D5/6 D5/6 | C5/18 r/6 |
[B.bass]
F2/12 C3/12 | F2/12 C3/12 | C3/12 G2/12 | G2/12 D3/12 | C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 | C3/12 G2/12 |
[B.chords]
F/24 | F/24 | C/24 | G7/24 | C/24 | C/24 | C/12 G7/12 | C/24 |
`,
    mine: `
key: Em
meter: 48
bpm: 138

[I.lead]
B3/24 C4/24 | B3/24 C4/24 | B3/12 C4/12 B3/12 C4/12 | B3/6 C4/6 B3/6 C4/6 B3/6 C4/6 B3/6 C4/6 |
[I.bass]
B2/24 C3/24 | B2/24 C3/24 | B2/12 C3/12 B2/12 C3/12 | B2/12 C3/12 B2/12 C3/12 |
[I.chords]
Em/48 | Em/48 | Em/24 C/24 | B7/48 |

[A.lead]
E4/24 F#4/18 G4/6 | G4/24 F#4/18 E4/6 | E4/24 D4/18 E4/6 | B3/48 | E4/24 F#4/18 G4/6 | B4/24 A4/18 G4/6 | F#4/24 G4/18 F#4/6 | E4/48 |
[A.bass]
E2/24 B2/24 | C3/24 B2/24 | A2/24 B2/24 | E2/24 B2/24 | E2/24 B2/24 | G2/24 D3/24 | B2/24 F#2/24 | E2/48 |
[A.chords]
Em/48 | C/24 Em/24 | Am/24 B7/24 | Em/48 | Em/48 | G/48 | B7/48 | Em/48 |
`,
    win: `
key: C
meter: 36
bpm: 80

[A.lead]
G4/12 B4/12 D5/12 | F5/12 E5/12 D5/12 | [E4 G4 C5 E5]/36 | [E4 G4 C5 E5]/36 |
[A.bass]
G2/24 D3/12 | D3/24 G2/12 | C2/36 | C2/36 |
[A.chords]
G7/36 | G7/36 | C/36 | C/36 |
`,
  },
  plan: {
    main: {
      vol: 1.45,
      loop: 1,
      form: [
        { s: 'I', grid: [['horn', 'x---x---', 0.35], ['cellos', 'o-------', 0.4]] },
        { s: 'A', lead: [['oboe', -5, 0.85]], bass: [['cellos', 0, 0.45]], grid: [['violins', 'x-------', 0.24]] },
        { s: 'B', lead: [['clarinet', -5, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['violins', -5, 0.55], ['flute', 7, 0.25]], bass: [['cellos', 0, 0.55]], counter: [['horn', 0, 0.35]], grid: [['harp', '1...3...', 0.3]] },
      ],
    },
    town: {
      vol: 1.2,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '..x...x.', 0.3], ['wood', 'x...,...', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.75]], bass: [['pizz', 0, 0.85]], grid: [['pizz', '..x...x.', 0.35], ['tambourine', '..,...,.', 0.35]] },
        { s: 'A', lead: [['box', 12, 0.55], ['flute', 12, 0.35]], bass: [['bassoon', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35], ['triangle', 'x.......', 0.4]] },
        { s: 'B', lead: [['trumpet', 0, 0.55], ['clarinet', -12, 0.5]], bass: [['cellos', 0, 0.6, 's']], grid: [['pizz', '..x...x.', 0.35], ['snare', '..,...,.', 0.3]] },
      ],
    },
    mine: {
      score: 'mine', loop: 1,
      form: [
        { s: 'I', lead: [['cellos', 0, 0.8, 's']], bass: [['cellos', -12, 0.6, 's']], grow: true, grid: [['timpani', 'o...o...', 0.4]] },
        { s: 'A', lead: [['horn', 0, 0.8], ['trumpet', 12, 0.55]], bass: [['cellos', 0, 0.75, 's']], grid: [['violins', 'xxxxxxxx', 0.22], ['timpani', 'o.......', 0.55]] },
        { s: 'A', lead: [['violins', 12, 0.8], ['horn', 0, 0.5]], bass: [['trombone', 0, 0.5], ['cellos', 0, 0.6, 's']], grid: [['pizz', '1.3.5.3.', 0.4], ['timpani', 'o...f...', 0.5]] },
      ],
    },
    storm: {
      score: 'mine', speed: 0.8, vol: 1.2,
      form: [
        { s: 'A', lead: [['bassoon', -12, 0.7], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['cellos', 'r-------', 0.25], ['timpani', 'r.......', 0.25]] },
        { s: 'I', lead: [['violins', 12, 0.45, 't']], bass: [['cellos', 0, 0.6]], grid: [['swell', 'x.......', 0.3], ['glock', '.......x', 0.2]] },
      ],
    },
    flowers: {
      score: 'main', speed: 1.08,
      form: [
        { s: 'A', lead: [['violins', 0, 0.75], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], counter: [['clarinet', 0, 0.35]], grid: [['harp', '123.543.', 0.4], ['glock', '....x...', 0.2]] },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.45], ['horn', 'x-------', 0.25]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['horn', -12, 0.5], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456..', 0.45], ['timpani', 'o.......', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 46) return ball.z > 59 ? 'flowers' : ball.z > 37.5 ? 'storm' : 'mine';
    if (ball.x > 33.5 && ball.z < 34 && ball.y < 13) return 'mine';
    return ball.x > 10.5 || ball.z > 8 ? 'town' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
};
