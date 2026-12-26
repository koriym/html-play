// 「色の粒の日曜日」の曲。朝=「フレール・ジャック」、午後と夕暮れ=「アヴィニョンの橋の上で」、曲馬団=オッフェンバックのギャロップ。最後に朝の曲へ戻る
const morning = `
key: D
meter: 48
bpm: 88

[A.bass]
D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 |
[A.chords]
D/48 | D/48 | D/48 | D/48 |

[B.lead]
D5/12 E5/12 F#5/12 D5/12 | D5/12 E5/12 F#5/12 D5/12 | F#5/12 G5/12 A5/24 | F#5/12 G5/12 A5/24 | A5/6 B5/6 A5/6 G5/6 F#5/12 D5/12 | A5/6 B5/6 A5/6 G5/6 F#5/12 D5/12 | D5/12 A4/12 D5/24 | D5/12 A4/12 D5/24 |
[B.counter]
r/48 | r/48 | D4/12 E4/12 F#4/12 D4/12 | D4/12 E4/12 F#4/12 D4/12 | F#4/12 G4/12 A4/24 | F#4/12 G4/12 A4/24 | A4/6 B4/6 A4/6 G4/6 F#4/12 D4/12 | A4/6 B4/6 A4/6 G4/6 F#4/12 D4/12 |
[B.bass]
D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 | D2/24 A2/24 |
[B.chords]
D/48 | D/48 | D/48 | D/48 | D/48 | D/48 | D/48 | D/48 |
`;
const day = `
key: G
meter: 24
bpm: 104

[I.bass]
G2/12 D3/12 | D3/12 D2/12 |
[I.chords]
G/24 | D7/24 |

[A.lead]
G4/6 G4/6 G4/12 | A4/6 A4/6 A4/12 | B4/6 C5/6 D5/6 G4/6 | F#4/6 G4/6 A4/6 D4/6 | G4/6 G4/6 G4/12 | A4/6 A4/6 A4/12 | B4/6 C5/6 D5/6 G4/6 | A4/6 F#4/6 G4/12 | [B4 G5]/6 G5/6 G5/12 | [C5 A5]/6 A5/6 A5/12 | B5/6 C6/6 D6/6 G5/6 | F#5/6 G5/6 A5/6 D5/6 | G5/4 F#5/4 G5/4 G5/12 | A5/4 G#5/4 A5/4 A5/12 | B5/6 C6/6 D6/6 G5/6 | A5/6 F#5/6 G5/12 |
[A.counter]
B3/24 | C4/24 | D4/24 | C4/12 A3/12 | B3/24 | C4/24 | D4/24 | C4/12 B3/12 | B3/24 | C4/24 | D4/24 | C4/12 A3/12 | B3/24 | C4/24 | D4/24 | C4/12 B3/12 |
[A.bass]
G2/12 D3/12 | D3/12 A2/12 | G2/12 B2/12 | D3/12 D2/12 | G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | D2/12 G2/12 | G2/12 D3/12 | D3/12 A2/12 | G2/12 B2/12 | D3/12 D2/12 | G2/12 D3/12 | D3/12 A2/12 | G2/12 D3/12 | D2/12 G2/12 |
[A.chords]
G/24 | D7/24 | G/24 | D/24 | G/24 | D7/24 | G/24 | D7/12 G/12 | G/24 | D7/24 | G/24 | D/24 | G/24 | D7/24 | G/24 | D7/12 G/12 |
`;
const circus = `
key: D
meter: 24
bpm: 138

[I.lead]
A4/6 B4/6 C#5/6 D5/6 | E5/6 F#5/6 G5/6 G#5/6 |
[I.bass]
A2/12 A2/12 | A2/12 A2/12 |
[I.chords]
A7/24 | A7/24 |

[A.lead]
D5/24 | E5/6 G5/6 F#5/6 E5/6 | A5/12 A5/12 | A5/6 B5/6 F#5/6 G5/6 |
E5/12 E5/12 | E5/6 G5/6 F#5/6 E5/6 | D5/6 D6/6 C#6/6 B5/6 | A5/6 G5/6 F#5/6 E5/6 |
D5/24 | E5/6 G5/6 F#5/6 E5/6 | A5/12 A5/12 | A5/6 B5/6 F#5/6 G5/6 |
E5/12 E5/12 | E5/6 G5/6 F#5/6 E5/6 | D5/6 A5/6 E5/6 F#5/6 | D5/12 D6/12 |
[A.bass]
D3/12 A2/12 | A2/12 E3/12 | D3/12 A2/12 | D3/12 A2/12 |
A2/12 E3/12 | A2/12 E3/12 | D3/12 A2/12 | A2/12 E3/12 |
D3/12 A2/12 | A2/12 E3/12 | D3/12 A2/12 | D3/12 A2/12 |
A2/12 E3/12 | A2/12 E3/12 | D3/12 A2/12 | D3/12 D3/12 |
[A.chords]
D/24 | A7/24 | D/24 | D/24 |
A7/24 | A7/24 | D/24 | A7/24 |
D/24 | A7/24 | D/24 | D/24 |
A7/24 | A7/24 | D/12 A7/12 | D/24 |
`;
const win = `
key: D
meter: 48
bpm: 96

[A.lead]
A5/6 B5/6 A5/6 G5/6 F#5/12 D5/12 | A5/6 B5/6 A5/6 G5/6 F#5/12 D5/12 | D5/12 A4/12 D5/24 | [F#5 A5 D6]/48 |
[A.bass]
D2/24 A2/24 | D2/24 A2/24 | A2/24 D2/24 | D2/48 |
[A.chords]
D/48 | D/48 | A7/24 D/24 | D/48 |
`;

const soft = ['harp', '.o,o', 0.45];
export default {
  score: { morning, day, circus, win },
  plan: {
    morning: { loop: 1, vol: 1.35, form: [
      { s: 'A', bass: [['cellos', 12, 0.45]], grid: [['harp', '.,.,', 0.55], ['glock', '...1', 0.18, 12]] },
      { s: 'B', lead: [['flute', 0, 0.85]], bass: [['cellos', 12, 0.45]], grid: [['harp', '.,.,', 0.55]] },
      { s: 'B', lead: [['oboe', 0, 0.6], ['celesta', 12, 0.25]], counter: [['clarinet', 0, 0.45]], bass: [['cellos', 12, 0.55]], grid: [['harp', '.,.,', 0.55], ['violins', '----', 0.18]] },
      { s: 'A', bass: [['pizz', 12, 0.5]], grid: [['celesta', '1231', 0.3, 12]] },
    ] },
    day: { loop: 1, form: [
      { s: 'I', bass: [['pizz', 0, 0.7]], grid: [soft] },
      { s: 'A', lead: [['violins', 0, 0.75]], bass: [['pizz', 0, 0.7]], grid: [soft] },
      { s: 'A', lead: [['flute', 0, 0.8]], counter: [['clarinet', 0, 0.45]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1353', 0.4], ['triangle', '..x.', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 12, 0.2]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [soft], loud: 1.1 },
    ] },
    dusk: { score: 'day', speed: 0.84, loop: 1, form: [
      { s: 'I', bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.', 0.4]] },
      { s: 'A', lead: [['clarinet', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.,.,', 0.4]] },
      { s: 'A', lead: [['horn', -12, 0.65]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['celesta', '1353', 0.25, 12]] },
    ] },
    circus: { fresh: true, loop: 1, form: [
      { s: 'I', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'r', 0.3]], grow: true },
      { s: 'A', lead: [['clarinet', 0, 0.8], ['violins', 0, 0.5]], bass: [['pizz', 0, 0.8]], grid: [['horn', '.x.x', 0.35], ['snare', '..x.', 0.45]] },
      { s: 'A', lead: [['trumpet', -12, 0.75], ['flute', 0, 0.45]], bass: [['trombone', 0, 0.6]], grid: [['horn', '.x.x', 0.4], ['snare', ',.x,', 0.55], ['drum', 'x...', 0.5], ['cymbal', 'x.......|........', 0.25]], loud: 1.1 },
      { s: 'A', from: 8, bars: 8, lead: [['violins', 0, 0.7], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.7]], grid: [['tambourine', 'xxxx', 0.3], ['horn', '.x.x', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['celesta', 0, 0.6], ['flute', 0, 0.7]], bass: [['cellos', 12, 0.6]], grid: [['harp', '.,.,', 0.55], ['violins', '----', 0.25]], slow: 1.05 }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'morning';
    if (ball.vy < -6) return null;
    if (ball.z < -5.2 && ball.x < -23) return 'circus';
    if (ball.z < 9.5 && ball.x < -6) return 'dusk';
    return ball.z < 9.5 ? 'day' : 'morning';
  },
  sounds: {
    ding: (s, t) => [1175, 1480, 1760].forEach((f, i) => s.voice('box', f, t + i * 0.07, 0.9, 0.5)),
    spring: (s, t) => { s.tone(220, t, 0.5, 0.25, 'triangle', 880); s.burst(t, 0.5, 0.2, 1800); },
    goal: (s, t) => [587, 740, 880, 1109, 1175].forEach((f, i) => s.voice('harp', f, t + i * 0.13, 2, 0.8)),
    'hit:slide': (s, t, v) => s.tone(170, t, 0.12, Math.min(v / 9, 1) * 0.35, 'sine', 90),
  },
  world: { air: ['wind', 'birds'], space: 0.35 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
