// 箏と尺八。箏曲「六段の調」の出だしの形を記憶でなぞり、平調子(都節)で季節ごとに弾き方を変える(未照合)。
const main = `key: C
meter: 48
bpm: 66

[A.lead]
D5/24 D5/12 r/12 | A4/12 Bb4/12 D5/24 | Eb5/12 D5/12 Bb4/12 A4/12 | G4/24 r/12 D4/12 |
[A.bass]
D3/48 | G2/48 | A2/48 | D3/48 |
[A.chords]
Dsus4/48 | Gm/48 | Eb/48 | Dsus4/48 |

[B.lead]
G4/12 A4/12 Bb4/24 | A4/6 Bb4/6 A4/12 G4/12 Eb4/12 | D4/24 G4/12 A4/12 | D5/36 r/12 |
[B.bass]
G2/48 | Eb3/48 | D3/48 | D3/48 |
[B.chords]
Gm/48 | Eb/48 | Dsus4/48 | Dsus4/48 |

[C.lead]
D5/6 Eb5/6 D5/12 Bb4/6 A4/6 Bb4/12 | G5/24 Eb5/12 D5/12 | Bb4/6 D5/6 Eb5/6 D5/6 Bb4/12 A4/12 | G4/12 A4/12 D5/24 |
[C.bass]
D3/24 A2/24 | G2/24 Eb3/24 | Bb2/24 A2/24 | G2/24 D3/24 |
[C.chords]
Dsus4/48 | Gm/48 | Eb/48 | Gm/48 |

[D.lead]
A4/12 D5/12 Eb5/6 D5/6 Bb4/12 | A4/12 Bb4/6 A4/6 G4/12 A4/12 | D5/12 G5/12 A5/12 G5/6 Eb5/6 | D5/24 A4/12 D5/12 |
[D.bass]
D3/24 A2/24 | Eb3/24 D3/24 | G2/24 G3/24 | D3/24 A2/24 |
[D.chords]
Dsus4/48 | Eb/48 | Gm/48 | Dsus4/48 |

[E.lead]
r/12 A5/36 | G5/12 Eb5/12 D5/24 | r/24 Bb4/12 D5/12 | A4/48 |
[E.bass]
D3/48 | G2/48 | Bb2/48 | A2/48 |
[E.chords]
Dsus4/48 | Gm/48 | Eb/48 | Dsus4/48 |

[F.lead]
D5/36 D5/12 | G4/24 A4/24 | Bb4/12 A4/36 | D4/48 |
[F.bass]
D2/48 | A2/48 | G2/48 | D2/24 A2/24 |
[F.chords]
Dsus4/48 | Dsus4/48 | Gm/48 | Dsus4/48 |`;
const win = `key: C
meter: 48
bpm: 60

[W.lead]
D4/6 G4/6 A4/6 Bb4/6 D5/6 Eb5/6 G5/6 A5/6 | D5/48 |
[W.bass]
D3/48 | D2/48 |
[W.chords]
Dsus4/48 | Dsus4/48 |`;

const koto = (v = 0.9, o = 0) => ['koto', o, v];
const sec = (s, lead, bass, grid) => ({ s, lead, bass, ...(grid ? { grid } : {}) });
export default {
  score: { main, win },
  plan: {
    main: { form: [sec('A', [koto()], [koto(0.45)]), sec('A', [['shakuhachi', 0, 0.55]], [koto(0.5)], [['koto', '1.....3.', 0.25]])], vol: 1.7, loop: true },
    river: { score: 'main', vol: 1.7, form: [sec('B', [koto(0.75)], [koto(0.4)], [['koto', '1.3.2.3.', 0.28]]), sec('B', [['shakuhachi', 0, 0.55]], [koto(0.4)], [['koto', '1.3.2.3.', 0.3]])] },
    pine: { score: 'main', speed: 1.18, vol: 1.3, form: [sec('C', [koto(1)], [koto(0.7, -1)], [['koto', '12321232', 0.28]]), sec('C', [['shakuhachi', 0, 0.65]], [koto(0.7, -1)], [['koto', '12321232', 0.32], ['timpani', '1...1...', 0.25]])] },
    bridge: { score: 'main', speed: 1.1, vol: 1.6, form: [sec('D', [koto(0.95)], [['pizz', 0, 0.5]], [['koto', '.3.2.3.2', 0.22], ['wood', '1..1.1..', 0.14]])] },
    lake: { score: 'main', speed: 0.82, vol: 1.5, form: [sec('E', [['shakuhachi', 0, 0.75]], [koto(0.3)], [['koto', '1...3...', 0.18]])] },
    snow: { score: 'main', speed: 0.8, vol: 2, form: [sec('F', [koto(0.8)], [koto(0.4)]), sec('F', [['shakuhachi', -1, 0.6]], [koto(0.35)])] },
    win: { fresh: true, last: true, vol: 1.6, form: [sec('W', [koto(1), ['shakuhachi', 0, 0.45]], [koto(0.7)])] },
  },
  scene(mode, b, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play' || !b) return 'main';
    const p = b.z - b.x;
    if (b.x < -15.6) return 'snow';
    if (b.x < -5.4 && b.z > 37) return 'lake';
    if (p > 28 && b.x < 4) return 'bridge';
    if (b.z > 22) return 'pine';
    if (b.z > 10.6) return 'river';
    return 'main';
  },
  band: {
    koto: { short: { lo: 26, hi: 96, sec: 2.2, tap: 0.14, parts: [[1, 1, 1.6], [2, 0.65, 1], [3, 0.5, 0.7], [4, 0.3, 0.5], [5, 0.22, 0.35], [7, 0.1, 0.2]] }, seat: [-0.3, 0.55, 0.4], centre: 67 },
    shakuhachi: { long: { lo: 50, hi: 90, sec: 3, voices: 1, spread: 0, vib: 18, attack: 0.11, hiss: 0.14, amp: (k) => [0, 1, 0.22, 0.12, 0.05, 0.03][k] || 0 }, seat: [0.2, 0.5, 0.55], centre: 72 },
  },
  sounds: { goal: (s, t) => [62, 67, 69, 74, 81].forEach((m, i) => s.voice('koto', 440 * 2 ** ((m - 69) / 12), t + i * 0.11, 2, 0.5)) },
  world: { air: ['wind', 'birds'], space: 0.45 },
  bridge: false,
};
