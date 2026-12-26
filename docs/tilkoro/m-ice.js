// 氷の入り江の曲。冬の弦とチェンバロ、鈴、ガラスの響き。
export default {
  score: {
    // 灯台の桟橋: ゆったりした歌(自作)
    main: `
key: Eb
meter: 48
bpm: 56

[A.lead]
Bb4/12 G5/18 F5/6 Eb5/12 | F5/24 D5/12 Bb4/12 | C5/12 Ab5/18 G5/6 F5/12 | G5/36 r/12 |
Eb5/12 C6/18 Bb5/6 Ab5/12 | G5/12 Bb5/12 Eb5/24 | F5/12 Ab5/6 G5/6 F5/12 D5/12 | Eb5/48 |
[A.chords]
Eb/48 | Bb/48 | Ab/48 | Eb/48 |
Ab/48 | Eb/48 | Bb7/48 | Eb/48 |

[B.lead]
G5/24 Ab5/12 G5/12 | F5/24 C5/24 | Ab5/12 G5/12 F5/12 Eb5/12 | D5/36 r/12 |
Eb5/12 G5/12 C6/24 | Bb5/18 Ab5/6 G5/24 | Ab5/12 C5/12 D5/12 F5/12 | Eb5/48 |
[B.chords]
Cm/48 | Fm/48 | Ab/48 | Bb/48 |
Cm/48 | Gm/48 | Bb7/48 | Eb/48 |
`,
    // ペンギンの行進(自作)
    penguin: `
key: G
meter: 24
bpm: 104

[A.lead]
D5/6 B4/6 D5/6 G5/6 | E5/6 C5/6 E5/12 | C5/6 A4/6 C5/6 F#5/6 | G5/12 D5/6 r/6 |
D5/6 B4/6 D5/6 B5/6 | A5/6 G5/6 E5/12 | F#5/6 E5/6 D5/6 A4/6 | G4/12 r/12 |
[A.chords]
G/24 | C/24 | D7/24 | G/24 |
G/24 | C/24 | D7/24 | G/24 |

[B.lead]
E5/9 F#5/3 G5/6 E5/6 | D5/12 B4/12 | C5/9 D5/3 E5/6 C5/6 | B4/12 D5/12 |
E5/6 G5/6 B5/6 G5/6 | A5/6 F#5/6 D5/12 | C5/6 E5/6 D5/6 F#4/6 | G4/18 r/6 |
[B.chords]
Em/24 | G/24 | Am/24 | G/24 |
Em/24 | D/24 | Am7/12 D7/12 | G/24 |
`,
    // 流氷の海: ヴィヴァルディ「冬」第1楽章の、刻みが積み重なる出だしをもとにした編曲
    floe: `
key: Fm
meter: 48
bpm: 92

[A.lead]
r/48 | r/48 | G4/6 G4/6 G4/6 G4/6 G4/6 G4/6 G4/6 G4/6 | Ab4/6 Ab4/6 Ab4/6 Ab4/6 Ab4/6 Ab4/6 Ab4/6 Ab4/6 |
Db5/6 Db5/6 Db5/6 Db5/6 Db5/6 Db5/6 Db5/6 Db5/6 | C5/6 C5/6 C5/6 C5/6 C5/6 C5/6 C5/6 C5/6 | B4/6 B4/6 B4/6 B4/6 D5/6 D5/6 D5/6 D5/6 | C5/6 C5/6 E5/6 E5/6 G5/6 G5/6 C6/12 |
[A.counter]
r/48 | Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 | Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 Eb4/6 | F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 |
F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 | F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 F4/6 | F4/6 F4/6 F4/6 F4/6 G4/6 G4/6 G4/6 G4/6 | E4/6 E4/6 G4/6 G4/6 C5/6 C5/6 E5/12 |
[A.bass]
F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 | F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 F3/6 | Eb3/6 Eb3/6 Eb3/6 Eb3/6 Eb3/6 Eb3/6 Eb3/6 Eb3/6 | Db3/6 Db3/6 Db3/6 Db3/6 Db3/6 Db3/6 Db3/6 Db3/6 |
Bb2/6 Bb2/6 Bb2/6 Bb2/6 Bb2/6 Bb2/6 Bb2/6 Bb2/6 | Ab2/6 Ab2/6 Ab2/6 Ab2/6 Ab2/6 Ab2/6 Ab2/6 Ab2/6 | G2/6 G2/6 G2/6 G2/6 G2/6 G2/6 G2/6 G2/6 | C3/6 C3/6 C3/6 C3/6 C3/6 C3/6 C3/12 |
[A.chords]
Fm/48 | Fm7/48 | Eb/48 | Dbmaj7/48 |
Bbm7/48 | Fm/48 | G7/48 | C/48 |

[B.lead]
F5/3 G5/3 Ab5/3 G5/3 F5/12 C5/12 Ab4/12 | Bb5/3 C6/3 Db6/3 C6/3 Bb5/12 F5/12 Db5/12 | G5/3 Ab5/3 Bb5/3 Ab5/3 G5/12 E5/12 C5/12 | F5/6 Ab5/6 C6/12 Ab5/6 F5/6 C5/12 |
Ab5/12 G5/6 F5/6 Eb5/12 C5/12 | Db5/6 F5/6 Bb5/12 Ab5/12 F5/12 | E5/6 G5/6 Bb5/12 G5/12 E5/12 | F5/36 r/12 |
[B.chords]
Fm/48 | Bbm/48 | C7/48 | Fm/48 |
Ab/48 | Bbm/48 | C7/48 | Fm/48 |
`,
    // 氷の洞窟: ガラスとオルゴール(自作)
    cave: `
key: Dm
meter: 48
bpm: 60

[A.lead]
A5/24 F5/12 D5/12 | E5/36 A4/12 | Bb4/12 D5/12 F5/24 | E5/48 |
F5/24 A5/12 D6/12 | C6/36 A5/12 | Bb5/12 G5/12 E5/12 C#5/12 | D5/48 |
[A.chords]
Dm/48 | Am/48 | Bbmaj7/48 | A/48 |
Dm/48 | Fmaj7/48 | Gm6/24 A7/24 | Dm/48 |

[B.lead]
D5/18 E5/6 F5/24 | C5/18 D5/6 E5/24 | Bb4/18 C5/6 D5/12 G5/12 | E5/48 |
F5/12 G5/12 A5/24 | G5/12 A5/12 Bb5/24 | A5/12 F5/12 E5/12 C#5/12 | D5/48 |
[B.chords]
Bb/48 | C/48 | Gm/48 | A/48 |
F/48 | Gm/48 | Dm/24 A7/24 | Dm/48 |
`,
    // 帆船の氷原: スケートのワルツ(ワルトトイフェル風の自作)
    ship: `
key: A
meter: 36
bpm: 156

[A.lead]
E5/36 | _/24 C#5/12 | B4/36 | _/24 E4/12 |
F#5/36 | _/24 D5/12 | C#5/36 | _/36 |
G#5/36 | _/24 F#5/12 | E5/12 D5/12 B4/12 | G#4/24 B4/12 |
C#5/12 E5/12 A5/12 | C#6/24 B5/12 | A5/36 | _/24 r/12 |
[A.chords]
A/36 | A/36 | E7/36 | E7/36 |
Bm/36 | Bm7/36 | A/36 | A/36 |
E7/36 | E7/36 | E7/36 | E7/36 |
A/36 | E7/36 | A/36 | A/36 |

[B.lead]
C#5/12 D5/12 E5/12 | A5/24 E5/12 | F#5/12 E5/12 D5/12 | C#5/24 A4/12 |
D5/12 E5/12 F#5/12 | B5/24 F#5/12 | G#5/12 F#5/12 E5/12 | E5/36 |
C#5/12 D5/12 E5/12 | A5/24 C#6/12 | D6/12 C#6/12 B5/12 | F#5/36 |
E5/12 A5/12 C#6/12 | B5/24 G#5/12 | A5/36 | _/24 r/12 |
[B.chords]
A/36 | A/36 | D/36 | A/36 |
Bm/36 | Bm/36 | E7/36 | E7/36 |
A/36 | A/36 | D/36 | D/36 |
A/36 | E7/36 | A/36 | A/36 |
`,
    // 樋を滑りおりる: ヴィヴァルディ「冬」第3楽章の、低い持続音の上を走る音型をもとにした編曲
    slide: `
key: Fm
meter: 18
bpm8: 176

[A.lead]
C5/3 Db5/3 C5/3 Bb4/3 Ab4/3 G4/3 | Ab4/3 Bb4/3 C5/3 Db5/3 C5/3 Bb4/3 | C5/3 Db5/3 Eb5/3 F5/3 Eb5/3 Db5/3 | C5/3 Db5/3 C5/3 Bb4/3 Ab4/3 G4/3 |
F4/3 G4/3 Ab4/3 Bb4/3 C5/3 D5/3 | E5/3 F5/3 G5/3 F5/3 E5/3 D5/3 | E5/3 D5/3 C5/3 Bb4/3 Ab4/3 G4/3 | F4/6 Ab4/6 C5/6 |
[A.chords]
Fm/18 | Fm/18 | Fm/18 | Fm/18 |
Fm/18 | C7/18 | C7/18 | Fm/18 |

[B.lead]
F5/9 G5/3 Ab5/6 | G5/9 F5/3 Eb5/6 | Db5/9 Eb5/3 F5/6 | Eb5/9 Db5/3 C5/6 |
Bb4/3 C5/3 Db5/3 Eb5/3 F5/3 G5/3 | Ab5/3 G5/3 F5/3 Eb5/3 Db5/3 C5/3 | B4/3 D5/3 F5/3 Ab5/3 G5/3 F5/3 | E5/6 G5/6 C6/6 |
[B.chords]
Fm/18 | Eb/18 | Db/18 | Ab/18 |
Bbm/18 | Fm/18 | G7/18 | C/18 |
`,
    // 朝焼けの氷原(自作)
    dawn: `
key: G
meter: 48
bpm: 72

[A.lead]
D5/12 G5/24 A5/12 | B5/24 G5/24 | C6/12 B5/12 A5/12 G5/12 | A5/36 r/12 |
B5/12 D6/24 B5/12 | C6/12 A5/12 E5/24 | G5/12 B5/12 A5/12 F#5/12 | G5/48 |
[A.chords]
G/48 | Em/48 | C/48 | D/48 |
G/48 | Am/48 | G/24 D7/24 | G/48 |

[B.lead]
E5/12 G5/12 C6/24 | B5/18 A5/6 G5/24 | A5/12 C6/12 E6/24 | D6/36 B5/12 |
C6/12 B5/12 A5/12 E5/12 | D5/12 G5/12 B5/24 | A5/18 G5/6 F#5/12 A5/12 | G5/48 |
[B.chords]
C/48 | G/48 | Am/48 | Bm/48 |
C/48 | G/48 | D7/48 | G/48 |
`,
    win: `
key: G
meter: 48
bpm: 112

[A.lead]
D5/6 G5/6 B5/6 D6/6 B5/12 D6/12 | E6/18 D6/6 C6/12 E6/12 | D6/12 B5/12 A5/12 F#5/12 | G5/48 |
[A.chords]
G/48 | C/48 | G/24 D7/24 | G/48 |

[B.lead]
B5/24 D6/12 B5/12 | C6/24 A5/24 | B5/12 G5/12 A5/12 F#5/12 | G5/48 |
[B.chords]
G/48 | Am/48 | G/24 D7/24 | G/48 |
`,
    over: `
key: Dm
meter: 48
bpm: 60

[A.lead]
F5/24 E5/24 | D5/24 A4/24 | Bb4/24 C#5/24 | D5/48 |
[A.chords]
Dm/48 | Dm/48 | Gm/24 A7/24 | Dm/48 |
`,
  },
  plan: {
    main: { vol: 1.5, form: [
      { s: 'A', lead: [['violins', 0, 0.5]], grid: [['pizz', '12342342', 0.5], ['cellos', 'o-------', 0.4]] },
      { s: 'B', lead: [['flute', 0, 0.7]], grid: [['harpsichord', '1.3.2.3.', 0.35], ['cellos', 'o---f---', 0.45]] },
      { s: 'A', lead: [['glass', 0, 0.7], ['violins', -12, 0.3]], grid: [['pizz', '12342342', 0.45], ['cellos', 'o-------', 0.4], ['celesta', '....3...', 0.3, 12]] },
    ] },
    penguin: { vol: 1.6, form: [
      { s: 'A', lead: [['clarinet', 0, 0.65]], grid: [['pizz', 'o.x.f.x.', 0.6], ['triangle', '....x...', 0.4]] },
      { s: 'B', lead: [['bassoon', -24, 0.8]], grid: [['pizz', 'o.x.f.x.', 0.5], ['wood', 'x.x.x.xx', 0.35]] },
      { s: 'A', lead: [['box', 12, 0.55], ['flute', 0, 0.35]], grid: [['harpsichord', 'o.x.f.x.', 0.4], ['sleigh', ',.x.,.x.', 0.3]] },
      { s: 'B', lead: [['oboe', 0, 0.6]], grid: [['pizz', 'o.x.f.x.', 0.55], ['wood', 'x...x.x.', 0.35]] },
    ] },
    floe: { vol: 1.4, form: [
      { s: 'A', lead: [['violins', 0, 0.55, 's']], counter: [['violins', 0, 0.4, 's']], bass: [['cellos', 0, 0.55, 's']], grid: [['harpsichord', 'x...x...', 0.3]], grow: true },
      { s: 'B', lead: [['violins', 0, 0.7]], grid: [['cellos', 'o.o.o.o.', 0.5], ['harpsichord', 'x.x.x.x.', 0.35]] },
      { s: 'A', lead: [['harpsichord', 0, 0.55]], counter: [['violins', 0, 0.35, 's']], bass: [['cellos', 0, 0.55, 's']], grid: [['sleigh', 'x.,.x.,.', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['flute', 0, 0.35]], grid: [['cellos', 'o.o.f.o.', 0.5], ['harpsichord', '12341234', 0.35]] },
    ] },
    cave: { vol: 1.9, form: [
      { s: 'A', lead: [['glass', 0, 0.9]], grid: [['harp', '1.2.3.2.', 0.35], ['pad', 'o-------', 0.35]] },
      { s: 'B', lead: [['box', 0, 0.6]], grid: [['glass', 'x-------', 0.25, -12], ['pad', 'o-------', 0.35]] },
      { s: 'A', lead: [['celesta', 0, 0.7], ['glass', -12, 0.4]], grid: [['harp', '12343212', 0.3], ['pad', 'o-------', 0.35], ['triangle', 'x.......', 0.3]] },
    ] },
    ship: { vol: 1.15, form: [
      { s: 'A', lead: [['violins', 0, 0.65]], grid: [['cellos', 'o-.', 0.55], ['pizz', '.xx', 0.45], ['sleigh', ',,,', 0.2]] },
      { s: 'B', lead: [['flute', 0, 0.65], ['glock', 12, 0.2]], grid: [['cellos', 'o-.', 0.5], ['harp', '.xx', 0.45]] },
      { s: 'A', lead: [['horn', -12, 0.7], ['violins', 0, 0.3]], grid: [['cellos', 'o-.', 0.55], ['harp', '123', 0.4], ['triangle', 'x..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.65], ['flute', 0, 0.3]], grid: [['cellos', 'o-.', 0.55], ['pizz', '.xx', 0.45], ['sleigh', 'x,,', 0.25]] },
    ] },
    slide: { vol: 1.2, form: [
      { s: 'A', lead: [['violins', 0, 0.65, 's']], grid: [['cellos', 'o--', 0.55], ['harpsichord', 'x..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.65]], grid: [['cellos', 'o.o', 0.5], ['harpsichord', 'xxx', 0.3]] },
      { s: 'A', lead: [['flute', 12, 0.45], ['harpsichord', 0, 0.45]], grid: [['cellos', 'o--', 0.5], ['sleigh', 'x,,', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.6], ['oboe', 0, 0.35]], grid: [['cellos', 'o.o', 0.5], ['pizz', '123', 0.4], ['sleigh', 'x.,', 0.3]] },
    ] },
    dawn: { vol: 1.3, form: [
      { s: 'A', lead: [['horn', -12, 0.75]], grid: [['harp', '12345432', 0.4], ['cellos', 'o-------', 0.45]] },
      { s: 'B', lead: [['violins', 0, 0.65]], grid: [['harp', '1.3.5.3.', 0.4], ['cellos', 'o---f---', 0.45], ['sleigh', '....,...', 0.25]] },
      { s: 'A', lead: [['flute', 0, 0.6], ['glock', 0, 0.3]], grid: [['pad', 'x-------', 0.3], ['harp', '12345432', 0.35], ['cellos', 'o-------', 0.4]] },
    ] },
    win: { fresh: true, last: true, vol: 1.2, form: [
      { s: 'A', lead: [['glock', 0, 0.6], ['violins', 0, 0.7]], grid: [['horn', 'x---x---', 0.4], ['sleigh', 'x.x.x.x.', 0.35]] },
      { s: 'A', lead: [['trumpet', -12, 0.6], ['flute', 0, 0.4]], grid: [['harp', '12345432', 0.4], ['cellos', 'o---o---', 0.45], ['triangle', 'x...x...', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4], ['cellos', 'o-------', 0.4]] },
      { s: 'B', lead: [['flute', 0, 0.55], ['celesta', 0, 0.35]], grid: [['pad', 'x-------', 0.3], ['cellos', 'o-------', 0.4]] },
    ] },
    over: { fresh: true, last: true, vol: 1.6, form: [
      { s: 'A', lead: [['glass', 0, 0.8]], grid: [['pad', 'x-------', 0.35]] },
      { s: 'A', lead: [['box', 0, 0.55]], grid: [['pad', 'o-------', 0.35]] },
      { s: 'A', lead: [['cellos', -24, 0.7]], grid: [['harp', '1.......', 0.35], ['pad', 'x-------', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z >= 22.5) return x >= 17 ? 'ship' : x >= 7.5 ? 'slide' : 'dawn';
    if (x >= 19 && z >= 13) return z >= 20 ? 'ship' : 'cave';
    if (z >= 7) return x >= 15 ? 'floe' : 'penguin';
    return x >= 9 ? 'penguin' : 'main';
  },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.4, 0.3], centre: 62 },
    // グラスハーモニカ。ゆっくり立ち上がる澄んだ音
    glass: { long: { lo: 48, hi: 96, sec: 4, voices: 3, spread: 6, vib: 5, attack: 0.16, amp: (k) => [0, 1, 0.08, 0.16, 0, 0.05][k] || 0 }, seat: [-0.2, 0.45, 0.65], centre: 74 },
    pad: { long: { lo: 36, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.35, 0.55], centre: 55 },
  },
  world: { air: ['wind', 'sea'], space: 0.4 },
  sounds: {
    hit: (s, t, v) => s.burst(t, 0.1, Math.min(v / 9, 1) * 0.4, 500),
    'hit:ice': (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(1900, t, 0.09, g * 0.2, 'sine', 2300); s.tone(140, t, 0.1, g * 0.35, 'sine', 70); },
    'hit:snow': (s, t, v) => s.burst(t, 0.16, Math.min(v / 9, 1) * 0.5, 900),
    clack: (s, t) => { s.tone(880, t, 0.06, 0.2, 'triangle', 620); s.burst(t, 0.04, 0.2, 2500); },
    hop: (s, t) => { s.burst(t, 0.12, 0.3, 1400); s.tone(420, t, 0.14, 0.12, 'sine', 760); },
    bump: (s, t) => { s.tone(620, t, 0.09, 0.25, 'square', 980); s.tone(900, t + 0.1, 0.14, 0.2, 'square', 520); },
    crumble: (s, t) => { s.burst(t, 0.3, 0.45, 2600); [1500, 1100, 760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.07, 0.12, 'triangle', f * 0.7)); },
    splash: (s, t) => { s.burst(t, 0.6, 0.55, 1100); s.tone(220, t, 0.3, 0.2, 'sine', 60); },
    fall: (s, t) => { s.tone(900, t, 0.8, 0.2, 'sine', 160); s.burst(t + 0.75, 0.5, 0.45, 900); },
    check: (s, t) => [784, 988, 1175, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.8)),
    tick: (s, t) => s.voice('box', 1568, t, 0.25, 0.7),
    goal: (s, t) => [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => s.voice('box', f, t + i * 0.09, 1.4, 0.9)),
    timeup: (s, t) => [587, 440, 349, 294].forEach((f, i) => s.voice('glass', f, t + i * 0.22, 1, 0.9)),
  },
};
