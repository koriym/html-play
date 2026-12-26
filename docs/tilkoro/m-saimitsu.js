// リムスキー＝コルサコフ『シェヘラザード』の語り手の主題と第2楽章の王子の主題。どちらも旋律は記憶で、譜面と未照合。
export default {
  score: {
    tale: `
key: Em
meter: 48
bpm: 72

[A.lead]
E6/48 | E6/12 D6/4 E6/4 D6/4 C6/12 B5/4 C6/4 B5/4 | A5/12 G5/4 A5/4 B5/4 A5/12 F#5/12 | G5/4 F#5/4 E5/4 B4/4 E5/4 G5/4 B5/24 |
E6/48 | E6/12 D6/4 E6/4 D6/4 C6/12 B5/4 C6/4 B5/4 | A5/4 B5/4 C6/4 B5/4 A5/4 G5/4 F#5/4 G5/4 A5/4 G5/4 F#5/4 D#5/4 | E5/48 |
[A.bass]
E2/48 | A2/48 | D3/24 B2/24 | E2/48 |
E2/48 | A2/48 | A2/24 B2/24 | E2/48 |
[A.chords]
Em/48 | Am/48 | D/24 Bm/24 | Em/48 |
Em/48 | Am/48 | Am/24 B7/24 | Em/48 |
`,
    prince: `
key: Bm
meter: 36
bpm8: 126

[A.lead]
F#4/6 B4/12 C#5/6 D5/12 | C#5/6 B4/6 C#5/6 F#4/18 | F#4/6 B4/12 C#5/6 D5/12 | E5/6 D5/6 C#5/6 D5/18 |
D5/6 E5/12 F#5/6 G5/12 | F#5/6 E5/6 D5/6 C#5/12 B4/6 | A#4/6 C#5/6 E5/6 D5/6 C#5/6 A#4/6 | B4/24 r/12 |
[A.counter]
D4/36 | C#4/36 | D4/36 | G4/18 F#4/18 |
B4/36 | A4/18 G4/18 | E4/18 F#4/18 | F#4/24 r/12 |
[A.bass]
B2/18 F#3/18 | F#2/18 C#3/18 | B2/18 F#3/18 | G2/18 B2/18 |
G2/18 D3/18 | D3/18 E3/18 | F#2/18 F#3/18 | B2/36 |
[A.chords]
Bm/36 | F#m/36 | Bm/36 | G/18 D/18 |
G/36 | D/18 Em/18 | F#7/36 | Bm/36 |

[B.lead]
B5/12 A5/6 G5/12 F#5/6 | G5/6 F#5/6 E5/6 F#5/18 | E5/12 D5/6 C#5/12 B4/6 | C#5/6 D5/6 E5/6 F#5/18 |
G5/12 F#5/6 E5/12 D5/6 | E5/6 D5/6 C#5/6 D5/12 F#5/6 | E5/6 C#5/6 A#4/6 F#4/6 A#4/6 C#5/6 | B4/36 |
[B.counter]
D5/36 | B4/18 D5/18 | G4/36 | A#4/36 |
B4/36 | G4/18 F#4/18 | E4/36 | D4/36 |
[B.bass]
G2/18 D3/18 | E3/18 B2/18 | E3/18 A2/18 | F#3/18 C#3/18 |
E3/18 B2/18 | A2/18 D3/18 | F#2/18 C#3/18 | B2/36 |
[B.chords]
G/36 | Em/18 Bm/18 | Em/18 A/18 | F#/36 |
Em/36 | A/18 D/18 | F#7/36 | Bm/36 |
`,
    win: `
key: E
meter: 48
bpm: 72

[A.lead]
E5/4 G#5/4 B5/4 E6/36 | D#6/4 E6/4 D#6/4 C#6/12 B5/24 | [G#5 B5 E6]/48 |
[A.counter]
r/12 B4/36 | A4/24 G#4/24 | [G#4 B4]/48 |
[A.bass]
E2/48 | A2/24 E2/24 | E2/48 |
[A.chords]
E/48 | A/24 E/24 | E/48 |
`,
  },
  plan: {
    tale: { vol: 0.95, form: [
      { s: 'A', lead: [['violins', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.55]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['celesta', 0, 0.2]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345654', 0.45]] },
    ] },
    garden: { score: 'prince', form: [
      { s: 'A', lead: [['bassoon', -12, 0.85]], bass: [['pizz', 0, 0.55]], grid: [['harp', 'o..5..', 0.45]] },
      { s: 'A', lead: [['oboe', 0, 0.75]], counter: [['clarinet', 0, 0.45]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.5.', 0.45], ['triangle', '...x..', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.75]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135635', 0.45], ['tambourine', 'x..,..', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7]], counter: [['oboe', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '153515', 0.45]] },
    ] },
    rocks: { score: 'prince', speed: 0.93, fresh: true, form: [
      { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['cellos', -12, 0.45]], bass: [['pizz', 0, 0.6]], grid: [['celesta', '6.5.4.', 0.35, 12], ['harp', '1..5..', 0.4]] },
      { s: 'A', lead: [['horn', -12, 0.7]], counter: [['flute', 0, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['violins', 'x-----', 0.22], ['harp', '.3.5.6', 0.4]] },
      { s: 'B', grow: true, lead: [['violins', 0, 0.7]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.45], ['timpani', 'o.....', 0.25]] },
    ] },
    flight: { score: 'prince', speed: 1.06, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.85], ['flute', 12, 0.35]], counter: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.7], ['timpani', 0, 0.3]], grid: [['harp', '123456', 0.55], ['cymbal', 'x.....', 0.22]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', 0, 0.3]], counter: [['flute', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135635', 0.55], ['triangle', 'x..x..', 0.35]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['glock', 12, 0.3]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123456', 0.55]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'tale';
    if (ball.vy < -6) return null;
    const d = ball.x + ball.z;
    return d < 30 ? 'tale' : d < 90 ? 'garden' : d < 136 ? 'rocks' : 'flight';
  },
  world: { air: ['birds', 'wind'], space: 0.35 },
};
