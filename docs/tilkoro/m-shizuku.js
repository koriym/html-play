// 「一滴の水」の曲。しずくの三つの音（F# A D）が、場所ごとに姿を変えて巡る。曲はこの面のための自作
const P = (s, lead, bass, grid, o) => ({ s, lead, bass, grid, ...o });
const dawn = P('A', [['glock', 0, 0.55], ['celesta', -12, 0.4]], [['cellos', 12, 0.3]], [['harp', '1...3...', 0.3]]);
const moss = P('B', [['flute', 0, 0.75]], [['pizz', 0, 0.6]], [['harp', '12343212', 0.38]]);
const falls = P('C', [['violins', 0, 0.75], ['flute', 0, 0.25]], [['cellos', 0, 0.7]], [['harp', '13531353', 0.35], ['horn', 'x---x---', 0.32], ['timpani', 'x.......', 0.45]], { grow: true });
const town = P('D', [['clarinet', 0, 0.75]], [['pizz', 0, 0.75]], [['pizz', '..x...x.', 0.35, 12], ['wood', '....x..,', 0.35]]);
const sea = P('E', [['horn', -12, 0.65], ['violins', 0, 0.5]], [['cellos', 0, 0.65]], [['harp', '1.2.3.4.', 0.4], ['swell', 'x.......|........', 0.35]]);
const sky = P('F', [['celesta', 0, 0.7]], [['cellos', 12, 0.35]], [['glock', '....1..3', 0.2, 12], ['choir', 'x-------', 0.35]]);
const home = P('G', [['glock', 0, 0.55], ['violins', -12, 0.55]], [['cellos', 12, 0.45]], [['harp', '1.3.5.3.', 0.4], ['triangle', 'x.......|........', 0.35]]);
const only = (...form) => ({ score: 'main', form });

export default {
  band: {
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
  },
  score: {
    main: `
key: D
meter: 48
bpm: 92

[A.lead]
F#5/12 A5/12 D6/24 | r/24 C#6/12 A5/12 | B5/12 D6/12 F#6/24 | E6/36 r/12 |
F#5/12 A5/12 D6/24 | E6/12 D6/12 B5/24 | G5/12 B5/12 A5/12 E5/12 | F#5/48 |
[A.bass]
D2/48 | A2/48 | B2/48 | A2/48 | D2/48 | G2/48 | A2/48 | D2/48 |
[A.chords]
D/48 | A/48 | Bm/48 | A/48 | D/48 | Gmaj7/48 | A7/48 | D/48 |

[B.lead]
F#5/6 A5/6 D6/12 C#6/6 B5/6 A5/12 | B5/6 D6/6 G5/12 A5/6 B5/6 D6/12 | C#6/6 E6/6 A5/12 G5/6 F#5/6 E5/12 | F#5/6 E5/6 D5/12 A5/24 |
F#5/6 A5/6 D6/12 E6/6 F#6/6 D6/12 | B5/6 G5/6 E5/12 G5/6 B5/6 E6/12 | C#6/6 B5/6 A5/6 G5/6 E5/12 C#5/12 | D5/36 r/12 |
[B.bass]
D3/24 A2/24 | G2/24 D3/24 | A2/24 E3/24 | D3/24 A2/24 | D3/24 A2/24 | E3/24 B2/24 | A2/24 E3/24 | D3/24 D2/24 |
[B.chords]
D/48 | G/48 | A/48 | D/48 | D/48 | Em7/48 | A7/48 | D/48 |

[C.lead]
F#4/12 A4/12 D5/24 | A4/12 D5/12 F#5/24 | D5/12 F#5/12 A5/24 | B5/36 A5/12 |
G5/12 B5/12 E6/24 | F#6/24 D6/24 | E6/12 D6/12 C#6/12 B5/12 | A5/48 |
[C.bass]
B2/48 | F#2/48 | G2/48 | A2/48 | E2/48 | F#2/48 | G2/24 A2/24 | A2/48 |
[C.chords]
Bm/48 | F#m/48 | G/48 | A/48 | Em/48 | F#m/48 | G/24 A/24 | A/48 |

[D.lead]
B4/9 D5/3 F#5/12 E5/9 D5/3 B4/12 | G4/9 B4/3 D5/12 E5/12 D5/12 | A4/9 C#5/3 E5/12 G5/9 F#5/3 E5/12 | F#5/12 D5/12 B4/24 |
B4/9 D5/3 F#5/12 B5/9 A5/3 F#5/12 | G5/9 E5/3 B4/12 C#5/12 E5/12 | F#5/9 E5/3 C#5/12 A#4/12 C#5/12 | B4/36 r/12 |
[D.bass]
B2/12 r/12 F#2/12 r/12 | G2/12 r/12 D3/12 r/12 | A2/12 r/12 E3/12 r/12 | B2/12 r/12 F#2/12 r/12 |
B2/12 r/12 F#2/12 r/12 | E2/12 r/12 B2/12 r/12 | F#2/12 r/12 C#3/12 r/12 | B2/12 r/12 B1/12 r/12 |
[D.chords]
Bm/48 | G/48 | A/48 | Bm/48 | Bm/48 | Em/48 | F#7/48 | Bm/48 |

[E.lead]
D5/24 A5/24 | G5/36 F#5/12 | E5/24 B5/24 | A5/48 |
F#5/24 D6/24 | C#6/36 B5/12 | B5/12 A5/12 G5/12 E5/12 | A5/48 |
[E.bass]
D2/24 A2/24 | G2/24 D3/24 | E2/24 B2/24 | A2/48 | B2/24 F#2/24 | F#2/24 C#3/24 | G2/24 E2/24 | A2/48 |
[E.chords]
D/48 | G/48 | Em7/48 | Asus4/24 A/24 | Bm/48 | F#m/48 | G/24 Em/24 | A/48 |

[F.lead]
F#6/24 A6/24 | E6/48 | D6/24 F#6/24 | C#6/48 |
B5/12 D6/12 G6/24 | F#6/24 D6/24 | E6/24 B5/24 | C#6/48 |
[F.bass]
D2/48 | C#2/48 | B1/48 | A1/48 | G2/48 | F#2/48 | E2/48 | A2/48 |
[F.chords]
Dmaj7/48 | A/48 | Bm7/48 | F#m7/48 | Gmaj7/48 | D/48 | Em9/48 | A7/48 |

[G.lead]
F#5/12 A5/12 D6/24 | C#6/12 A5/12 E6/24 | F#6/12 D6/12 B5/24 | A5/36 r/12 |
G5/12 B5/12 D6/24 | F#5/12 A5/12 D6/24 | E5/12 A5/12 C#6/24 | D6/48 |
[G.bass]
D2/48 | A2/48 | B2/48 | F#2/48 | G2/48 | D2/48 | A2/48 | D2/48 |
[G.chords]
D/48 | A/48 | Bm/48 | F#m/48 | G/48 | D/48 | A7/48 | D/48 |
`,
    win: `
key: D
meter: 48
bpm: 84

[A.lead]
F#5/12 A5/12 D6/24 | [F#5 A5 D6 F#6]/48 |
[A.bass]
D3/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 |
`,
  },
  plan: {
    main: { form: [dawn, moss, falls, town, sea, sky, home] },
    dawn: only(dawn, P('G', [['celesta', 0, 0.4]], [['cellos', 12, 0.25]], [['harp', '1...3...', 0.25]])),
    moss: only(moss, P('G', [['oboe', -12, 0.55]], [['pizz', 0, 0.55]], [['harp', '12343212', 0.3]])),
    falls: only(falls, sea),
    town: only(town, P('B', [['oboe', -12, 0.55]], [['pizz', 0, 0.6]], [['wood', 'x..,x..,', 0.3]])),
    sea: only(sea, P('C', [['horn', -24, 0.55]], [['cellos', 0, 0.65]], [['harp', '13531353', 0.3]])),
    sky: only(sky, P('A', [['flute', 0, 0.35]], [['cellos', 12, 0.25]], [['choir', 'x-------', 0.3]])),
    home: only(home, dawn),
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.6], ['violins', -12, 0.6]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.4]] }] },
  },
  // 場所で曲を選ぶ。山頂は、雲から帰ってきたあとは帰りの曲にする
  scene(mode, ball, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    const { x, y, z } = ball;
    if (y > 22) return 'sky';
    if (y > 16 && x < 9 && z < 9) return want === 'sky' || want === 'home' ? 'home' : 'dawn';
    if (z > 34 || (x < 13 && y < 10)) return 'sea';
    if (y < 6 || (x < 14 && z > 22)) return 'town';
    if (x > 32 && z > 16) return 'falls';
    return y < 16 || x > 12 ? 'moss' : 'dawn';
  },
  // 効果音は水の音を中心に
  sounds: {
    splash: (s, t, v) => { s.burst(t, 0.35, Math.min(v / 12, 1) * 0.45, 1800); [1180, 1560, 2090].forEach((f, i) => s.tone(f, t + 0.05 + i * 0.07, 0.12, 0.12, 'sine', f * 1.5)); },
    ding: (s, t) => [1175, 1480, 1760].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 1.4, 0.7)),
    goal: (s, t) => [587, 740, 880, 1175, 1480].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.8, 0.8)),
    'hit:ice': (s, t, v) => s.tone(2100, t, 0.09, Math.min(v / 9, 1) * 0.2, 'sine', 1500),
  },
  world: { air: ['wind', 'birds'], space: 0.45 },
  bridge: { run: 'harp', hold: [['cellos', 0.2]], roll: 'harp', swell: 'swell' },
};
