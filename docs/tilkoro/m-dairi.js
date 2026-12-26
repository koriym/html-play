// 曲はすべて自作。古い合唱曲の引用はしていない(無伴奏の重なる声を手がかりにした)
export default {
  score: {
    main: `
key: C
meter: 48
bpm: 76

[A.lead]
D5/24 A5/24 | G5/12 F5/12 E5/24 | F5/12 G5/12 A5/24 | E5/36 r/12 |
[A.counter]
r/48 | D4/24 A4/24 | A4/12 B4/12 C5/24 | B4/12 A4/12 A4/24 |
[A.bass]
D3/48 | _/24 A2/24 | D3/24 A2/24 | A2/48 |
[A.chords]
Dm/48 | Am/48 | F/24 Dm/24 | Am/48 |

[B.lead]
A5/24 C6/24 | B5/12 A5/12 G5/24 | F5/12 E5/12 D5/12 E5/12 | D5/48 |
[B.counter]
C5/24 E5/24 | D5/24 B4/24 | A4/24 B4/24 | F#4/48 |
[B.bass]
F3/24 C3/24 | G3/24 E3/24 | D3/24 G2/24 | D3/48 |
[B.chords]
F/24 C/24 | G/24 Em/24 | Dm/24 G/24 | D/48 |

[C.lead]
G5/12 G5/12 A5/12 B5/12 | C6/24 B5/12 A5/12 | G5/12 E5/12 F5/12 G5/12 | A5/36 r/12 |
[C.counter]
B4/24 D5/24 | E5/24 D5/12 C5/12 | B4/24 C5/24 | C5/36 r/12 |
[C.bass]
G2/12 r/12 D3/12 r/12 | C3/12 r/12 G2/12 r/12 | E3/12 r/12 C3/12 r/12 | F3/12 r/12 C3/12 r/12 |
[C.chords]
G/48 | C/48 | Em/24 C/24 | F/48 |

[D.lead]
B5/12 D6/12 C6/12 B5/12 | A5/24 F5/24 | G5/12 A5/12 B5/12 C6/12 | B5/48 |
[D.counter]
D5/24 E5/24 | C5/24 A4/24 | B4/24 E5/24 | D5/48 |
[D.bass]
G2/12 r/12 A2/12 r/12 | F3/12 r/12 D3/12 r/12 | E3/12 r/12 C3/12 r/12 | G2/24 D3/24 |
[D.chords]
G/24 Am/24 | F/24 Dm/24 | Em/24 C/24 | G/48 |

[E.lead]
E5/6 r/6 E5/6 r/6 A5/24 | G5/12 A5/12 B5/24 | C6/12 B5/12 A5/12 G5/12 | E5/48 |
[E.counter]
C5/24 E5/24 | D5/24 G5/24 | E5/24 C5/24 | B4/48 |
[E.bass]
A2/24 A2/24 | G2/24 G2/24 | C3/24 F3/24 | E3/48 |
[E.chords]
Am/48 | G/48 | C/24 F/24 | Em/48 |

[F.lead]
A5/24 E6/24 | D6/12 C6/12 B5/24 | C6/12 A5/12 B5/12 G#5/12 | A5/48 |
[F.counter]
E5/24 A5/24 | A5/24 G5/24 | E5/24 E5/24 | C#5/48 |
[F.bass]
C3/24 A2/24 | D3/24 G2/24 | F3/24 E3/24 | A2/48 |
[F.chords]
C/24 Am/24 | Dm/24 G/24 | Am/24 E/24 | A/48 |

[G.lead]
C5/48 | _/24 B4/24 | D5/48 | _/24 C5/24 |
[G.counter]
A4/48 | G4/48 | A4/24 B4/24 | A4/48 |
[G.bass]
F2/48 | E3/48 | D3/48 | A2/48 |
[G.chords]
F/48 | Em/48 | Dm/48 | Am/48 |

[H.lead]
E5/24 F5/24 | G5/36 F5/12 | E5/24 D5/24 | E5/48 |
[H.counter]
C5/48 | C5/24 D5/24 | C5/24 B4/24 | C#5/48 |
[H.bass]
A2/48 | E3/24 D3/24 | G2/48 | A2/48 |
[H.chords]
Am/48 | C/24 Dm/24 | C/24 G/24 | A/48 |

[I.lead]
F#5/24 A5/24 | B5/24 D6/24 | C#6/12 B5/12 A5/12 B5/12 | A5/48 |
[I.counter]
D5/48 | D5/24 G5/24 | E5/24 D5/24 | E5/24 C#5/24 |
[I.bass]
D3/48 | G2/24 B2/24 | A2/24 E3/24 | A2/48 |
[I.chords]
D/48 | G/24 Bm/24 | A/24 Em/24 | A/48 |

[J.lead]
B5/24 D6/24 | E6/36 D6/12 | C#6/12 D6/12 E6/12 C#6/12 | D6/48 |
[J.counter]
G5/48 | G5/24 B5/24 | A5/24 A5/24 | F#5/48 |
[J.bass]
G2/48 | E3/48 | A2/48 | D3/48 |
[J.chords]
G/48 | Em7/48 | A7/48 | D/48 |
`,
    win: `
key: C
meter: 48
bpm: 66

[A.lead]
F#5/12 A5/12 D6/24 | [D6]/48 | _/48 |
[A.counter]
D5/24 F#5/24 | A5/48 | _/48 |
[A.bass]
D3/48 | [D3]/48 | _/48 |
[A.chords]
D/48 | D/48 | D/48 |
`,
  },
  plan: {
    // 朝の石切り場。声が一つずつ重なる
    main: {
      vol: 1.6,
      form: [
        { s: 'A', lead: [['choir', 0, 0.7]], counter: [['choir', 0, 0.55]], bass: [['basses', 0, 0.55]] },
        { s: 'B', lead: [['choir', 0, 0.75]], counter: [['choir', 0, 0.55]], bass: [['basses', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.25]] },
      ],
    },
    // そりを引く掛け声の拍
    sledge: {
      vol: 1.7, score: 'main', speed: 1.18,
      form: [
        { s: 'C', lead: [['choir', 0, 0.75]], counter: [['choir', 0, 0.5]], bass: [['basses', 0, 0.7, 's']], grid: [['tom', 'x...,.x.', 0.5]] },
        { s: 'D', lead: [['choir', 0, 0.75]], counter: [['choir', 0, 0.55]], bass: [['basses', 0, 0.7, 's']], grid: [['tom', 'x...,.x.', 0.5], ['wood', '..,...,.', 0.3]] },
      ],
    },
    // 工房。のみの刻み
    workshop: {
      vol: 1.6, score: 'main', speed: 1.08,
      form: [
        { s: 'E', lead: [['choir', 0, 0.75]], counter: [['choir', 0, 0.55]], bass: [['basses', 0, 0.65]], grid: [['wood', 'x..,x.,.', 0.4]] },
        { s: 'F', lead: [['choir', 0, 0.8]], counter: [['choir', 0, 0.55]], bass: [['basses', 0, 0.65]], grid: [['wood', 'x..,x.,.', 0.4], ['glock', '1...5...', 0.2]] },
      ],
    },
    // ろうそくの足場。ひそやかに
    scaffold: {
      vol: 1.6, score: 'main', speed: 0.95,
      form: [
        { s: 'G', lead: [['choir', 0, 0.55]], counter: [['choir', 0, 0.45]], bass: [['basses', 0, 0.5]], grid: [['harp', '13531353', 0.3]] },
        { s: 'H', lead: [['choir', 0, 0.6]], counter: [['choir', 0, 0.5]], bass: [['basses', 0, 0.55]], grid: [['harp', '13531353', 0.3], ['celesta', '....5...', 0.3, 12]] },
      ],
    },
    // 天井の色
    ceiling: {
      vol: 1.35, score: 'main', speed: 1.1,
      form: [
        { s: 'I', lead: [['choir', 0, 0.8]], counter: [['choir', 0, 0.6]], bass: [['basses', 0, 0.7]], grid: [['harp', '12345432', 0.35]] },
        { s: 'J', lead: [['choir', 0, 0.8], ['glock', 0, 0.25]], counter: [['choir', 0, 0.6]], bass: [['basses', 0, 0.7]], grid: [['harp', '12345432', 0.35], ['triangle', 'x.......', 0.3]] },
      ],
    },
    win: { vol: 1.35, fresh: true, last: true, form: [{ s: 'A', lead: [['choir', 0, 0.9], ['glock', 0, 0.45]], counter: [['choir', 0, 0.7]], bass: [['basses', 0, 0.8], ['timpani', 0, 0.6]], grid: [['harp', '12345678', 0.5], ['cymbal', 'x.......|........|........', 0.4]] }] },
  },
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const b = ball;
    if (b.y > 16 || (b.z < -24 && b.y > 12)) return 'ceiling';
    if (b.y > 9.6 && b.z < -6) return 'scaffold';
    if (b.x < 5 && b.z < 13.5 && b.y < 8) return 'workshop';
    return b.x < 17 ? 'sledge' : 'main';
  },
  band: {
    choir: { long: { lo: 52, hi: 90, sec: 3.6, voices: 7, spread: 15, vib: 11, attack: 0.16, hiss: 0.015, amp: (k, f) => (Math.exp(-((Math.log2(f / 750) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1200) / 0.4) ** 2)) + 0.14) / k }, seat: [-0.1, 0.45, 0.65], centre: 72 },
    basses: { long: { lo: 36, hi: 66, sec: 4, voices: 5, spread: 12, vib: 6, attack: 0.2, amp: (k, f) => (Math.exp(-((Math.log2(f / 400) / 0.8) ** 2)) + 0.3) / k }, seat: [0.15, 0.45, 0.55], centre: 48, low: 36 },
    tom: { drum: { sec: 0.45, noise: [0.12, 0.05, 0, 0.3], parts: [[0.25, 1, 0.35], [0.38, 0.4, 0.18]] }, seat: [-0.25, 0.3, 0.35] },
  },
  sounds: {
    goal: (s, t) => { [587, 740, 880, 1175, 1480].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 1.8, 0.8)); s.burst(t, 0.5, 0.2, 5000); },
    'clack:chisel': (s, t) => { s.tone(2100, t, 0.09, 0.22, 'triangle', 1500); s.tone(3150, t, 0.05, 0.1, 'sine'); s.burst(t, 0.06, 0.45, 6000); s.burst(t + 0.05, 0.3, 0.14, 1400); },
    'hit:station': (s, t, v) => s.tone(900, t, 0.08, Math.min(v / 9, 1) * 0.3, 'sine', 700),
    'hit:parlor': (s, t, v) => s.tone(900, t, 0.08, Math.min(v / 9, 1) * 0.3, 'sine', 700),
    timeup: (s, t) => [587, 440, 349, 294].forEach((f, i) => s.voice('glass', f, t + i * 0.28, 1.4, 0.7)),
  },
  world: { air: ['wind', 'birds'], space: 0.4 },
  bridge: { run: 'harp', hold: [['choir', 0.25]], roll: 'timpani', swell: 'swell' },
};
