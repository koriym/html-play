// ハイドン「時計」第2楽章(G)→「リパブリック讃歌」の節(C)→ゴールは同じ曲の折り返し

const clock = `
key: G
meter: 24
bpm: 92

[T.bass]
G2/6 B2/6 D3/6 B2/6 | G2/6 B2/6 D3/6 B2/6 | D2/6 A2/6 C3/6 A2/6 | G2/6 B2/6 D3/6 B2/6 |
[T.chords]
G/24 | G/24 | D7/24 | G/24 |

[A.lead]
r/18 D5/6 | G5/18 F#5/3 G5/3 | A5/6 G5/6 F#5/6 E5/6 | D5/12 E5/6 F#5/6 | G5/6 B5/6 D5/6 r/6 |
E5/9 F#5/3 G5/6 C5/6 | B4/6 D5/6 G5/6 B5/6 | A5/6 C6/6 F#5/6 A5/6 | G5/18 r/6 |
[A.bass]
G2/6 B2/6 D3/6 B2/6 | G2/6 B2/6 D3/6 B2/6 | C3/6 E3/6 G3/6 E3/6 | D3/6 F#3/6 A3/6 F#3/6 | G2/6 B2/6 D3/6 B2/6 |
C3/6 E3/6 G3/6 E3/6 | G2/6 B2/6 D3/6 B2/6 | D3/6 F#3/6 A3/6 F#3/6 | G2/6 D3/6 G3/12 |
[A.chords]
G/24 | G/24 | C/24 | D7/24 | G/24 |
C/24 | G/24 | D7/24 | G/24 |

[B.lead]
B5/6 B5/6 A5/3 B5/3 C6/6 | B5/6 A5/6 G5/6 F#5/6 | E5/3 F#5/3 G5/3 A5/3 B5/6 G5/6 | F#5/12 D5/12 |
D6/6 B5/6 G5/6 D5/6 | C6/6 A5/6 E5/6 C6/6 | B5/3 D6/3 B5/3 G5/3 A5/6 F#5/6 | G5/12 G4/12 |
[B.counter]
G4/24 | D4/24 | C4/24 | A3/24 | B3/24 | C4/24 | D4/24 | B3/12 r/12 |
[B.bass]
G2/6 D3/6 G3/6 D3/6 | D3/6 A3/6 D3/6 A2/6 | C3/6 G3/6 C3/6 E3/6 | D3/6 A2/6 D3/6 F#3/6 |
G2/6 D3/6 B2/6 D3/6 | A2/6 E3/6 C3/6 E3/6 | D3/6 B2/6 D3/6 D2/6 | G2/12 r/12 |
[B.chords]
G/24 | D/24 | C/24 | D/24 | G/24 | Am/24 | D7/24 | G/24 |
`;

const tell = `
key: C
meter: 48
bpm: 118

[I.lead]
G4/9 G4/3 G4/12 G4/9 G4/3 G4/12 | G4/12 G4/12 r/12 G4/9 G4/3 |
[I.bass]
C2/24 G2/24 | C2/24 G2/24 |
[I.chords]
C/48 | G7/48 |

[A.lead]
G4/9 F4/3 E4/9 G4/3 C5/9 D5/3 E5/9 E5/3 | E5/9 D5/3 C5/24 A4/9 A4/3 | A4/9 B4/3 C5/9 C5/3 B4/9 A4/3 G4/9 A4/3 | G4/9 E4/3 G4/24 G4/9 G4/3 | G4/9 F4/3 E4/9 G4/3 C5/9 D5/3 E5/9 E5/3 | E5/9 D5/3 C5/36 | C5/12 C5/12 D5/12 D5/12 | B4/24 C5/24 |
[A.bass]
C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | F2/12 C3/12 A2/12 C3/12 | C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | A2/12 E2/12 D2/12 A2/12 | G2/12 D2/12 C2/12 C3/12 |
[A.chords]
C/48 | C/48 | F/48 | C/48 | C/48 | C/48 | Am/24 Dm/24 | G7/24 C/24 |

[B.lead]
G4/18 G4/6 G4/9 F4/3 E4/9 G4/3 | C5/9 D5/3 E5/12 C5/24 | A4/18 A4/6 A4/9 B4/3 C5/9 B4/3 | A4/9 G4/3 A4/9 G4/3 E4/24 | G4/18 G4/6 G4/9 F4/3 E4/9 G4/3 | C5/9 D5/3 E5/12 C5/24 | C5/12 C5/12 D5/12 D5/12 | B4/24 C5/24 |
[B.counter]
E4/48 | G4/48 | F4/48 | C4/48 | E4/48 | G4/48 | E4/24 F4/24 | F4/24 E4/24 |
[B.bass]
C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | F2/12 C3/12 A2/12 C3/12 | F2/12 C3/12 C2/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | A2/12 E2/12 D2/12 A2/12 | G2/12 D2/12 C2/12 C3/12 |
[B.chords]
C/48 | C/48 | F/48 | F/24 C/24 | C/48 | C/48 | Am/24 Dm/24 | G7/24 C/24 |
`;

const morning = `
key: C
meter: 48
bpm: 100

[M.lead]
G4/18 G4/6 G4/9 F4/3 E4/9 G4/3 | C5/9 D5/3 E5/12 C5/24 | A4/18 A4/6 A4/9 B4/3 C5/9 B4/3 | A4/9 G4/3 A4/9 G4/3 E4/24 |
[M.counter]
E4/48 | G4/48 | F4/48 | C4/48 |
[M.bass]
C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | F2/12 C3/12 A2/12 C3/12 | F2/12 C3/12 C2/12 G2/12 |
[M.chords]
C/48 | C/48 | F/48 | F/24 C/24 |

[N.lead]
G4/18 G4/6 G4/9 F4/3 E4/9 G4/3 | C5/9 D5/3 E5/12 C5/24 | C5/12 C5/12 D5/12 D5/12 | B4/24 C5/24 |
[N.counter]
E4/48 | G4/48 | E4/24 F4/24 | F4/24 E4/24 |
[N.bass]
C2/12 G2/12 C3/12 G2/12 | C2/12 G2/12 C3/12 G2/12 | A2/12 E2/12 D2/12 A2/12 | G2/12 D2/12 C2/12 C3/12 |
[N.chords]
C/48 | C/48 | Am/24 Dm/24 | G7/24 C/24 |

`;

const boom = (s, t, f, v) => { s.tone(f, t, 0.9, v, 'sine', f * 0.45); s.burst(t, 0.35, v, 500); };
const clank = (s, t, v, f) => { s.tone(f, t, 0.09, v, 'square', f * 0.98); s.tone(f * 2.76, t, 0.14, v * 0.5, 'sine'); s.burst(t, 0.03, v, 5000); };

export default {
  score: { clock, tell, morning },
  plan: {
    tick: { score: 'clock', loop: 1, form: [
      { s: 'T', bass: [['bassoon', 0, 0.75, 's']], grid: [['wood', 'x...x...', 0.55], ['pizz', '.3.5', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.6]], bass: [['bassoon', 0, 0.65, 's']], grid: [['pizz', '.3.5', 0.45], ['wood', 'x...x...', 0.4]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['violins', 0, 0.5]], bass: [['pizz', 12, 0.7]], grid: [['celesta', '1.3.', 0.35, 12], ['wood', 'x...x...', 0.4]] },
      { s: 'B', lead: [['oboe', 0, 0.7]], counter: [['clarinet', 0, 0.5]], bass: [['cellos', 0, 0.55, 's']], grid: [['triangle', '....x...', 0.4], ['pizz', '.3.5', 0.4]] },
    ] },
    march: { score: 'clock', loop: 0, form: [
      { s: 'B', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.75, 's']], grid: [['timpani', 'o...f...', 0.4], ['harp', '1234', 0.4]] },
      { s: 'A', lead: [['clarinet', 0, 0.8], ['glock', 12, 0.35]], bass: [['bassoon', 0, 0.7, 's'], ['pizz', 0, 0.5]], grid: [['wood', 'x.x.x.x.', 0.45], ['horn', ',-------', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.7, 's']], grid: [['horn', ',...,...', 0.4], ['triangle', '..x...x.', 0.4], ['pizz', '.3.5', 0.4]], grow: true },
    ] },
    wave: { score: 'tell', loop: 0, vol: 0.85, form: [
      { s: 'I', lead: [['horn', 0, 0.6]], bass: [['cellos', 0, 0.6, 's']], grid: [['timpani', 'o...o...o...o...', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.5, 's']], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.3.5.3.5', 0.35], ['triangle', 'x...x...x...x...', 0.3]] },
      { s: 'B', lead: [['clarinet', 0, 0.7], ['flute', 12, 0.35]], counter: [['horn', 0, 0.45]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.1.3.5.3.', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.6, 's'], ['oboe', 0, 0.4]], bass: [['cellos', 0, 0.65, 's']], grid: [['snare', 'x.,,x.,,x.,,x.,,', 0.35]], grow: true },
    ] },
    hammer: { score: 'tell', loop: 0, form: [
      { s: 'I', lead: [['trumpet', 0, 0.6]], bass: [['trombone', 12, 0.6, 's'], ['cellos', 0, 0.6, 's']], grid: [['timpani', 'r', 0.35], ['snare', 'x,,,x,,,x,,,x,,,', 0.4]], grow: true },
      { s: 'A', lead: [['trumpet', 0, 0.65], ['violins', 0, 0.4, 's']], bass: [['trombone', 12, 0.55, 's'], ['cellos', 0, 0.6, 's']], grid: [['snare', 'x.,,x.,,x.,,x.,,', 0.55], ['drum', 'x...x...x...x...', 0.45], ['horn', '.x.x.x.x', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.45]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.75, 's']], grid: [['timpani', 'o...f...o...f...', 0.45], ['cymbal', 'x...............', 0.25], ['snare', 'x.,,x.,,x.,,x.,,', 0.4]] },
    ] },
    roof: { score: 'tell', loop: 0, form: [
      { s: 'A', lead: [['violins', 0, 0.5], ['trumpet', 0, 0.55]], bass: [['trombone', 12, 0.55, 's']], grid: [['cymbal', 'x...............', 0.3], ['snare', 'x.,,x.,,x.,,x.,,', 0.5], ['glock', '1.5.1.5.', 0.35]] },
      { s: 'B', lead: [['flute', 12, 0.55], ['violins', 0, 0.7]], counter: [['horn', 0, 0.55]], bass: [['cellos', 0, 0.75, 's']], grid: [['harp', '1234543212345432', 0.4], ['triangle', '..x...x...x...x.', 0.4]] },
    ] },
    win: { score: 'morning', fresh: true, last: true, loop: 1, form: [
      { s: 'M', lead: [['flute', 0, 0.8]], counter: [['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456123456', 0.4]] },
      { s: 'N', lead: [['oboe', 0, 0.75], ['flute', 12, 0.4]], counter: [['cellos', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456123456', 0.4], ['horn', ',-----------', 0.3]], grow: true },
      { s: 'M', lead: [['violins', 0, 0.8], ['flute', 0, 0.35], ['glock', 12, 0.3]], counter: [['horn', 0, 0.6]], bass: [['cellos', 0, 0.7], ['trombone', 12, 0.35]], grid: [['harp', '123456123456', 0.4], ['timpani', 'o...........', 0.4], ['triangle', 'x...........', 0.4]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'tick';
    if (ball.vy < -6) return null;
    if (ball.x >= 18) return 'tick';
    if (ball.z >= 11.5) return 'march';
    if (ball.z >= 5) return 'wave';
    return ball.z >= -2.5 ? 'hammer' : 'roof';
  },
  sounds: {
    'float:belt': (s, t) => { for (let i = 0; i < 4; i++) clank(s, t + i * 0.11, 0.12, 340 + i * 30); },
    'float:screw': (s, t) => { for (let i = 0; i < 14; i++) clank(s, t + i * 0.16, 0.08, 260 * 2 ** (i / 14)); },
    'float:screwtop': (s, t) => { s.voice('glass', 1175, t, 1.2, 0.7); s.voice('glass', 1568, t + 0.12, 1.2, 0.6); },
    'float:domino': (s, t) => { for (let i = 0; i < 26; i++) s.burst(t + i * 0.085, 0.03, 0.3, 1800 + i * 90); s.voice('glass', 2093, t + 2.4, 1.5, 0.8); },
    'float:bridge': (s, t) => { s.tone(150, t, 1.3, 0.12, 'sawtooth', 80); for (let i = 0; i < 7; i++) clank(s, t + i * 0.2, 0.07, 520); boom(s, t + 1.45, 110, 0.35); },
    'float:wave': (s, t) => { for (let i = 0; i < 4; i++) s.burst(t + i * 0.55, 0.35, 0.16, 3200); },
    'float:helix': (s, t) => { for (let i = 0; i < 8; i++) s.voice('glass', 660 * 2 ** (-i / 9), t + i * 0.14, 0.5, 0.35); },
    'float:hammer': (s, t) => { for (let i = 0; i < 12; i++) clank(s, t + i * 0.14, 0.09, 180 + i * 14); s.burst(t + 1.7, 0.45, 0.2, 2600); },
    'float:strike': (s, t) => { boom(s, t, 90, 0.8); clank(s, t, 0.3, 420); s.voice('deep', 65, t, 2, 0.9); s.burst(t + 0.02, 1.4, 0.3, 7000); },
    'float:land': (s, t) => { boom(s, t, 130, 0.35); [784, 988, 1319].forEach((f, i) => s.voice('glass', f, t + 0.08 + i * 0.09, 0.9, 0.45)); },
    'float:goal': (s, t) => { [330, 415, 494, 659, 831, 988, 1319].forEach((f, i) => s.voice('harp', f, t + i * 0.11, 1.8, 0.7)); s.burst(t, 1.6, 0.12, 5000); },
    'tick:belt': (s, t) => s.tone(95, t, 0.05, 0.16, 'square', 70),
    'tick:metal': (s, t, v) => s.tone(900 + Math.min(v, 8) * 90, t, 0.04, 0.05, 'triangle'),
  },
  world: { air: ['wind'], space: 0.35 },
};
