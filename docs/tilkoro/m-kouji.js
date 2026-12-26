// てっぺんまであと少し: ヴェルディ「鍛冶屋の合唱」(歌劇『イル・トロヴァトーレ』)の旋律をもとにした編曲。記憶から書いた(未照合)
const anvilSong = `
key: C
meter: 48
bpm: 120

[I.bass]
C3/12 G2/12 C3/12 G2/12 | G2/12 D3/12 G2/12 G2/12 |
[I.chords]
C/48 | G7/48 |

[A.lead]
E5/18 D5/6 E5/12 G5/12 | F5/12 D5/12 G4/24 | D5/18 C5/6 D5/12 F5/12 | E5/24 C5/12 G4/12 |
E5/18 D5/6 E5/12 G5/12 | A5/18 G5/6 F5/12 E5/12 | D5/9 E5/3 F5/12 B4/12 D5/12 | C5/36 r/12 |
[A.counter]
G4/48 | B4/24 D4/24 | B4/48 | G4/48 | C5/48 | C5/48 | A4/24 G4/24 | E4/48 |
[A.bass]
C3/12 G2/12 C3/12 G2/12 | G2/12 D3/12 G2/12 D3/12 | G2/12 D3/12 G2/12 B2/12 | C3/12 G2/12 E3/12 G2/12 |
C3/12 G2/12 C3/12 E3/12 | F3/12 C3/12 F3/12 A2/12 | G2/12 D3/12 G2/12 D3/12 | C3/12 G2/12 C3/24 |
[A.chords]
C/48 | G7/48 | G7/48 | C/48 | C/48 | F/48 | G7/48 | C/48 |

[B.lead]
E5/24 B4/12 E5/12 | G5/18 F#5/6 E5/24 | D5/12 D5/9 D5/3 E5/12 F#5/12 | G5/36 D5/12 |
G5/12 G5/9 G5/3 A5/12 B5/12 | C6/18 B5/6 A5/24 | G5/12 F#5/12 E5/12 D5/12 | G5/36 r/12 |
[B.counter]
G4/48 | B4/48 | A4/48 | B4/48 | D5/48 | E5/48 | B4/24 A4/24 | B4/48 |
[B.bass]
E3/12 B2/12 E3/12 B2/12 | E3/12 B2/12 E3/12 G2/12 | D3/12 A2/12 D3/12 F#3/12 | G2/12 D3/12 G2/12 B2/12 |
G2/12 D3/12 G2/12 D3/12 | A2/12 E3/12 A2/12 C3/12 | D3/12 A2/12 D3/12 D3/12 | G2/12 D3/12 G2/24 |
[B.chords]
Em/48 | Em/48 | D/48 | G/48 | G/48 | Am/48 | D7/48 | G7/48 |
`;

const win = `
key: C
meter: 48
bpm: 120

[A.lead]
E5/18 D5/6 E5/12 G5/12 | A5/12 F5/12 D5/12 B4/12 | C5/12 E5/12 G5/12 E5/12 | C6/48 |
[A.bass]
C3/24 G2/24 | F3/24 G2/24 | C3/24 G2/24 | C3/48 |
[A.chords]
C/48 | F/24 G7/24 | C/48 | C/48 |
`;

const anvil = (p, v = 0.5) => ['anvil', p, v];

export default {
  band: {
    anvil: { drum: { sec: 0.7, noise: [0.35, 0.015, 0.6, 1], parts: [[2.63, 0.8, 0.5], [4.19, 0.6, 0.35], [6.71, 0.45, 0.22], [9.4, 0.25, 0.12]] }, seat: [0.3, 0.34, 0.35] },
  },
  score: { main: anvilSong, win },
  plan: {
    main: {
      vol: 1.3, loop: 1,
      form: [
        { s: 'I', bass: [['pizz', 0, 0.8]], grid: [anvil('..x...xx', 0.5)] },
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.75]], grid: [anvil('..x...x.', 0.4), ['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['trumpet', 0, 0.55], ['horn', -12, 0.4]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.65, 's']], grid: [anvil('x...x.x.', 0.5), ['timpani', 'x...x...', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.65, 's']], grid: [anvil('...x...x', 0.35), ['snare', ',,x,,,x,', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['flute', 12, 0.3]], counter: [['trombone', -12, 0.35]], bass: [['bassoon', 0, 0.5, 's'], ['cellos', 0, 0.6, 's']], grid: [anvil('x.,.x.x.', 0.55), ['triangle', 'x.......', 0.3], ['cymbal', 'x.......|........', 0.2]] },
        { s: 'B', lead: [['oboe', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.8]], grid: [anvil('..x.....', 0.35), ['celesta', '135531', 0.3]] },
        { s: 'A', lead: [['horn', -12, 0.8], ['glock', 12, 0.2]], counter: [['violins', 12, 0.25, 't']], bass: [['cellos', 0, 0.7, 's']], grid: [anvil('x..x..x.', 0.45), ['timpani', 'x.......', 0.35]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', 0, 0.7], ['violins', 0, 0.6]], bass: [['cellos', 0, 0.7]], grid: [anvil('x...x...', 0.5), ['cymbal', 'x.......|........', 0.3]] }] },
  },
  scene(mode) { return mode === 'clear' || mode === 'won' ? 'win' : 'main'; },
  world: { air: ['wind', 'birds'], space: 0.3 },
};
