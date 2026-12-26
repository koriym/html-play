// 港と中庭はラモー「タンブラン」、地下と迷宮はグルック「精霊の踊り」の短調の中間部、夜明けは同じ曲の主部。
// 旋律は記憶から書いたもので、楽譜との照合はしていない。
export default {
  score: {
    main: `
key: Em
meter: 24
bpm: 112

[A.lead]
E5/6 F#5/6 G5/6 E5/6 | B5/12 B5/12 | B5/6 C6/6 B5/6 A5/6 | G5/12 F#5/12 | G5/6 A5/6 G5/6 F#5/6 | E5/12 B4/12 | C5/6 B4/6 A4/6 D#5/6 | E5/18 r/6 |
[A.bass]
E3/12 B3/12 | E3/12 B3/12 | E3/12 B3/12 | E3/12 B3/12 | E3/12 B3/12 | E3/12 B3/12 | A2/12 B2/12 | E3/12 E2/12 |
[A.chords]
Em/24 | Em/24 | Em/24 | B7/24 | Em/24 | Em/24 | Am/12 B7/12 | Em/24 |

[B.lead]
G5/6 A5/6 B5/12 | A5/6 G5/6 F#5/12 | G5/6 F#5/6 E5/6 D5/6 | G5/12 D5/12 | E5/6 F#5/6 G5/6 A5/6 | B5/12 E6/12 | D6/6 C6/6 B5/6 D#5/6 | E5/18 r/6 |
[B.bass]
G3/12 D3/12 | D3/12 A3/12 | E3/12 B2/12 | G2/12 D3/12 | C3/12 A2/12 | E3/12 C3/12 | B2/12 B2/12 | E3/12 E2/12 |
[B.chords]
G/24 | D/24 | Em/24 | G/24 | C/12 Am/12 | Em/12 C/12 | B7/24 | Em/24 |
`,
    maze: `
key: Dm
meter: 48
bpm: 66

[A.lead]
F5/18 E5/6 D5/12 A5/12 | A5/24 G5/6 F5/6 E5/6 D5/6 | C#5/18 D5/6 E5/12 A4/12 | D5/36 r/12 |
[A.bass]
D3/24 F3/24 | D3/24 G3/24 | A2/24 A2/24 | D3/24 D2/24 |
[A.chords]
Dm/48 | Dm/24 Gm/24 | A7/48 | Dm/48 |

[B.lead]
F5/12 A#5/18 A5/6 G5/12 | E5/12 A5/18 G5/6 F5/12 | D5/12 G5/12 F5/6 E5/6 D5/6 C#5/6 | D5/36 r/12 |
[B.bass]
A#2/24 G3/24 | A2/24 F3/24 | G2/24 A2/24 | D3/24 D2/24 |
[B.chords]
A#/24 Gm/24 | A7/24 Dm/24 | Gm/24 A7/24 | Dm/48 |
`,
    dawn: `
key: F
meter: 36
bpm: 68

[A.lead]
A5/24 G5/6 F5/6 | C5/24 F5/12 | A5/12 C6/12 A#5/6 A5/6 | G5/36 | A#5/24 A5/6 G5/6 | D5/24 G5/12 | F5/12 E5/12 F5/6 G5/6 | F5/36 |
[A.counter]
F4/36 | A4/36 | C5/24 C5/12 | E5/36 | D5/36 | A#4/36 | A4/12 G4/24 | A4/36 |
[A.bass]
F3/36 | F3/36 | F3/24 D3/12 | C3/36 | G3/36 | A#2/36 | C3/36 | F2/36 |
[A.chords]
F/36 | F/36 | F/24 Dm/12 | C/36 | Gm/36 | A#/36 | F/12 C7/24 | F/36 |
`,
    win: `
key: F
meter: 36
bpm: 80

[A.lead]
C5/6 F5/6 A5/6 C6/6 F6/12 | [F5 A5 C6]/36 |
[A.bass]
F2/36 | F2/36 |
[A.chords]
F/36 | F/36 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['oboe', 0, 0.75, 's']], bass: [['cellos', 0, 0.5]], grid: [['tambourine', 'x.,,x.,,', 0.4], ['pizz', '.x.x', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['tambourine', 'x,,,x,,,', 0.5], ['drum', 'x...', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.75, 's']], bass: [['bassoon', 0, 0.6, 's']], grid: [['harp', '1324', 0.45], ['triangle', '..x.', 0.4]] },
        { s: 'B', lead: [['clarinet', -12, 0.7], ['glock', 0, 0.25]], bass: [['pizz', 0, 0.7]], grid: [['tambourine', '..x...x.', 0.35]] },
      ],
    },
    maze: {
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], bass: [['pizz', 0, 0.45]], grid: [['harp', '13531353', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.9]], bass: [['cellos', 0, 0.4]], grid: [['violins', 'x---', 0.14]] },
        { s: 'A', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '..3...5.', 0.3], ['harp', '1.3.5.3.', 0.28]] },
        { s: 'B', lead: [['clarinet', -12, 0.7], ['box', 12, 0.2]], bass: [['pizz', 0, 0.5]], grid: [['harp', '13531353', 0.3]] },
      ],
    },
    dawn: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 0, 0.45]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135635', 0.4]], grow: true },
        { s: 'A', lead: [['violins', 0, 0.85], ['oboe', 0, 0.45]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135635', 0.45], ['triangle', 'x.....', 0.35]] },
        { s: 'A', from: 0, bars: 4, lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.5]], grid: [['celesta', '1.3.5.', 0.35]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.5], ['glock', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x--', 0.4], ['swell', 'x', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 23 && ball.z > 14 && ball.y > 6) return 'dawn';
    return ball.y < 7 ? 'maze' : 'main';
  },
  sounds: {
    ding: (s, t) => [[392, 1], [784, 0.5], [1175, 0.3]].forEach(([f, v]) => s.voice('glass', f, t, 2.2, v)),
    'spring:floor': (s, t) => { s.voice('glass', 392, t, 2, 0.9); s.tone(150, t, 0.3, 0.3, 'sine', 460); },
  },
  world: { air: ['sea', 'birds'], space: 0.35 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
};
