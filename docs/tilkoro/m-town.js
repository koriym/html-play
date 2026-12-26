// 街角の一日の曲。旋律はすべてこの面のために作ったもの
const C4 = [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9, 523.3, 587.3, 659.3, 698.5, 784];

export default {
  score: {
    // パン屋の朝
    main: `
key: C
meter: 48
bpm: 108

[A.lead]
G5/12 E5/6 F5/6 G5/12 C6/12 | B5/12 G5/12 A5/24 | A5/12 F5/6 G5/6 A5/12 D6/12 | C6/12 B5/12 G5/24 |
G5/12 E5/6 F5/6 G5/12 E6/12 | D6/12 C6/12 A5/24 | F5/12 A5/12 G5/12 B5/12 | C6/36 r/12 |
[A.bass]
C3/24 G3/24 | G2/24 D3/24 | D3/24 A2/24 | G2/24 D3/24 |
C3/24 E3/24 | F3/24 C3/24 | D3/24 G2/24 | C3/24 G2/24 |
[A.chords]
C/48 | G/24 Am/24 | Dm/48 | G7/48 | C/48 | F/48 | Dm7/24 G7/24 | C/48 |

[B.lead]
E6/18 D6/6 C6/24 | A5/12 C6/12 E6/24 | F6/18 E6/6 D6/24 | B5/12 D6/12 G5/24 |
E6/18 D6/6 C6/12 E6/12 | F6/12 A5/12 C6/24 | D6/12 C6/12 B5/12 A5/12 | G5/24 B5/12 D6/12 |
[B.bass]
A2/24 E3/24 | F3/24 C3/24 | D3/24 A2/24 | G2/24 D3/24 |
C3/24 G3/24 | F2/24 C3/24 | D3/24 A2/24 | G2/24 B2/24 |
[B.chords]
Am/48 | F/48 | Dm/48 | G/48 | C/48 | F/48 | D7/48 | G7/48 |
`,
    // 花屋の日よけと本屋の棚
    flower: `
key: G
meter: 24
bpm: 92

[A.lead]
B5/6 D6/6 G6/12 | F#6/6 E6/6 D6/12 | E6/6 C6/6 A5/12 | B5/18 r/6 |
B5/6 D6/6 G6/12 | A6/6 G6/6 E6/12 | D6/6 B5/6 C6/6 A5/6 | G5/18 r/6 |
[A.bass]
G2/12 D3/12 | D3/12 A2/12 | C3/12 A2/12 | G2/12 D3/12 |
G2/12 B2/12 | C3/12 E3/12 | D3/12 D2/12 | G2/24 |
[A.chords]
G/24 | D/24 | Am/24 | G/24 | G/24 | C/24 | D7/24 | G/24 |

[B.lead]
G5/12 B5/6 G5/6 | E5/12 G5/12 | A5/12 C6/6 A5/6 | F#5/12 A5/12 |
G5/12 B5/6 D6/6 | E6/12 C6/12 | A5/6 B5/6 C6/6 F#5/6 | G5/12 D6/12 |
[B.bass]
E3/12 B2/12 | C3/12 G2/12 | A2/12 E3/12 | D3/12 A2/12 |
E3/12 B2/12 | C3/12 G2/12 | D3/12 A2/12 | G2/12 D3/12 |
[B.chords]
Em/24 | C/24 | Am/24 | D/24 | Em/24 | C/24 | D7/24 | G/24 |
`,
    // 仕立屋の踏み板ワルツ
    sew: `
key: Dm
meter: 36
bpm: 132

[A.lead]
A5/24 D6/12 | C#6/12 D6/12 E6/12 | F6/24 D6/12 | A5/36 |
Bb5/24 D6/12 | A5/24 F5/12 | G5/12 A5/12 C#6/12 | D6/24 r/12 |
[A.bass]
D3/36 | A2/36 | D3/36 | F3/36 | G2/36 | D3/36 | A2/36 | D3/36 |
[A.chords]
Dm/36 | A7/36 | Dm/36 | Dm/36 | Gm/36 | Dm/36 | A7/36 | Dm/36 |

[B.lead]
C6/12 A5/12 F5/12 | E5/12 G5/12 C6/12 | D6/24 C6/12 | A5/36 |
D6/12 Bb5/12 G5/12 | C6/12 A5/12 F5/12 | E5/12 G5/12 Bb5/12 | A5/24 C#6/12 |
[B.bass]
F3/36 | C3/36 | Bb2/36 | F3/36 | G2/36 | F3/36 | C3/36 | A2/36 |
[B.chords]
F/36 | C7/36 | Bb/36 | F/36 | Gm/36 | F/36 | C7/36 | A7/36 |
`,
    // 音楽教室
    piano: `
key: C
meter: 48
bpm: 100

[A.lead]
C5/6 D5/6 E5/6 F5/6 G5/12 E5/12 | A5/12 F5/12 G5/24 | F5/6 E5/6 D5/6 C5/6 D5/12 F5/12 | E5/12 C5/12 D5/24 |
C5/6 D5/6 E5/6 F5/6 G5/12 C6/12 | B5/12 A5/12 G5/24 | A5/6 G5/6 F5/6 E5/6 D5/12 B4/12 | C5/36 r/12 |
[A.bass]
C3/24 E3/24 | F3/24 C3/24 | D3/24 G2/24 | C3/24 G2/24 |
C3/24 E3/24 | G3/24 E3/24 | F3/24 G2/24 | C3/48 |
[A.chords]
C/48 | F/24 C/24 | Dm/48 | C/24 G/24 | C/48 | G/24 Em/24 | F/24 G7/24 | C/48 |

[B.lead]
E6/12 C6/12 A5/24 | D6/12 B5/12 G5/24 | C6/12 A5/12 F5/12 A5/12 | B5/48 |
E6/12 C6/12 A5/12 C6/12 | F6/12 D6/12 B5/24 | C6/12 E6/12 D6/12 B5/12 | C6/48 |
[B.bass]
A2/24 E3/24 | G2/24 D3/24 | F2/24 C3/24 | G2/24 D3/24 |
A2/24 E3/24 | D3/24 G2/24 | C3/24 G2/24 | C3/48 |
[B.chords]
Am/48 | G/48 | F/48 | G/48 | Am/48 | Dm/24 G/24 | C/24 G7/24 | C/48 |
`,
    // 夕立と子ども部屋
    rain: `
key: Am
meter: 48
bpm: 92

[A.lead]
E6/12 C6/12 A5/12 C6/12 | B5/24 E5/24 | F5/12 A5/12 D6/12 C6/12 | B5/48 |
C6/12 E6/12 A6/12 E6/12 | F6/24 D6/24 | E6/12 D6/12 B5/12 G#5/12 | A5/36 r/12 |
[A.bass]
A2/48 | E3/48 | D3/48 | E3/48 | A2/48 | D3/48 | E3/48 | A2/48 |
[A.chords]
Am/48 | Em/48 | Dm/48 | E/48 | Am/48 | Dm/48 | E7/48 | Am/48 |

[B.lead]
A5/24 C6/12 F6/12 | E6/24 C6/24 | D6/12 B5/12 G5/12 B5/12 | C6/36 r/12 |
A5/12 C6/12 F6/24 | E6/12 C6/12 A5/24 | B5/12 D6/12 F6/12 D6/12 | E6/48 |
[B.bass]
F2/48 | C3/48 | G2/48 | C3/48 | F2/48 | A2/48 | B2/48 | E3/48 |
[B.chords]
F/48 | C/48 | G/48 | C/48 | F/48 | Am/48 | Bdim/48 | E7/48 |
`,
    // 屋根裏の編みもの
    attic: `
key: F
meter: 36
bpm: 84

[A.lead]
A5/24 C6/12 | Bb5/24 G5/12 | A5/12 G5/12 F5/12 | G5/36 |
A5/24 F6/12 | E6/24 C6/12 | D6/12 Bb5/12 E5/12 | F5/36 |
[A.bass]
F3/36 | C3/36 | F3/36 | C3/36 | F3/36 | A2/36 | C3/36 | F2/36 |
[A.chords]
F/36 | C7/36 | F/36 | C/36 | F/36 | Am/36 | C7/36 | F/36 |

[B.lead]
D6/24 F6/12 | C6/24 A5/12 | Bb5/12 D6/12 C6/12 | A5/36 |
G5/24 Bb5/12 | A5/24 D6/12 | C6/12 Bb5/12 G5/12 | C6/36 |
[B.bass]
Bb2/36 | F3/36 | G2/36 | F3/36 | G2/36 | D3/36 | C3/36 | C3/36 |
[B.chords]
Bb/36 | F/36 | Gm/36 | F/36 | Gm/36 | Dm/36 | C7/36 | C7/36 |
`,
    // 屋上の夜
    roof: `
key: D
meter: 48
bpm: 96

[A.lead]
F#5/24 A5/12 D6/12 | C#6/36 A5/12 | B5/24 G5/12 B5/12 | A5/48 |
F#5/24 A5/12 F#6/12 | E6/36 C#6/12 | D6/12 B5/12 G5/12 C#6/12 | D6/48 |
[A.bass]
D3/24 A2/24 | A2/24 E3/24 | G2/24 D3/24 | D3/24 A2/24 |
D3/24 F#3/24 | A2/24 E3/24 | G2/24 A2/24 | D3/48 |
[A.chords]
D/48 | A/48 | G/48 | D/48 | D/48 | A/48 | G/24 A7/24 | D/48 |

[B.lead]
B5/12 D6/12 G6/24 | F#6/12 E6/12 D6/24 | E6/12 C#6/12 A5/12 C#6/12 | D6/36 r/12 |
B5/12 D6/12 G6/12 B6/12 | A6/24 F#6/24 | G6/12 E6/12 C#6/12 E6/12 | A5/24 C#6/12 E6/12 |
[B.bass]
G2/24 D3/24 | D3/24 A2/24 | A2/24 E3/24 | D3/24 A2/24 |
G2/24 D3/24 | F#2/24 C#3/24 | E3/24 B2/24 | A2/48 |
[B.chords]
G/48 | D/48 | A/48 | D/48 | G/48 | F#m/48 | Em/48 | A7/48 |
`,
    win: `
key: D
meter: 48
bpm: 112

[A.lead]
D5/6 F#5/6 A5/6 D6/6 F#6/24 | G6/12 F#6/12 E6/12 C#6/12 | D6/12 A5/12 F#5/12 A5/12 | [F#5 A5 D6]/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D3/24 A2/24 | D2/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`,
    over: `
key: Dm
meter: 48
bpm: 76

[A.lead]
A5/24 F5/24 | G5/24 E5/24 | F5/12 E5/12 D5/24 | [D5 F5]/48 |
[A.bass]
D3/48 | A2/48 | A2/48 | D2/48 |
[A.chords]
Dm/48 | A7/48 | Dm/24 A7/24 | Dm/48 |
`,
  },
  plan: {
    main: { vol: 0.9, form: [
      { s: 'A', lead: [['clarinet', -12, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['pizz', ',.x.,.x.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.4], ['triangle', '....x...', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 0, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['pizz', ',.x.,.x.', 0.3], ['wood', 'x.,.x.,.', 0.3]] },
    ] },
    flower: { score: 'flower', vol: 0.9, form: [
      { s: 'A', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '..x...x.', 0.3]] },
      { s: 'B', lead: [['oboe', -12, 0.65]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.4]] },
      { s: 'A', lead: [['violins', -12, 0.7], ['glock', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4], ['triangle', '....x...', 0.35]] },
      { s: 'B', lead: [['clarinet', -12, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '..x...x.', 0.3]] },
    ] },
    sew: { score: 'sew', vol: 0.9, form: [
      { s: 'A', lead: [['oboe', -12, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '..x.x.', 0.35], ['wood', 'x,,,,,', 0.4]] },
      { s: 'B', lead: [['violins', 0, 0.75]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.', 0.4], ['wood', 'x,,,,,', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.8]], grid: [['horn', '..,.,.', 0.3], ['triangle', '..x.x.', 0.3]] },
      { s: 'B', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '..x.x.', 0.35]] },
    ] },
    piano: { score: 'piano', vol: 0.9, form: [
      { s: 'A', lead: [['celesta', 0, 0.8]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x...,...', 0.35]] },
      { s: 'B', lead: [['celesta', 0, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.6], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    rain: { score: 'rain', vol: 0.9, form: [
      { s: 'A', lead: [['celesta', 0, 0.75]], bass: [['cellos', 0, 0.5]], grid: [['pizz', '13531353', 0.28]] },
      { s: 'B', lead: [['clarinet', -12, 0.75]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.35], ['box', '.5.3.5.3', 0.2]] },
      { s: 'A', lead: [['violins', -12, 0.65]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '13531353', 0.28]] },
    ] },
    attic: { score: 'attic', vol: 0.9, form: [
      { s: 'A', lead: [['box', 0, 0.9]], grid: [['harp', '1.3.5.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35]] },
      { s: 'A', lead: [['box', 0, 0.7], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['harp', '1.3.5.', 0.3]] },
    ] },
    roof: { score: 'roof', vol: 0.9, form: [
      { s: 'A', lead: [['horn', -24, 0.7], ['celesta', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'B', lead: [['violins', -12, 0.75]], bass: [['cellos', 0, 0.65]], grid: [['harp', '1.3.5.3.', 0.4], ['triangle', 'x.......', 0.35]] },
      { s: 'A', lead: [['violins', -12, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['pizz', '..x...x.', 0.3]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['glock', 0, 0.5], ['violins', 0, 0.8]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.4], ['triangle', 'x...x...', 0.4]] }] },
    over: { score: 'over', fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play' && mode !== 'pause') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 16) return 'roof';
    if (ball.y > 11) return 'attic';
    if (ball.x < -3 && ball.z < 2.9) return 'rain';
    if (ball.x < 3.2 && ball.z <= 10.5) return 'piano';
    if (ball.x < 10.5 && ball.z < 18) return 'sew';
    if (ball.x < 22.5) return 'flower';
    return 'main';
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
  bridge: { run: 'pizz', hold: [['pizz', 0.3]] },
  sounds: {
    // v は踏んだ鍵盤の番号 0..11
    tick(s, t, v) { if (v === undefined) return void s.tone(1040, t, 0.05, 0.2, 'square'); const f = C4[v]; s.tone(f, t, 0.9, 0.3, 'triangle'); s.tone(f * 2, t, 0.4, 0.08, 'sine'); s.tone(f * 3, t, 0.15, 0.04, 'sine'); },
    // 店の扉の鈴
    check(s, t) { [1568, 2093, 1976].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.7, 0.18)); },
    // 昇降機の滑車
    ride(s, t) { for (let i = 0; i < 8; i++) { s.burst(t + i * 0.16, 0.05, 0.22, 2200); s.tone(180 + i * 14, t + i * 0.16, 0.08, 0.12, 'triangle', 120); } },
    ding(s, t) { s.voice('glass', 1319, t, 1.2, 0.35); },
    // 皿とグラス
    goal(s, t) { [1175, 1480, 1760, 2349].forEach((f, i) => s.voice('glass', f, t + i * 0.11, 1.6, 0.22)); s.burst(t, 0.06, 0.25, 6000); },
    // 柱時計
    timeup(s, t) { [0, 0.55, 1.1].forEach((d) => { s.tone(330, t + d, 0.9, 0.35, 'sine', 327); s.tone(788, t + d, 0.5, 0.12, 'sine'); }); },
  },
};
