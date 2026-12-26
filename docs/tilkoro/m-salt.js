// 塩の湖の曲。水面のガラスの響きから、汽車、サボテンの島、夕焼け、夜の星へと楽器と調が移る。
// 夕焼けはイングランドの古い歌「君が瞳で乾杯を」(Drink to Me Only)、夜は「モーツァルトの子守歌」(B.フリース)。どちらも記憶・未照合。ほかは自作。
export default {
  score: {
    // 朝もやの湖(自作)
    main: `
key: F
meter: 48
bpm: 60

[A.lead]
C5/24 A5/24 | G5/36 F5/12 | E5/24 G5/12 C6/12 | A5/48 |
D5/24 Bb5/24 | A5/36 G5/12 | F5/12 E5/12 D5/12 E5/12 | F5/48 |
[A.chords]
Fmaj7/48 | Gm7/48 | Cadd9/48 | Fmaj7/48 |
Bbmaj7/48 | Am7/48 | Gm7/24 C7/24 | F/48 |

[B.lead]
A5/12 C6/12 E6/24 | D6/36 A5/12 | Bb5/12 D6/12 F6/24 | E6/48 |
C6/24 A5/24 | Bb5/24 G5/24 | A5/12 F5/12 G5/12 E5/12 | F5/36 r/12 |
[B.chords]
Am7/48 | Dm7/48 | Bbmaj7/48 | C/48 |
Fmaj7/48 | Gm7/48 | Dm7/24 C7/24 | F/48 |
`,
    // 塩の六角もよう(自作)。弾む歩き
    hex: `
key: C
meter: 48
bpm: 96

[A.lead]
E5/12 G5/6 E5/6 C5/12 G4/12 | A4/12 C5/6 E5/6 D5/24 | E5/12 G5/6 A5/6 C6/12 G5/12 | E5/12 D5/12 r/24 |
F5/12 A5/6 F5/6 D5/12 A4/12 | G4/12 B4/6 D5/6 F5/24 | E5/12 C5/6 D5/6 E5/12 G5/12 | C5/24 r/24 |
[A.chords]
C/48 | F/24 G/24 | C/48 | Am/24 G/24 |
Dm/48 | G7/48 | C/24 Em/24 | C/48 |

[B.lead]
C6/18 B5/6 A5/12 E5/12 | G5/18 F5/6 E5/24 | A5/12 G5/12 F5/12 A5/12 | G5/36 r/12 |
E5/6 F5/6 G5/12 C6/12 E6/12 | D6/12 B5/12 G5/24 | A5/12 F5/12 E5/12 D5/12 | C5/36 r/12 |
[B.chords]
Am/48 | C/48 | F/48 | G/48 |
C/48 | G/48 | F/24 G/24 | C/48 |
`,
    // 砂に眠る列車(自作)。線路の継ぎ目のように刻む
    train: `
key: Dm
meter: 48
bpm: 92

[A.lead]
D4/12 F4/12 A4/18 G4/6 | F4/12 E4/12 D4/24 | G4/12 Bb4/12 D5/18 C5/6 | A4/48 |
F4/12 A4/12 C5/18 Bb4/6 | A4/12 G4/12 F4/24 | E4/12 G4/12 C#5/12 E5/12 | D5/36 r/12 |
[A.chords]
Dm/48 | Dm/48 | Gm/48 | Dm/48 |
F/48 | Bb/24 F/24 | A7/48 | Dm/48 |

[B.lead]
A4/6 D5/6 F5/24 E5/12 | D5/12 Bb4/12 F4/24 | C5/6 E5/6 G5/24 F5/12 | E5/12 C5/12 A4/24 |
Bb4/12 D5/12 G5/18 F5/6 | E5/12 D5/12 C#5/12 A4/12 | D5/12 F5/12 E5/12 C#5/12 | D5/36 r/12 |
[B.chords]
Dm/48 | Bb/48 | C/48 | Am/48 |
Gm/48 | A7/48 | Dm/24 A7/24 | Dm/48 |
`,
    // サボテンの島(自作)。高いところの明るいはずみ
    cactus: `
key: G
meter: 48
bpm: 104

[A.lead]
D5/12 G5/12 B5/6 A5/6 G5/12 | E5/18 G5/6 D5/24 | C5/12 E5/12 A5/6 G5/6 F#5/12 | G5/36 r/12 |
B5/12 D6/12 B5/6 G5/6 E5/12 | C6/18 B5/6 A5/24 | F#5/12 A5/12 D5/6 E5/6 F#5/12 | G5/36 r/12 |
[A.chords]
G/48 | C/24 G/24 | Am/24 D7/24 | G/48 |
Em/48 | C/24 Am/24 | D7/48 | G/48 |

[B.lead]
E5/6 F#5/6 G5/12 B5/24 | A5/12 F#5/12 D5/24 | C5/6 D5/6 E5/12 G5/24 | F#5/36 r/12 |
E5/12 G5/12 C6/18 B5/6 | A5/12 G5/12 F#5/12 A5/12 | B5/12 G5/12 A5/12 F#5/12 | G5/36 r/12 |
[B.chords]
Em/48 | D/48 | C/48 | D/48 |
C/48 | D/48 | G/24 D7/24 | G/48 |
`,
    // 夕焼けの鏡。「新世界より」第2楽章の主題(記憶・未照合)
    sunset: `
key: C
meter: 36
bpm8: 96

[A.lead]
E5/12 E5/6 E5/12 F5/6 | G5/12 G5/6 F5/6 E5/6 D5/6 | E5/6 F5/6 G5/6 C5/12 F5/6 | E5/12 D5/6 C5/18 |
E5/12 E5/6 E5/12 F5/6 | G5/12 G5/6 F5/6 E5/6 D5/6 | E5/6 F5/6 G5/6 C5/12 F5/6 | E5/12 D5/6 C5/18 |
[A.chords]
C/36 | C/18 G7/18 | C/18 F/18 | G7/18 C/18 |
Am/36 | C/18 G/18 | Am/18 Dm7/18 | G7/18 C/18 |

[B.lead]
G5/12 E5/6 G5/12 C6/6 | G5/12 G5/6 A5/12 G5/6 | G5/12 E5/6 G5/12 C6/6 | A5/6 G5/6 F5/6 E5/6 D5/12 |
E5/12 E5/6 E5/12 F5/6 | G5/12 G5/6 F5/6 E5/6 D5/6 | E5/6 F5/6 G5/6 C5/12 F5/6 | E5/12 D5/6 C5/18 |
[B.chords]
C/36 | C/18 F/18 | C/36 | F/18 G7/18 |
C/36 | C/18 G7/18 | C/18 F/18 | G7/18 C/18 |
`,
    night: `
key: D
meter: 36
bpm8: 108

[A.lead]
A5/6 F#5/6 F#5/6 G5/6 E5/6 E5/6 | D5/6 E5/6 F#5/6 G5/6 A5/6 A5/6 | A5/6 F#5/6 F#5/6 G5/6 E5/6 E5/6 | D5/6 F#5/6 A5/6 D5/18 |
B5/6 G5/6 G5/6 G5/6 B5/6 B5/6 | A5/6 F#5/6 F#5/6 F#5/6 A5/6 A5/6 | G5/6 E5/6 E5/6 E5/6 F#5/6 G5/6 | F#5/18 A5/18 |
A5/6 F#5/6 F#5/6 G5/6 E5/6 E5/6 | D5/6 F#5/6 A5/6 D5/18 |
[A.chords]
D/18 A7/18 | D/18 A7/18 | D/18 A7/18 | D/18 D/18 |
G/36 | D/36 | A7/36 | D/36 |
D/18 A7/18 | A7/18 D/18 |
`,
    // 流れ星に乗って天の川へ(自作)
    star: `
key: A
meter: 48
bpm: 84

[A.lead]
E5/12 A5/12 C#6/24 | B5/18 A5/6 G#5/24 | A5/12 C#6/12 E6/24 | D6/48 |
C#6/12 E6/12 A6/24 | G#6/18 E6/6 C#6/24 | D6/12 F#6/12 E6/12 B5/12 | A5/48 |
[A.chords]
A/48 | E/48 | F#m/48 | D/48 |
A/48 | C#m/48 | Bm7/24 E7/24 | A/48 |

[B.lead]
F#5/24 A5/12 D6/12 | C#6/36 A5/12 | B5/12 C#6/12 D6/12 F#6/12 | E6/48 |
D6/24 F#6/24 | E6/24 C#6/24 | D6/12 B5/12 C#6/12 G#5/12 | A5/36 r/12 |
[B.chords]
D/48 | A/48 | Bm7/48 | E/48 |
D/48 | A/48 | Bm7/24 E7/24 | A/48 |
`,
    win: `
key: F
meter: 48
bpm: 92

[A.lead]
C5/6 F5/6 A5/6 C6/6 F6/24 | E6/12 C6/12 D6/12 Bb5/12 | C6/48 |
[A.chords]
F/48 | C7/24 Bb/24 | Fadd9/48 |
`,
    over: `
key: Dm
meter: 48
bpm: 60

[A.lead]
F5/24 E5/24 | D5/24 A4/24 | Bb4/24 C#5/24 | D5/48 |
[A.chords]
Dm/48 | Bb/24 Dm/24 | Gm/24 A7/24 | Dm/48 |
`,
  },
  plan: {
    main: { vol: 1.7, form: [
      { s: 'A', lead: [['glass', 0, 0.85]], grid: [['pad', 'o-------', 0.35], ['harp', '1.2.3.2.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.55]], grid: [['pad', 'x-------', 0.3], ['harp', '12345432', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.45], ['box', 0, 0.3]], grid: [['cellos', 'o-------', 0.4], ['harp', '1.3.5.3.', 0.35]] },
    ] },
    hex: { vol: 2, form: [
      { s: 'A', lead: [['kalimba', 0, 0.75]], grid: [['pizz', 'o.x.f.x.', 0.5], ['wood', '..x...x.', 0.25]] },
      { s: 'B', lead: [['clarinet', -12, 0.75]], grid: [['pizz', 'o.x.f.x.', 0.5], ['kalimba', '.3.5.3.5', 0.25], ['triangle', '....x...', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.5], ['celesta', 0, 0.35]], grid: [['pizz', 'o.x.f.x.', 0.45], ['harp', '12341234', 0.3]] },
    ] },
    train: { vol: 1.5, form: [
      { s: 'A', lead: [['horn', 0, 0.7]], grid: [['cellos', 'o.f.o.f.', 0.5], ['brush', 'x,,,X,,,', 0.55]] },
      { s: 'B', lead: [['clarinet', 0, 0.6]], grid: [['pizz', 'o.x.f.x.', 0.5], ['cellos', 'o-------', 0.3], ['brush', 'x,,,X,,,', 0.55]] },
      { s: 'A', lead: [['trumpet', 0, 0.45], ['violins', 0, 0.35]], grid: [['cellos', 'o.f.o.f.', 0.5], ['brush', 'x,,,X,,,', 0.55], ['wood', 'x...x...', 0.25]] },
    ] },
    cactus: { vol: 1.9, form: [
      { s: 'A', lead: [['oboe', 0, 0.55]], grid: [['pluck', 'o.x.f.x.', 0.6], ['tambourine', '..x...x.', 0.25]] },
      { s: 'B', lead: [['flute', 0, 0.55]], grid: [['pluck', '12341234', 0.5], ['cellos', 'o---f---', 0.4]] },
      { s: 'A', lead: [['trumpet', -12, 0.5], ['oboe', 0, 0.35]], grid: [['pluck', 'o.x.f.x.', 0.6], ['cellos', 'o---f---', 0.4], ['tambourine', '..x...xx', 0.25]] },
    ] },
    sunset: { vol: 1.5, form: [
      { s: 'A', lead: [['oboe', 0, 0.6]], grid: [['pad', 'x-------', 0.35], ['cellos', 'o-------', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.3], ['cellos', 'o---f---', 0.45]] },
      { s: 'A', lead: [['horn', -12, 0.65], ['violins', 0, 0.35]], grid: [['harp', '12345432', 0.3], ['cellos', 'o-------', 0.45], ['pad', 'x-------', 0.25]] },
    ] },
    night: { vol: 2.2, form: [
      { s: 'A', lead: [['box', 0, 0.65]], grid: [['pad', 'x-------', 0.3]] },
      { s: 'A', lead: [['glass', 0, 0.75]], grid: [['pad', 'o-------', 0.3], ['celesta', '.3.5.3.5', 0.2, 12]] },
    ] },
    star: { vol: 1.35, form: [
      { s: 'A', lead: [['violins', -12, 0.7]], grid: [['harp', '12345432', 0.4], ['cellos', 'o-------', 0.45], ['sleigh', ',,,,,,,,', 0.2]] },
      { s: 'B', lead: [['flute', 0, 0.55], ['celesta', 0, 0.35]], grid: [['harp', '12345432', 0.35], ['pad', 'x-------', 0.3], ['cellos', 'o---f---', 0.4]] },
      { s: 'A', lead: [['horn', -24, 0.75], ['glock', 0, 0.25]], grid: [['harp', '12345432', 0.4], ['cellos', 'o---o---', 0.45], ['triangle', 'x...x...', 0.25]] },
    ] },
    win: { fresh: true, last: true, loop: 1, vol: 1.2, form: [
      { s: 'A', lead: [['glock', 0, 0.6], ['violins', 0, 0.6]], grid: [['horn', 'x---x---', 0.35], ['harp', '12345432', 0.35]] },
      { s: 'A', lead: [['box', 0, 0.5]], grid: [['pad', 'x-------', 0.3]] },
    ] },
    over: { fresh: true, last: true, vol: 1.7, form: [
      { s: 'A', lead: [['glass', 0, 0.8]], grid: [['pad', 'x-------', 0.35]] },
      { s: 'A', lead: [['cellos', -24, 0.65]], grid: [['harp', '1.......', 0.35], ['pad', 'o-------', 0.3]] },
      { s: 'A', lead: [['box', 0, 0.55]], grid: [['pad', 'x-------', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    // 見た目の区切り(v-salt.js の zoneOf)と同じ
    if (y > 3.2 && x > 104) return 'star';
    if (x < 19) return 'main';
    if (z < 5 && x < 37) return 'hex';
    if (x < 37.6 || (x < 47 && z >= 30)) return 'train';
    if (z < 39.5 && x < 67) return 'cactus';
    return x < 91 ? 'sunset' : 'night';
  },
  band: {
    // 水面に響く澄んだ音
    glass: { long: { lo: 48, hi: 96, sec: 4, voices: 3, spread: 6, vib: 5, attack: 0.16, amp: (k) => [0, 1, 0.08, 0.16, 0, 0.05][k] || 0 }, seat: [-0.2, 0.45, 0.65], centre: 74 },
    kalimba: { short: { lo: 55, hi: 96, sec: 1.2, tap: 0.12, parts: [[1, 1, 0.9], [3.9, 0.18, 0.2], [6.3, 0.07, 0.1]] }, seat: [0.2, 0.45, 0.4], centre: 76 },
    pluck: { short: { lo: 36, hi: 96, sec: 1.2, tap: 0.1, parts: [[1, 1, 0.9], [2, 0.6, 0.6], [3, 0.35, 0.4], [4, 0.2, 0.25], [5, 0.12, 0.18]] }, seat: [-0.25, 0.45, 0.3], centre: 62 },
    pad: { long: { lo: 36, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.35, 0.55], centre: 55 },
    brush: { drum: { sec: 0.16, noise: [0.6, 0.07, 0.35, 0.6], parts: [[0.3, 0.2, 0.05]] }, seat: [0.25, 0.2, 0.25] },
  },
  world: { air: ['wind'], space: 0.45 },
  sounds: {
    // 塩の床は、かちりと軽い
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.burst(t, 0.08, g * 0.35, 2800); s.tone(160, t, 0.1, g * 0.3, 'sine', 80); },
    hop: (s, t) => { s.tone(420, t, 0.16, 0.14, 'sine', 820); s.burst(t, 0.1, 0.25, 1600); },
    splash: (s, t) => { s.burst(t, 0.6, 0.55, 1400); s.tone(300, t, 0.3, 0.2, 'sine', 80); [1568, 1175].forEach((f, i) => s.voice('glass', f, t + 0.1 + i * 0.12, 0.7, 0.4)); },
    fall: (s, t) => { s.tone(880, t, 0.8, 0.2, 'sine', 160); },
    crumble: (s, t) => { s.burst(t, 0.3, 0.45, 3400); [1500, 1100, 760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.07, 0.12, 'triangle', f * 0.7)); },
    'gust:loco': (s, t) => { [0, 0.55].forEach((d, k) => [370, 440, 554].forEach((f) => s.tone(f, t + d, k ? 0.9 : 0.4, 0.1, 'triangle', f * 0.98))); s.burst(t, 1.4, 0.3, 900); },
    float: (s, t) => { s.burst(t, 1.1, 0.35, 2000); s.tone(260, t, 1.2, 0.16, 'sine', 780); },
    ride: (s, t) => [659, 880, 1109, 1319].forEach((f, i) => s.voice('glass', f, t + i * 0.1, 0.9, 0.6)),
    check: (s, t) => [698, 880, 1047, 1397].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.8)),
    tick: (s, t) => s.voice('box', 1397, t, 0.25, 0.7),
    goal: (s, t) => [698, 880, 1047, 1397, 1760, 2093].forEach((f, i) => s.voice('box', f, t + i * 0.09, 1.4, 0.9)),
    timeup: (s, t) => [587, 440, 349, 294].forEach((f, i) => s.voice('glass', f, t + i * 0.22, 1, 0.9)),
  },
};
