// 三枚の扉の曲。「かわいいアウグスティン」(オーストリア民謡)、「卵の殻をつけたひなの踊り」と「はげ山の一夜」(ムソルグスキー)。旋律は記憶で書いたもの(未照合)。編曲は自作
// 灰色の球: 鐘の代わりのハープが12回と、ほの暗い和音(自作の合図)
const door = `
key: G
meter: 36
bpm: 66

[A.lead]
r/36 | r/36 | r/36 | r/36 | [B4 E5]/36 | [C5 E5]/36 | [A4 D5]/36 | [B4 D5]/36 |
[A.bass]
D4/12 D4/12 D4/12 | D4/12 D4/12 D4/12 | D4/12 D4/12 D4/12 | D4/12 D4/12 D4/12 | E2/36 | C2/36 | D2/36 | G2/36 |
[A.chords]
G/36 | G/36 | G/36 | G/36 | Em/36 | C/36 | D/36 | G/36 |
`;
// 庭: ひなの踊り。跳ねる前打音
const chicks = `
key: F
meter: 24
bpm: 96

[A.lead]
C6/3 D6/3 C6/6 C6/6 r/6 | C#6/3 D6/3 C#6/6 C#6/6 r/6 | D6/3 Eb6/3 D6/6 D6/6 r/6 | Eb6/3 E6/3 F6/6 F6/6 r/6 |
A5/6 Bb5/6 C6/6 A5/6 | G5/6 A5/6 Bb5/6 G5/6 | A5/3 C6/3 F6/6 C6/6 A5/6 | F5/12 r/12 |
C6/3 D6/3 C6/6 C6/6 r/6 | D6/3 Eb6/3 D6/6 D6/6 r/6 | E6/6 D6/6 C6/6 Bb5/6 | A5/6 C6/6 F6/12 |
[A.bass]
F3/6 r/6 C3/6 r/6 | F#3/6 r/6 C#3/6 r/6 | G3/6 r/6 D3/6 r/6 | Ab3/6 r/6 F3/6 r/6 |
F3/6 r/6 F3/6 r/6 | C3/6 r/6 C3/6 r/6 | F3/6 r/6 C3/6 r/6 | F3/12 r/12 |
F3/6 r/6 C3/6 r/6 | G3/6 r/6 D3/6 r/6 | C3/6 r/6 C3/6 r/6 | F3/6 r/6 F2/12 |
[A.chords]
F/24 | F#dim/24 | Gm/24 | F/24 | F/24 | C7/24 | F/24 | F/24 | F/24 | Gm/24 | C7/24 | F/24 |
`;
// 夜: はげ山の一夜。金管の重い主題と渦まく弦
const bald = `
key: Dm
meter: 48
bpm: 132

[A.lead]
D4/18 E4/6 F4/12 E4/12 | D4/12 C#4/12 D4/24 | A4/18 Bb4/6 C5/12 Bb4/12 | A4/12 G#4/12 A4/24 |
D5/12 C5/12 Bb4/12 A4/12 | G4/12 F4/12 E4/12 C#4/12 | D4/24 A3/24 | D4/48 |
[A.counter]
D5/4 E5/4 F5/4 G5/4 A5/4 G5/4 F5/4 E5/4 D5/4 C#5/4 D5/4 E5/4 | F5/4 E5/4 D5/4 C#5/4 D5/4 E5/4 F5/4 E5/4 D5/4 C#5/4 D5/4 A4/4 |
A5/4 Bb5/4 C6/4 D6/4 C6/4 Bb5/4 A5/4 G5/4 A5/4 Bb5/4 A5/4 E5/4 | A5/4 G#5/4 A5/4 E5/4 A5/4 G#5/4 A5/4 E5/4 A5/4 G#5/4 A5/4 E5/4 |
D6/4 C6/4 Bb5/4 A5/4 G5/4 F5/4 E5/4 D5/4 C#5/4 D5/4 E5/4 F5/4 | G5/4 F5/4 E5/4 D5/4 C#5/4 D5/4 E5/4 F5/4 G5/4 A5/4 Bb5/4 C#6/4 |
D6/12 r/12 A5/12 r/12 | D5/48 |
[A.bass]
D2/48 | A2/48 | D2/48 | A2/48 | Bb2/48 | G2/24 A2/24 | D2/24 A1/24 | D2/48 |
[A.chords]
Dm/48 | A7/48 | Dm/48 | A/48 | Bb/48 | Gm/24 A7/24 | Dm/48 | Dm/48 |
`;
// 楽器の町と氷の池: オーストリア民謡「かわいいアウグスティン」のワルツ
const waltz = `
key: C
meter: 36
bpm: 162

[A.lead]
G5/18 A5/6 G5/6 F5/6 | E5/12 C5/12 C5/12 | D5/12 G4/12 G4/12 | E5/12 C5/12 C5/12 | G5/18 A5/6 G5/6 F5/6 | E5/12 C5/12 C5/12 | D5/12 G4/12 G4/12 | C5/24 r/12 |
[A.counter]
E4/36 | G4/36 | F4/36 | G4/36 | E4/36 | G4/36 | F4/36 | E4/36 |
[A.bass]
C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 |
[A.chords]
C/36 | C/36 | G7/36 | C/36 | C/36 | C/36 | G7/36 | C/36 |

[V.lead]
G5/6 B5/6 A5/6 G5/6 F#5/6 F5/6 | E5/6 G5/6 C5/6 E5/6 C5/6 G4/6 | D5/6 E5/6 D5/6 B4/6 G4/6 B4/6 | E5/6 F5/6 E5/6 D5/6 C5/6 E5/6 | G5/6 C6/6 B5/6 A5/6 G5/6 F5/6 | E5/6 D#5/6 E5/6 G5/6 C5/12 | D5/6 B4/6 G4/6 A4/6 B4/6 D5/6 | C5/12 E5/12 C6/12 |
[V.counter]
C5/36 | G4/24 A4/12 | B4/36 | C5/36 | E5/36 | G4/36 | F4/36 | E4/36 |
[V.bass]
C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 |
[V.chords]
C/36 | C/36 | G7/36 | C/36 | C/36 | C/36 | G7/36 | C/36 |

[B.lead]
D5/12 G4/12 G4/12 | E5/12 C5/12 C5/12 | D5/12 G4/12 G4/12 | E5/12 C5/12 C5/12 | G5/18 A5/6 G5/6 F5/6 | E5/12 C5/12 C5/12 | D5/12 G4/12 G4/12 | C5/24 r/12 |
[B.counter]
B4/36 | C5/36 | B4/36 | C5/36 | E4/36 | G4/36 | F4/36 | E4/36 |
[B.bass]
G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | C3/12 G3/12 G3/12 | G2/12 D3/12 D3/12 | C3/12 G3/12 G3/12 |
[B.chords]
G7/36 | C/36 | G7/36 | C/36 | C/36 | C/36 | G7/36 | C/36 |

`;
// 扉が閉じる: 一番鶏のオーボエと、遠ざかるハープ
const fin = `
key: G
meter: 36
bpm: 72

[A.lead]
A5/6 C#6/6 A5/24 | A5/6 C#6/6 A5/24 | D5/12 G5/12 A5/12 | B5/36 |
[A.bass]
D3/36 | D3/36 | D3/36 | G2/36 |
[A.chords]
D/36 | D/36 | D7/36 | G/36 |
`;
export default {
  score: { door, chicks, bald, waltz, fin },
  plan: {
    door: { form: [{ s: 'A', lead: [['violins', 0, 0.55]], bass: [['harp', 0, 0.9]], grid: [['cellos', 'o-----', 0.3]] }] },
    chicks: { form: [
      { s: 'A', lead: [['flute', 0, 0.8], ['glock', 0, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x', 0.35]] },
      { s: 'A', lead: [['clarinet', -12, 0.7], ['celesta', 0, 0.5]], bass: [['bassoon', 0, 0.6]], grid: [['pizz', '.x.x', 0.35], ['triangle', 'x...', 0.3]] },
    ] },
    bald: { form: [
      { s: 'A', lead: [['trombone', -12, 0.85], ['cellos', -12, 0.5]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'x...,.,,', 0.55]] },
      { s: 'A', lead: [['trumpet', 0, 0.55], ['horn', 0, 0.6]], counter: [['violins', 0, 0.45], ['flute', 0, 0.25]], bass: [['trombone', 12, 0.45]], grid: [['timpani', 'x...x...', 0.55], ['cymbal', 'x...............', 0.3]] },
    ] },
    waltz: { form: [
      { s: 'A', lead: [['violins', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['box', 'x..', 0.2, 12]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['horn', -12, 0.35]], bass: [['pizz', 0, 0.75]], grid: [['wood', '.,,', 0.45]] },
      { s: 'V', lead: [['flute', 0, 0.65], ['celesta', 0, 0.3]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.7]], counter: [['cellos', -12, 0.4]], bass: [['bassoon', 0, 0.55]], grid: [['triangle', 'x..', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['box', 'x..', 0.2, 12], ['triangle', 'x..', 0.3]] },
    ] },
    fin: { fresh: true, last: true, form: [{ s: 'A', lead: [['oboe', 0, 0.8]], bass: [['harp', 0, 0.7], ['cellos', -12, 0.4]], grid: [['harp', '123456', 0.45, 12]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'fin';
    if (mode !== 'play') return 'door';
    if (ball.vy < -6) return null;
    if (ball.z > 20.5 && ball.y < 1.5) return 'door';
    if (ball.x > 10) return 'chicks';
    return ball.z > -14 ? 'bald' : 'waltz';
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
  sounds: {
    ride: (s, t) => [392, 523, 659].forEach((f, i) => s.voice('box', f, t + i * 0.14, 1.2, 0.5)),
  },
};
