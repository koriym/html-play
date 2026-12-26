// ウェーバー「魔弾の射手」から、序曲のホルンの歌と狩人の合唱(記憶から書いた形)
export default {
  score: {
    main: `
key: C
meter: 48
bpm: 96

[A.lead]
G4/12 C5/24 D5/12 | E5/24 E5/12 F5/12 | E5/12 D5/12 C5/12 B4/12 | C5/36 r/12 |
D5/12 D5/24 E5/12 | F5/24 G5/12 E5/12 | D5/12 C5/12 D5/12 B4/12 | C5/36 r/12 |
[A.counter]
E4/36 G4/12 | G4/24 C5/24 | C5/12 A4/12 G4/24 | E4/36 r/12 |
B4/24 G4/24 | A4/24 C5/24 | A4/24 G4/12 F4/12 | E4/36 r/12 |
[A.bass]
C3/24 G3/24 | C3/24 E3/24 | F3/24 G3/24 | C3/48 |
G2/24 G3/24 | F3/24 C3/24 | F3/24 G3/24 | C3/48 |
[A.chords]
C/48 | C/48 | F/24 G/24 | C/48 |
G/48 | F/24 C/24 | Dm/24 G7/24 | C/48 |

[B.lead]
G4/12 C5/9 C5/3 C5/12 E5/12 | G5/12 E5/12 C5/24 | D5/9 D5/3 D5/12 F5/12 D5/12 | E5/24 G4/24 |
G4/12 C5/9 C5/3 C5/12 E5/12 | G5/12 A5/12 G5/24 | F5/12 D5/12 E5/12 D5/12 | C5/36 r/12 |
E5/6 E5/6 G5/12 E5/12 C5/12 | D5/6 D5/6 F5/12 D5/12 B4/12 | C5/12 E5/12 G5/12 C6/12 | G5/48 |
[B.bass]
C3/12 G3/12 C3/12 G3/12 | C3/12 G3/12 E3/12 G3/12 | G2/12 D3/12 G2/12 D3/12 | C3/12 G3/12 C3/12 G3/12 |
C3/12 G3/12 C3/12 G3/12 | C3/12 F3/12 C3/12 G3/12 | F3/12 A3/12 G2/12 D3/12 | C3/24 G3/24 |
C3/12 G3/12 C3/12 G3/12 | G2/12 D3/12 G2/12 D3/12 | C3/12 E3/12 G3/12 E3/12 | G2/24 D3/24 |
[B.chords]
C/48 | C/48 | G7/48 | C/48 |
C/48 | C/24 G/24 | Dm/24 G7/24 | C/48 |
C/48 | G7/48 | C/48 | G/48 |

[R.lead]
C5/24 Eb5/24 | D5/12 C5/12 B4/24 | C5/24 F5/24 | Eb5/36 r/12 |
G5/24 Ab5/24 | G5/12 F5/12 Eb5/24 | D5/24 F5/12 D5/12 | G4/48 |
[R.bass]
C3/48 | G2/48 | F3/48 | C3/48 |
Eb3/48 | C3/48 | G2/48 | G2/48 |
[R.chords]
Cm/48 | G/48 | Fm/48 | Cm/48 |
Eb/48 | Cm/48 | G7/48 | G/48 |
`,
    win: `
key: C
meter: 48
bpm: 112

[A.lead]
C5/6 E5/6 G5/6 C6/6 E6/24 | D6/12 B5/12 C6/12 D6/12 | [E5 G5 C6]/48 |
[A.bass]
C3/24 G3/24 | G2/24 G3/24 | C3/48 |
[A.chords]
C/48 | G7/48 | C/48 |
`,
  },
  plan: {
    main: { form: [
      { s: 'A', lead: [['horn', 0, 0.8]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.7]], grid: [['harp', '13531353', 0.3], ['triangle', '....x...', 0.4]] },
      { s: 'B', lead: [['flute', 12, 0.6], ['oboe', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['box', '..3...5.', 0.3]] },
    ] },
    rain: { score: 'main', form: [
      { s: 'R', lead: [['clarinet', 0, 0.8]], bass: [['cellos', 0, 0.7]], grid: [['violins', '12321232', 0.25], ['timpani', 'o.......', 0.35]] },
      { s: 'R', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.75]], grid: [['pizz', '5.3.5.3.', 0.35], ['cymbal', '........', 0.2]] },
    ] },
    eve: { score: 'main', form: [
      { s: 'A', lead: [['horn', 0, 0.9]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.6]], grid: [['violins', '5.......', 0.3], ['harp', '1.3.5.3.', 0.3]] },
      { s: 'B', lead: [['trumpet', 0, 0.55], ['horn', -12, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['snare', '..x...x.', 0.25], ['timpani', 'o...o...', 0.3]] },
    ] },
    night: { score: 'main', form: [
      { s: 'A', lead: [['celesta', 12, 0.55]], counter: [['flute', 0, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['glock', '....5...', 0.2], ['harp', '13531353', 0.25]] },
    ] },
    win: { fresh: true, last: true, form: [
      { s: 'A', lead: [['trumpet', 0, 0.7], ['violins', 0, 0.7]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o...o.o.', 0.4], ['glock', '1.3.5.3.', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play' || !ball) return 'main';
    return ball.y > 16.8 ? 'night' : ball.y > 12.6 ? 'eve' : ball.y > 9.3 ? 'rain' : 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
};
