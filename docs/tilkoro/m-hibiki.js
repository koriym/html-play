// 「色が鳴る絵」の曲。ムソルグスキー(1839-1881)「展覧会の絵」の古城、テュイルリー、キエフの大門。
// 旋律は記憶から書いたもの(記憶・未照合)。編曲は自作。拍は面の見た目と同じ 96
const castle = `
key: G#m
meter: 36
bpm: 96

[I.bass]
G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 |
[I.chords]
G#m/36 | G#m/36 | G#m/36 | G#m/36 |

[A.lead]
D#5/18 E5/6 D#5/12 | C#5/12 B4/6 A#4/12 B4/6 | C#5/18 D#5/6 C#5/12 | B4/18 G#4/18 |
A#4/12 B4/6 C#5/12 D#5/6 | E5/18 D#5/18 | C#5/12 B4/6 A#4/12 G#4/6 | G#4/36 |
[A.counter]
B3/36 | C#4/36 | E4/36 | D#4/36 |
C#4/36 | C#4/36 | D#4/36 | B3/36 |
[A.bass]
G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 |
G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 |
[A.chords]
G#m/36 | D#7/36 | C#m/36 | G#m/36 |
D#7/36 | C#m/36 | D#7/36 | G#m/36 |

[B.lead]
r/12 D#5/6 G#5/12 F#5/6 | E5/18 D#5/18 | C#5/12 D#5/6 E5/12 C#5/6 | D#5/36 |
r/12 B4/6 D#5/12 C#5/6 | B4/18 A#4/18 | B4/12 A#4/6 G#4/12 A#4/6 | G#4/36 |
[B.counter]
B3/36 | C#4/36 | C#4/36 | D#4/36 |
B3/36 | C#4/36 | B3/36 | B3/36 |
[B.bass]
G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 |
G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 | G#2/24 G#2/12 |
[B.chords]
G#m/36 | C#m/36 | A/36 | D#7/36 |
G#m/36 | D#7/36 | G#m/36 | G#m/36 |
`;
const garden = `
key: B
meter: 48
bpm: 96

[A.lead]
F#5/12 D#5/12 F#5/12 D#5/12 | G#5/6 F#5/6 E5/6 D#5/6 C#5/6 D#5/6 E5/6 F#5/6 | F#5/12 D#5/12 F#5/12 D#5/12 | E5/6 D#5/6 C#5/6 B4/6 C#5/12 r/12 |
B5/6 A#5/6 G#5/6 F#5/6 G#5/12 F#5/12 | E5/6 F#5/6 G#5/6 E5/6 F#5/12 D#5/12 | C#5/6 D#5/6 E5/6 F#5/6 G#5/6 A#5/6 B5/6 C#6/6 | B5/12 r/12 F#5/12 r/12 |
[A.counter]
D#4/48 | E4/48 | D#4/48 | A#3/48 |
D#4/48 | C#4/48 | E4/48 | D#4/48 |
[A.bass]
B2/24 F#3/24 | E3/24 F#3/24 | B2/24 F#3/24 | F#3/24 F#2/24 |
B2/24 E3/24 | C#3/24 B2/24 | E3/24 F#3/24 | B2/24 F#2/24 |
[A.chords]
B/48 | E/24 F#7/24 | B/48 | F#7/48 |
B/24 E/24 | C#m/24 B/24 | E/24 F#7/24 | B/48 |

[B.lead]
D#5/12 G#5/12 D#5/12 G#5/12 | A#5/6 G#5/6 F#5/6 E5/6 D#5/24 | C#5/12 F#5/12 C#5/12 F#5/12 | G#5/6 F#5/6 E5/6 D#5/6 C#5/24 |
[B.bass]
G#2/24 D#3/24 | G#2/24 D#3/24 | F#2/24 C#3/24 | F#2/24 C#3/24 |
[B.chords]
G#m/48 | G#m/48 | F#/48 | F#7/48 |
`;
const hymn = `
key: Ab
meter: 48
bpm: 96

[A.lead]
C5/24 C5/24 | Db5/24 C5/24 | Bb4/24 Ab4/24 | Bb4/48 |
C5/24 Eb5/24 | Db5/24 C5/24 | Bb4/24 Bb4/24 | Ab4/48 |
[A.counter]
Ab4/24 Ab4/24 | Ab4/24 Ab4/24 | F4/24 F4/24 | G4/48 |
Ab4/24 Ab4/24 | Ab4/24 Ab4/24 | Ab4/24 G4/24 | Eb4/48 |
[A.bass]
Ab3/24 Ab3/24 | F3/24 Ab3/24 | Db3/24 Db3/24 | Eb3/48 |
Ab3/24 C3/24 | Db3/24 Ab2/24 | Eb3/24 Eb3/24 | Ab2/48 |
[A.chords]
Ab/48 | Db/24 Ab/24 | Bbm/24 Db/24 | Eb/48 |
Ab/48 | Db/24 Ab/24 | Eb7/48 | Ab/48 |
`;
const gate = `
key: Eb
meter: 48
bpm: 96

[I.bass]
Bb2/48 | Bb2/48 |
[I.chords]
Bb7/48 | Bb7/48 |

[A.lead]
Eb5/24 Bb4/24 | C5/24 Bb4/24 | Eb5/12 F5/12 G5/24 | F5/48 |
G5/24 Ab5/24 | Bb5/24 G5/24 | Eb5/12 F5/12 Eb5/12 D5/12 | Eb5/48 |
[A.counter]
G4/48 | Ab4/24 G4/24 | G4/48 | D4/48 |
Eb4/48 | Bb4/48 | Ab4/48 | G4/48 |
[A.bass]
Eb3/24 G3/24 | Ab3/24 Eb3/24 | C3/24 Eb3/24 | Bb2/24 Bb3/24 |
Eb3/24 C3/24 | G2/24 Eb3/24 | Ab2/24 Bb2/24 | Eb3/48 |
[A.chords]
Eb/48 | Ab/24 Eb/24 | Cm/24 Eb/24 | Bb/48 |
Eb/24 Ab/24 | Eb/48 | Ab/24 Bb7/24 | Eb/48 |
`;
export default {
  score: { castle, garden, hymn, gate },
  plan: {
    castle: { loop: 1, vol: 1.2, form: [
      { s: 'I', bass: [['cellos', 0, 0.55]], grid: [['harp', '1..5..', 0.3]] },
      { s: 'A', lead: [['bassoon', -12, 0.85]], bass: [['cellos', 0, 0.45]] },
      { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.35.3', 0.4]] },
      { s: 'B', lead: [['flute', 0, 0.7]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.4], ['triangle', 'x.....', 0.2]], grow: true },
    ] },
    garden: { loop: 0, form: [
      { s: 'A', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['pizz', '.x.x', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['harp', '13531353', 0.35], ['triangle', '..x.', 0.25]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['glock', 12, 0.2]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35], ['tambourine', 'xxxx', 0.2]], loud: 1.1 },
    ] },
    hymn: { loop: 0, form: [
      { s: 'A', lead: [['clarinet', 0, 0.6]], counter: [['clarinet', 0, 0.35]], bass: [['bassoon', 0, 0.55]] },
      { s: 'A', lead: [['celesta', 12, 0.5]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['box', '1...5...', 0.3]] },
      { s: 'A', lead: [['horn', -12, 0.6], ['flute', 12, 0.25]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]], grow: true },
    ] },
    gate: { fresh: true, loop: 1, form: [
      { s: 'I', bass: [['cellos', 0, 0.7]], grid: [['timpani', 'r', 0.35]], grow: true },
      { s: 'A', lead: [['horn', -12, 0.8]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['timpani', 'x...', 0.4]] },
      { s: 'A', lead: [['trumpet', -12, 0.7], ['violins', 0, 0.55]], counter: [['horn', -12, 0.45]], bass: [['trombone', 0, 0.6]], grid: [['timpani', 'x...x.x.', 0.45], ['cymbal', 'x.......|........', 0.3], ['glock', '1.3.5.3.', 0.18]], loud: 1.15 },
    ] },
    win: { score: 'gate', fresh: true, last: true, form: [
      { s: 'A', from: 4, bars: 4, lead: [['trumpet', -12, 0.75], ['violins', 0, 0.55]], counter: [['horn', -12, 0.5]], bass: [['trombone', 0, 0.65]], grid: [['timpani', 'x...x...', 0.5], ['cymbal', 'x.......|........', 0.35], ['harp', '13531353', 0.4]], slow: 1.15 },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'castle';
    if (ball.vy < -6) return null;
    if (ball.z < -1) return ball.x < -52 ? 'gate' : 'hymn';
    if (ball.z < 10 && ball.x < -11) return 'garden';
    return 'castle';
  },
  sounds: {
    ding: (s, t) => [1244, 1568, 1865].forEach((f, i) => s.voice('box', f, t + i * 0.07, 0.9, 0.5)),
    spring: (s, t) => { s.voice('deep', 62, t, 1.6, 1); s.burst(t, 0.6, 0.3, 500); s.tone(311, t + 0.1, 0.9, 0.2, 'triangle', 1244); },
    'sink:drum': (s, t) => { s.voice('deep', 78, t, 1.2, 0.9); s.burst(t, 0.25, 0.3, 300); },
    'bump:note': (s, t) => [622, 932].forEach((f, i) => s.voice('harp', f, t + i * 0.05, 1.2, 0.7)),
    goal: (s, t) => [311, 392, 466, 622, 784, 932].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 2.2, 0.8)),
  },
  world: { air: [], space: 0.45 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
