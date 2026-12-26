// ドリーブ『ラクメ』花の二重唱と、リムスキー＝コルサコフ『インドの歌』。どちらも旋律は記憶で、譜面と未照合。
let down = false;
export default {
  score: {
    duet: `
key: G
meter: 36
bpm8: 132

[A.lead]
D5/18 D5/6 E5/6 F#5/6 | G5/18 F#5/6 E5/6 D5/6 | E5/12 C5/6 D5/12 B4/6 | C5/6 B4/6 A4/6 B4/18 |
D5/18 D5/6 E5/6 F#5/6 | G5/12 A5/6 B5/12 G5/6 | A5/6 G5/6 F#5/6 E5/6 F#5/6 A4/6 | G4/24 r/12 |
[A.counter]
B4/18 B4/6 C5/6 D5/6 | E5/18 D5/6 C5/6 B4/6 | C5/12 A4/6 B4/12 G4/6 | A4/6 G4/6 F#4/6 G4/18 |
B4/18 B4/6 C5/6 D5/6 | E5/12 F#5/6 G5/12 E5/6 | F#5/6 E5/6 D5/6 C5/6 D5/6 F#4/6 | B4/24 r/12 |
[A.bass]
G2/18 D3/18 | C3/18 G3/18 | A2/18 G2/18 | D3/18 G2/18 |
G2/18 D3/18 | C3/18 E3/18 | D3/18 D2/18 | G2/36 |
[A.chords]
G/36 | C/36 | Am/18 G/18 | D7/18 G/18 |
G/36 | C/18 Em/18 | D/18 D7/18 | G/36 |

[B.lead]
B5/12 B5/6 A5/6 G5/6 F#5/6 | G5/18 E5/18 | A5/12 A5/6 G5/6 F#5/6 E5/6 | F#5/18 D5/18 |
G5/6 F#5/6 E5/6 F#5/6 E5/6 D5/6 | E5/6 D5/6 C5/6 D5/6 C5/6 B4/6 | C5/12 E5/6 D5/12 F#5/6 | G5/36 |
[B.counter]
G5/12 G5/6 F#5/6 E5/6 D5/6 | E5/18 C5/18 | F#5/12 F#5/6 E5/6 D5/6 C5/6 | D5/18 B4/18 |
E5/6 D5/6 C5/6 D5/6 C5/6 B4/6 | C5/6 B4/6 A4/6 B4/6 A4/6 G4/6 | A4/12 C5/6 B4/12 D5/6 | B4/36 |
[B.bass]
E3/18 B2/18 | C3/18 C3/18 | D3/18 A2/18 | B2/18 G2/18 |
C3/18 D3/18 | A2/18 G2/18 | A2/18 D3/18 | G2/36 |
[B.chords]
Em/36 | C/36 | D7/36 | Bm/18 G/18 |
C/18 D/18 | Am/18 G/18 | Am/18 D7/18 | G/36 |
`,
    india: `
key: G
meter: 48
bpm: 66

[A.lead]
D5/48 | D5/8 Eb5/4 D5/4 C#5/4 D5/4 Eb5/4 D5/4 C#5/4 D5/12 | B4/48 | B4/8 C5/4 B4/4 A#4/4 B4/4 C5/4 B4/4 A#4/4 B4/12 |
G5/36 F#5/12 | F5/8 E5/4 Eb5/8 D5/4 C#5/8 C5/4 B4/12 | A4/24 C5/12 E5/12 | D5/36 r/12 |
[A.bass]
G2/48 | G2/48 | G2/48 | G2/48 |
G2/24 D3/24 | C3/24 G2/24 | A2/24 D3/24 | G2/48 |
[A.chords]
G/48 | Gm/48 | G/48 | Em/48 |
G/48 | C/24 G/24 | Am/24 D7/24 | G/48 |
`,
    win: `
key: G
meter: 36
bpm8: 126

[A.lead]
D5/6 G5/6 B5/6 D6/18 | [B4 D5 G5]/36 |
[A.counter]
B4/6 D5/6 G5/6 B5/18 | [G4 B4]/36 |
[A.bass]
G2/36 | G2/36 |
[A.chords]
G/36 | G/36 |
`,
  },
  plan: {
    market: { score: 'duet', form: [
      { s: 'A', lead: [['flute', 0, 0.8]], counter: [['clarinet', 0, 0.55]], bass: [['pizz', 0, 0.7]], grid: [['harp', 'o.53.5', 0.45], ['tambourine', 'x..,..', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.75]], counter: [['flute', 0, 0.45]], bass: [['pizz', 0, 0.7]], grid: [['harp', '135635', 0.45], ['triangle', '...x..', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '153515', 0.5]] },
    ] },
    deep: { score: 'india', vol: 0.95, form: [
      { s: 'A', lead: [['oboe', 0, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.6.', 0.45], ['celesta', '....5...', 0.35, 12]] },
      { s: 'A', lead: [['clarinet', -12, 0.7], ['celesta', 12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['violins', 'x-------', 0.2], ['harp', '.135.531', 0.4]] },
    ] },
    rise: { score: 'duet', fresh: true, form: [
      { s: 'B', grow: true, lead: [['violins', 0, 0.55]], counter: [['cellos', -12, 0.5]], bass: [['cellos', -12, 0.5]], grid: [['timpani', 'rrrrrr', 0.25], ['harp', '123456', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['flute', 12, 0.3]], counter: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.3]], grid: [['harp', '135135', 0.55], ['swell', 'x.....', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', -12, 0.35]], counter: [['flute', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135635', 0.55], ['triangle', 'x..x..', 0.35]] },
    ] },
    rainbow: { score: 'duet', form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['glock', 12, 0.3]], counter: [['flute', 0, 0.5]], bass: [['pizz', 0, 0.75]], grid: [['harp', '135135', 0.5], ['tambourine', 'x..x.,', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.55]], bass: [['cellos', 0, 0.55]], grid: [['celesta', 'o.5.3.', 0.35, 16], ['harp', '1.3.5.', 0.4]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['glock', 12, 0.45]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.45]], grid: [['harp', '123456', 0.55], ['cymbal', 'x.....', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') { down = false; return 'market'; }
    if (ball.y > 19 && ball.z > 17.5) down = false;
    if (ball.y < 4) down = true;
    if (down) return ball.y < 2.2 ? 'deep' : ball.y < 18.5 ? 'rise' : 'rainbow';
    if (ball.vy < -6) return null;
    return ball.y > 12 ? 'market' : 'deep';
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
};
