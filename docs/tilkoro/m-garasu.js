// ガラス玉の生まれる所。全曲自作。上がって一段ずつ下りる「玉の節」が場所ごとに姿を変える

// 炉: 低い弦の上で、熱がゆっくり息をする
const hearth = `
key: Am
meter: 48
bpm: 72

[I.bass]
A2/48 | E2/48 |
[I.chords]
Am/48 | E7/48 |

[A.lead]
A3/12 F4/24 E4/12 | D4/12 E4/12 C4/24 | B3/12 G#4/24 F4/12 | E4/48 |
A3/12 A4/24 G4/12 | F4/18 E4/6 D4/24 | C4/12 E4/12 D4/12 B3/12 | A3/48 |
[A.counter]
C3/48 | A3/48 | D3/48 | B3/48 | C4/48 | A3/48 | G#3/48 | E3/48 |
[A.bass]
A2/48 | A2/24 E2/24 | D3/48 | E2/48 | F2/48 | D2/48 | E2/48 | A2/48 |
[A.chords]
Am/48 | Am/48 | Dm6/48 | E7/48 | F/48 | Dm/48 | E7/48 | Am/48 |

[B.lead]
C4/12 A4/24 G4/12 | E4/12 F4/12 G4/24 | D4/12 Bb4/24 A4/12 | G#4/36 E4/12 |
F4/12 D5/24 C5/12 | B4/18 G#4/6 E4/24 | F4/12 D4/12 E4/12 G#3/12 | A3/48 |
[B.counter]
A3/48 | C4/48 | F3/48 | B3/48 | A3/48 | D4/48 | B3/48 | C4/48 |
[B.bass]
F2/48 | C3/48 | Bb2/48 | E2/48 | D3/48 | E2/48 | D2/24 E2/24 | A2/48 |
[B.chords]
F/48 | C/48 | Bb/48 | E/48 | Dm/48 | E7/48 | Dm/24 E7/24 | Am/48 |
`;

// 色の粒と橋: はねる3拍子
const colors = `
key: D
meter: 36
bpm: 138

[A.lead]
A4/12 F#5/12 E5/12 | D5/24 A4/12 | B4/12 G5/12 F#5/12 | E5/36 |
C#5/12 A5/12 G5/12 | F#5/12 D5/12 A5/12 | G5/12 E5/12 C#5/12 | D5/36 |
[A.bass]
D3/36 | D3/36 | G2/36 | A2/36 | A2/36 | D3/36 | A2/36 | D3/36 |
[A.chords]
D/36 | D/36 | G/36 | A/36 | A7/36 | D/36 | A7/36 | D/36 |

[B.lead]
F#5/12 D6/12 C#6/12 | B5/24 F#5/12 | G5/12 E6/12 D6/12 | C#6/24 A5/12 |
B5/12 G5/12 D5/12 | A5/12 F#5/12 D5/12 | E5/12 G5/12 C#5/12 | D5/36 |
[B.bass]
B2/36 | B2/36 | E3/36 | A2/36 | G2/36 | D3/36 | A2/36 | D3/36 |
[B.chords]
Bm/36 | Bm/36 | Em/36 | A7/36 | G/36 | D/36 | A7/36 | D/36 |
`;

// 水: ひろく澄んだ、ゆっくりの歌
const water = `
key: F
meter: 36
bpm: 63

[A.lead]
C5/12 A5/24 | G5/12 F5/12 C5/12 | D5/12 Bb5/24 | A5/36 |
C5/12 C6/24 | Bb5/12 G5/12 E5/12 | F5/12 D5/12 G5/12 | F5/36 |
[A.bass]
F2/36 | A2/36 | Bb2/36 | F2/36 | A2/36 | C3/36 | Bb2/24 C3/12 | F2/36 |
[A.chords]
F/36 | Am/36 | Bbmaj7/36 | F/36 | Am/36 | C7/36 | Bb/24 C7/12 | F/36 |

[B.lead]
F5/12 D6/24 | C6/12 A5/24 | E5/12 C6/24 | Bb5/12 G5/24 |
D5/12 Bb5/12 A5/12 | G5/12 F5/12 A5/12 | G5/24 E5/12 | F5/36 |
[B.bass]
Bb2/36 | F2/36 | C3/36 | G2/36 | Bb2/36 | A2/36 | C3/36 | F2/36 |
[B.chords]
Bb/36 | F/36 | C/36 | Gm7/36 | Bbmaj7/36 | Am7/36 | C7/36 | F/36 |
`;

// 徐冷の窯: こつこつ冷ます、時計のような足どり
const kiln = `
key: Gm
meter: 48
bpm: 92

[A.lead]
D4/12 Bb4/12 A4/12 G4/12 | F4/6 G4/6 A4/12 D4/24 | Eb4/12 C5/12 Bb4/12 A4/12 | A4/36 r/12 |
D4/12 D5/12 C5/12 Bb4/12 | C5/6 Bb4/6 A4/12 G4/24 | Eb4/12 G4/12 F#4/12 A4/12 | G4/36 r/12 |
[A.bass]
G2/24 D3/24 | D2/24 A2/24 | C3/24 G2/24 | D3/24 A2/24 | G2/24 D3/24 | Eb3/24 Bb2/24 | C3/24 D3/24 | G2/48 |
[A.chords]
Gm/48 | Dm/48 | Cm/48 | D7/48 | Gm/48 | Eb/48 | Cm/24 D7/24 | Gm/48 |

[B.lead]
F4/12 D5/12 C5/12 Bb4/12 | A4/12 C5/12 F4/24 | G4/12 Eb5/12 D5/12 C5/12 | D5/36 r/12 |
C5/12 Eb5/12 D5/12 C5/12 | Bb4/12 D5/12 G4/24 | A4/12 C5/12 F#4/12 A4/12 | G4/48 |
[B.bass]
Bb2/24 F2/24 | F2/24 C3/24 | Eb3/24 C3/24 | Bb2/24 F2/24 | C3/24 G2/24 | G2/24 D3/24 | D3/24 D2/24 | G2/48 |
[B.chords]
Bb/48 | F/48 | Cm/48 | Bb/48 | Cm/48 | Gm/48 | D7/48 | Gm/48 |
`;

// 棚の間: 旅した世界を映す玉。オルゴールから弦へ
const shelf = `
key: Eb
meter: 48
bpm: 80

[I.lead]
r/24 Bb5/12 Eb6/12 | D6/48 |
[I.chords]
Eb/48 | Bb7/48 |

[A.lead]
Bb4/12 G5/24 F5/12 | Eb5/18 F5/6 G5/24 | C5/12 Ab5/24 G5/12 | F5/48 |
Bb4/12 Bb5/24 Ab5/12 | G5/18 F5/6 Eb5/24 | C5/12 Eb5/12 F5/12 D5/12 | Eb5/48 |
[A.counter]
G4/48 | G4/48 | Ab4/48 | Bb4/48 | D5/48 | C5/48 | Ab4/24 Bb4/24 | G4/48 |
[A.bass]
Eb3/48 | C3/48 | Ab2/48 | Bb2/48 | G2/48 | C3/48 | Ab2/24 Bb2/24 | Eb2/48 |
[A.chords]
Eb/48 | Cm/48 | Ab/48 | Bb/48 | Gm/48 | Cm/48 | Ab/24 Bb7/24 | Eb/48 |

[B.lead]
Eb5/12 C6/24 Bb5/12 | Ab5/12 G5/12 Eb5/24 | D5/12 Bb5/24 Ab5/12 | G5/48 |
C5/12 Ab5/24 G5/12 | F5/12 D5/12 Bb5/24 | Ab5/12 G5/12 F5/12 D5/12 | Eb5/48 |
[B.counter]
C5/48 | C5/48 | Bb4/48 | Bb4/48 | Ab4/48 | Ab4/48 | D4/48 | G4/48 |
[B.bass]
Ab2/48 | Ab2/48 | Bb2/48 | Eb3/48 | F2/48 | Bb2/48 | Bb2/48 | Eb2/48 |
[B.chords]
Ab/48 | Abmaj7/48 | Bb7/48 | Eb/48 | Fm7/48 | Bb/48 | Bb7/48 | Eb/48 |
`;

// 朝: 玉の節が長調で大きく開く
const dawn = `
key: D
meter: 48
bpm: 68

[I.bass]
D2/48 | A2/48 |
[I.chords]
D/48 | A7/48 |

[A.lead]
A4/12 F#5/24 E5/12 | D5/12 E5/12 F#5/24 | B4/12 G5/24 F#5/12 | E5/48 |
A4/12 A5/24 G5/12 | F#5/12 E5/12 D5/24 | E5/12 G5/12 F#5/12 C#5/12 | D5/48 |
[A.counter]
F#4/48 | A4/48 | G4/48 | A4/48 | C#5/48 | B4/48 | B4/24 A4/24 | F#4/48 |
[A.bass]
D3/48 | F#2/48 | G2/48 | A2/48 | F#2/48 | B2/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | F#m/48 | G/48 | A/48 | F#m/48 | Bm/48 | Em7/24 A7/24 | D/48 |
`;

const win = `
key: D
meter: 48
bpm: 84

[A.lead]
A4/6 D5/6 F#5/6 A5/6 D6/24 | B5/12 D6/12 C#6/12 E6/12 | [F#5 A5 D6]/48 | [F#5 A5 D6]/48 |
[A.bass]
D3/48 | G2/24 A2/24 | D2/48 | D2/48 |
[A.chords]
D/48 | G/24 A7/24 | D/48 | D/48 |
`;

const over = `
key: Am
meter: 48
bpm: 60

[A.lead]
F4/24 E4/24 | D4/24 B3/24 | A3/48 |
[A.bass]
D3/48 | E2/48 | A2/48 |
[A.chords]
Dm/48 | E7/48 | Am/48 |
`;

export default {
  band: {
    // 指でこする硝子の器
    glassharp: { long: { lo: 55, hi: 100, sec: 4, voices: 3, spread: 6, vib: 6, attack: 0.16, amp: (k) => [0, 1, 0.05, 0.22, 0.02, 0.07][k] || 0 }, seat: [0.15, 0.36, 0.65], centre: 76 },
    // 硝子棒を打つ
    rod: { short: { lo: 60, hi: 103, sec: 1.8, tap: 0.09, parts: [[1, 1, 1.3], [2.32, 0.4, 0.5], [4.25, 0.16, 0.25], [6.63, 0.07, 0.12]] }, seat: [-0.25, 0.4, 0.5], centre: 79 },
    puff: { drum: { sec: 0.9, noise: [0.6, 0.5, 0.04, 0.18], parts: [] }, seat: [-0.3, 0.3, 0.3] },
  },
  score: { source: hearth, colors, water, kiln, shelf, dawn, win, over },
  plan: {
    source: {
      vol: 1.5, loop: 1,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.8]], grid: [['puff', 'x...', 0.4]] },
        { s: 'A', lead: [['horn', 0, 0.8]], bass: [['cellos', 0, 0.65]], grid: [['puff', 'x...|..x.', 0.35], ['harp', '1.3.5.3.', 0.3]] },
        { s: 'B', lead: [['clarinet', 0, 0.8]], counter: [['violins', 12, 0.22]], bass: [['cellos', 0, 0.65]], grid: [['rod', '....3...|......5.', 0.3]] },
        { s: 'A', lead: [['oboe', 12, 0.6]], counter: [['horn', 0, 0.35]], bass: [['pizz', 0, 0.75]], grid: [['harp', '135135', 0.35], ['puff', 'x...', 0.3]] },
        { s: 'B', lead: [['violins', 12, 0.6]], counter: [['trombone', 0, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'x.......', 0.3], ['rod', '1.3.5.3.', 0.3]] },
      ],
    },
    colors: {
      vol: 1.4,
      form: [
        { s: 'A', lead: [['rod', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['harp', '.35', 0.35]] },
        { s: 'B', lead: [['flute', 0, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['celesta', '135531', 0.3], ['triangle', 'x..', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['box', 12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135', 0.4]] },
        { s: 'B', lead: [['clarinet', -12, 0.75], ['rod', 0, 0.35]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.xx', 0.3], ['wood', 'x.,', 0.3]] },
      ],
    },
    water: {
      vol: 1.6,
      form: [
        { s: 'A', lead: [['glassharp', 0, 0.8]], bass: [['cellos', 0, 0.4]], grid: [['harp', '135531', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123454', 0.4], ['rod', '.....5', 0.25]] },
        { s: 'A', lead: [['violins', 0, 0.55], ['glassharp', 0, 0.45]], bass: [['cellos', 0, 0.5]], grid: [['celesta', '135', 0.3], ['harp', '1..3..', 0.35]] },
        { s: 'B', lead: [['glassharp', 0, 0.75], ['celesta', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135531', 0.35]] },
      ],
    },
    kiln: {
      vol: 1.45,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['wood', 'x.,.x.,.', 0.35]] },
        { s: 'B', lead: [['bassoon', -12, 0.8]], bass: [['pizz', 0, 0.75]], grid: [['wood', 'x.,.x.,,', 0.3], ['rod', '.3.5.3.5', 0.25]] },
        { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['cellos', 0, 0.55, 's']], grid: [['harp', '1.3.5.3.', 0.35], ['triangle', '....x...', 0.25]] },
        { s: 'B', lead: [['flute', 0, 0.7], ['bassoon', -12, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['celesta', '1.3.5.3.', 0.3], ['wood', 'x.,.x.,.', 0.3]] },
      ],
    },
    shelf: {
      vol: 1.5, loop: 1,
      form: [
        { s: 'I', lead: [['box', 0, 0.7]], grid: [['glassharp', '-', 0.3]] },
        { s: 'A', lead: [['box', 0, 0.8]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 0, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['celesta', '135135', 0.3], ['rod', 'x.......', 0.25]] },
        { s: 'B', lead: [['glassharp', 0, 0.75]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['box', '1.3.5.3.', 0.3]] },
      ],
    },
    dawn: {
      vol: 1.4, loop: 1,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.4], ['swell', 'x', 0.3]] },
        { s: 'A', lead: [['horn', -12, 0.8]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135135', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['glassharp', 12, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['celesta', '135135', 0.3], ['triangle', 'x.......', 0.25]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.65], ['rod', 0, 0.6], ['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135135', 0.4], ['timpani', '........|........|x.......|........', 0.3], ['triangle', 'x.......', 0.3]] }] },
    over: { fresh: true, last: true, form: [{ s: 'A', lead: [['glassharp', 0, 0.8]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1...3...', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'menu' || mode === 'level') return 'shelf';
    if (mode !== 'play' || ball.vy < -6) return null;
    if (ball.y > 19.5) return 'dawn';
    if (ball.y > 13.5 && ball.x < 3) return 'shelf';
    if (ball.z > 23) return ball.x > 11.8 ? 'water' : 'kiln';
    return ball.z > 6 ? 'colors' : 'source';
  },
  world: { air: ['wind'], space: 0.4 },
  bridge: { run: 'rod', hold: [['glassharp', 0.25]], roll: 'timpani', swell: 'swell' },
  sounds: {
    // 硝子玉らしい澄んだ当たり
    hit: (s, t, v) => { const g = Math.min(v / 9, 1); s.tone(2100, t, 0.09, 0.1 * g, 'sine', 2040); s.tone(180, t, 0.09, 0.3 * g, 'sine', 90); },
    clack: (s, t, v) => { const g = Math.min(v / 9, 1); [2350, 3720].forEach((f) => s.tone(f, t, 0.3, 0.12 * g, 'sine', f * 0.995)); },
    // 熱い玉が水に入る
    gust: (s, t) => { s.burst(t, 1.6, 0.6, 5200); s.burst(t + 0.05, 0.9, 0.4, 2200); [1568, 2093, 2637, 3136].forEach((f, i) => s.tone(f, t + 0.7 + i * 0.13, 1.4, 0.08, 'sine')); },
    // 色の粒がつく
    tip: (s, t) => { for (let i = 0; i < 9; i++) s.tone(2400 + ((i * 617) % 2100), t + i * 0.045, 0.18, 0.07, 'sine'); },
    splash: (s, t, v) => { const p = Math.min(1, 0.3 + v / 9); s.burst(t, 0.6 * p, 0.55 * p, 2600); [520, 740].forEach((f, i) => s.tone(f, t + 0.05 + i * 0.09, 0.12, 0.15 * p, 'sine', f * 1.7)); },
    swing: (s, t) => { s.burst(t, 0.35, 0.25, 900); s.tone(140, t, 0.3, 0.2, 'sine', 200); },
    // 吹き竿のひと吹き
    strike: (s, t) => { s.breath(t, 0.8, 0.9, 300, 3200, 0.9); s.tone(130, t, 0.5, 0.4, 'sine', 620); },
    ride: (s, t) => { for (let i = 0; i < 7; i++) s.tone(420 + i * 8, t + i * 0.17, 0.05, 0.12, 'triangle', 300); },
    ding: (s, t) => [1760, 2637, 4186].forEach((f) => s.tone(f, t, 1.6, 0.1, 'sine')),
    check: (s, t) => [1319, 1760, 2637].forEach((f, i) => s.voice('glass', f, t + i * 0.09, 0.9, 0.7)),
    goal: (s, t) => { [587, 740, 880, 1175, 1480, 1760].forEach((f, i) => s.voice('glass', f, t + i * 0.13, 1.8, 0.8)); for (let i = 0; i < 24; i++) s.tone(2000 + ((i * 733) % 2600), t + 0.9 + i * 0.07, 0.5, 0.035, 'sine'); },
    timeup: (s, t) => s.tone(440, t, 1.4, 0.2, 'sine', 180),
  },
};
