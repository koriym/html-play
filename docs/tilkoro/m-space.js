// 天球儀の曲。ホルスト『惑星』木星の中ほどの旋律の冒頭 8 小節、火星の拍の型、金星のホルンの上行を引く。ほかは自作。編曲は自作
const start = `
key: D
meter: 36
bpm: 76

[A.lead]
F#5/12 A5/12 E6/12 | D6/24 A5/12 | B5/12 G#5/12 E5/12 | F#5/36 |
D5/12 F#5/12 C#6/12 | B5/24 F#5/12 | G5/12 B5/12 A5/12 | A5/36 |
[A.bass]
D3/36 | B2/36 | E3/36 | D3/36 | B2/36 | G2/36 | E3/36 | A2/36 |
[A.chords]
Dmaj7/36 | Bm7/36 | E/36 | Dmaj7/36 | Bm7/36 | Gmaj7/36 | Em7/36 | Asus4/36 |

[B.lead]
A5/24 B5/12 | C#6/12 B5/12 A5/12 | G#5/24 E5/12 | B5/36 |
G5/24 A5/12 | B5/12 D6/12 F#6/12 | E6/24 C#6/12 | D6/36 |
[B.counter]
F#4/36 | A4/36 | B4/36 | G#4/36 | B4/36 | D5/36 | C#5/36 | A4/36 |
[B.bass]
F#3/36 | A2/36 | E3/36 | E2/36 | G2/36 | B2/36 | A2/36 | D3/36 |
[B.chords]
F#m7/36 | A/36 | E/36 | E7/36 | Gmaj7/36 | Bm/36 | A7/36 | Dadd9/36 |
`;
const mars = `
key: Gm
meter: 60
bpm: 140

[I.bass]
G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 |
[I.chords]
Gm/60 | Gm/60 | Gm/60 | Gm/60 |

[A.lead]
G3/24 D4/36 | Db4/60 | _/24 r/36 | r/60 |
G3/24 D4/24 Eb4/12 | D4/24 Db4/36 | _/60 | r/60 |
[A.bass]
G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 |
[A.chords]
Gm/60 | Db/60 | Db/60 | Gm/60 | Gm/60 | Eb/60 | Db/60 | Gm/60 |

[B.lead]
D4/12 Eb4/12 F4/12 Ab4/24 | G4/60 | F4/12 G4/12 A4/12 C5/24 | B4/60 |
C5/24 Db5/36 | Bb4/24 Ab4/36 | G4/24 D5/36 | Db5/60 |
[B.counter]
G3/60 | Bb3/60 | A3/60 | D4/60 | F4/60 | Db4/60 | Bb3/60 | Ab3/60 |
[B.bass]
G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 | G2/4 G2/4 G2/4 G2/12 G2/12 G2/6 G2/6 G2/12 |
[B.chords]
Gm/60 | Eb/60 | F/60 | G/60 | Db/60 | Bbm/60 | Gm/60 | Db/60 |
`;
const saturn = `
key: C
meter: 36
bpm: 138

[A.lead]
Bb4/6 D5/6 F5/6 E5/6 G#5/6 B5/6 | Bb5/6 F5/6 D5/6 B4/6 G#4/6 E4/6 | F4/6 Bb4/6 D5/6 G#4/6 B4/6 E5/6 | F5/18 E5/18 |
D5/6 F5/6 Bb5/6 B5/6 E6/6 G#5/6 | F5/6 D5/6 Bb4/6 E5/6 B4/6 G#4/6 | Bb4/12 D5/6 B4/12 E5/6 | F5/6 E5/6 D#5/6 E5/18 |
[A.bass]
Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 | Bb2/18 E3/18 |
[A.chords]
Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 | Bb/18 E/18 |

[B.lead]
G5/12 A5/6 B5/12 D6/6 | C6/18 G5/18 | A5/12 B5/6 C#6/12 E6/6 | D6/18 A5/18 |
F5/12 G5/6 A5/12 C6/6 | B5/6 G5/6 E5/6 F#5/6 A5/6 B5/6 | C6/6 A5/6 F5/6 D6/6 B5/6 G5/6 | E6/18 r/18 |
[B.bass]
G2/18 D3/18 | C3/18 G2/18 | A2/18 E3/18 | D3/18 A2/18 | F2/18 C3/18 | E3/18 B2/18 | F2/18 G2/18 | C3/36 |
[B.chords]
G/36 | C/36 | A/36 | D/36 | F/36 | Em/18 B7/18 | F/18 G/18 | C/36 |
`;
const venus = `
key: G
meter: 48
bpm: 66

[A.lead]
G3/12 A3/12 B3/12 C#4/12 | C#4/48 | r/48 | r/48 |
A3/12 B3/12 C#4/12 D#4/12 | D#4/48 | r/48 | r/48 |
[A.counter]
r/48 | r/12 E5/24 D5/12 | [G4 B4 D5]/24 [F#4 A4 C#5]/24 | [E4 G4 B4]/48 |
r/48 | r/12 F#5/24 E5/12 | [A4 C#5 E5]/24 [G4 B4 D5]/24 | [F#4 A4 C#5]/48 |
[A.bass]
G2/48 | A2/48 | G2/48 | E2/48 | A2/48 | B2/48 | A2/48 | D2/48 |
[A.chords]
Gmaj7/48 | A/48 | G/24 F#m/24 | Em7/48 | A/48 | B/48 | A/24 G/24 | F#m7/48 |

[B.lead]
B4/24 D5/12 F#5/12 | E5/36 D5/12 | C#5/24 A4/12 E5/12 | D5/48 |
G5/24 F#5/12 D5/12 | E5/36 B4/12 | C#5/24 E5/24 | D5/48 |
[B.counter]
D4/48 | G4/48 | E4/48 | F#4/48 | B4/48 | G4/48 | A4/48 | F#4/48 |
[B.bass]
G2/48 | C3/48 | A2/48 | D3/48 | E3/48 | C3/48 | A2/48 | D2/48 |
[B.chords]
Gmaj7/48 | Cmaj7/48 | A7/48 | Dmaj7/48 | Em9/48 | Cmaj7/48 | A/48 | D/48 |
`;
const neptune = `
key: Em
meter: 60
bpm: 64

[A.lead]
B5/36 G5/24 | B5/36 G#5/24 | E6/24 D6/12 B5/24 | D#6/60 |
G5/36 A5/24 | B5/36 D#5/24 | E5/24 F#5/12 G5/24 | F#5/60 |
[A.counter]
[G4 B4]/60 | [G#4 B4]/60 | [G4 B4]/60 | [G#4 D#5]/60 | [E4 G4]/60 | [D#4 G#4]/60 | [E4 B4]/60 | [D#4 B4]/60 |
[A.bass]
E2/60 | G#2/60 | E2/60 | G#2/60 | C3/60 | G#2/60 | E2/60 | B2/60 |
[A.chords]
Em/60 | G#m/60 | Em/60 | G#m/60 | C/60 | G#m/60 | Em/60 | B/60 |

[B.lead]
E5/24 B5/36 | A5/24 G5/36 | F#5/24 D#5/36 | E5/60 |
[B.counter]
[G4 B4]/60 | [E4 A4]/60 | [D#4 B4]/60 | [E4 G#4]/60 |
[B.bass]
C3/60 | A2/60 | B2/60 | E2/60 |
[B.chords]
Cmaj7/60 | Am9/60 | B/60 | E/60 |
`;
const jupiter = `
key: C
meter: 36
bpm: 84

[A.lead]
A4/12 C5/12 B4/9 G4/3 | C5/6 D5/6 C5/12 B4/12 | A4/12 B4/12 A4/12 | G4/24 E4/6 G4/6 |
A4/12 C5/12 B4/9 G4/3 | C5/6 D5/6 E5/12 E5/12 | E5/12 D5/12 C5/12 | D5/24 E5/6 D5/6 |
[A.counter]
C4/36 | E4/36 | F4/12 G4/12 E4/12 | E4/36 | C4/24 D4/12 | E4/36 | A4/12 G4/12 F4/12 | B3/36 |
[A.bass]
F2/24 G2/12 | C3/24 G2/12 | F2/12 G2/12 A2/12 | E2/36 | F2/24 G2/12 | C3/36 | A2/12 G2/12 F2/12 | G2/36 |
[A.chords]
F/24 G/12 | C/24 G/12 | F/12 G/12 Am/12 | Em/36 | F/24 G/12 | C/36 | Am/12 G/12 F/12 | G/36 |

[B.lead]
C5/12 C5/12 B4/12 | A4/12 C5/12 G4/12 | G5/12 E5/12 D5/12 | D5/24 C5/6 D5/6 |
E5/12 G5/12 D5/9 C5/3 | F5/6 E5/6 D5/12 G5/12 | C5/12 B4/12 G4/12 | C5/24 E4/6 G4/6 |
[B.counter]
A4/36 | F4/24 E4/12 | E4/24 G4/12 | B4/36 | G4/36 | A4/24 B4/12 | A4/12 G4/24 | E4/36 |
[B.bass]
F2/24 G2/12 | F2/24 C3/12 | C3/24 G2/12 | G2/36 | C3/24 G2/12 | D3/24 G2/12 | F2/12 G2/24 | C3/36 |
[B.chords]
F/24 G/12 | F/24 C/12 | C/24 G/12 | G/36 | C/24 G/12 | Dm/24 G/12 | F/12 G/24 | C/36 |
`;
const win = `
key: C
meter: 36
bpm: 92

[A.lead]
E4/6 G4/6 C5/6 E5/6 G5/6 C6/6 | A5/12 C6/12 B5/9 G5/3 | C6/6 D6/6 E6/24 | [E5 G5 C6]/36 |
[A.bass]
C3/36 | F2/24 G2/12 | A2/12 C3/24 | C2/36 |
[A.chords]
C/36 | F/24 G/12 | Am/12 C/24 | C/36 |
`;
const over = `
key: Em
meter: 48
bpm: 60

[A.lead]
B5/12 G5/12 E5/24 | G#5/12 D#5/12 B4/24 | C5/24 B4/24 | [G#4 B4 E5]/48 |
[A.bass]
E2/48 | G#2/48 | A2/24 B2/24 | E2/48 |
[A.chords]
Em/48 | G#m/48 | Am/24 B/24 | E/48 |
`;

const note = (n) => 440 * 2 ** ((n - 69) / 12);
export default {
  score: { start, mars, saturn, venus, neptune, jupiter, win, over },
  band: {
    celesta: { seat: [0.2, 0.5, 0.55] },
    choir: { long: { lo: 48, hi: 84, sec: 6, voices: 8, spread: 16, vib: 12, attack: 0.5, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.46, 0.7], centre: 67 },
    // ガラスの杯をこする音
    glass: { long: { lo: 60, hi: 103, sec: 6, voices: 3, spread: 7, vib: 4, attack: 0.35, amp: (k) => [0, 1, 0.08, 0.22, 0.02, 0.05][k] || 0 }, seat: [0.25, 0.3, 0.7], centre: 81 },
    // 歯車の刻み
    tock: { drum: { sec: 0.08, noise: [0.35, 0.012, 0.6, 1], parts: [[4.2, 0.6, 0.03], [6.6, 0.3, 0.02]] }, seat: [-0.35, 0.16, 0.35] },
  },
  plan: {
    // 天文台：チェレスタとハープで器械が動きだす。二巡目は弦
    start: { vol: 1.3, form: [
      { s: 'A', lead: [['celesta', 0, 0.85]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.', 0.4], ['tock', 'x.,.,.', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.6], ['celesta', 0, 0.45]], counter: [['violins', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456', 0.35], ['tock', 'x.,.,.', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.65], ['box', 0, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['celesta', '1.3.5.', 0.3, 12], ['harp', 'o.f.5.', 0.35], ['triangle', 'x.....', 0.25]] },
    ] },
    // 赤い星：五拍子の刻みの上に金管
    mars: { vol: 1.25, form: [
      { s: 'I', bass: [['cellos', 0, 0.7, 's'], ['pizz', 0, 0.5]], grid: [['snare', 'X.x.x.X.....X.....x..x..X.....', 0.3]], grow: true },
      { s: 'A', lead: [['horn', 0, 0.8], ['trombone', -12, 0.5]], bass: [['cellos', 0, 0.65, 's']], grid: [['timpani', 'X.x.x.X.....X.....x..x..X.....', 0.45]] },
      { s: 'B', lead: [['trumpet', 0, 0.6], ['violins', 0, 0.55]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.65, 's'], ['bassoon', 0, 0.35, 's']], grid: [['timpani', 'X.x.x.X.....X.....x..x..X.....', 0.5], ['snare', 'X.x.x.X.....X.....x..x..X.....', 0.25]] },
      { s: 'A', lead: [['violins', 12, 0.6], ['horn', 0, 0.6]], bass: [['cellos', 0, 0.65, 's']], grid: [['snare', 'X.x.x.X.....X.....x..x..X.....', 0.35], ['cymbal', 'x.........', 0.18]] },
    ] },
    // 環の星：二つの和音を行き来する走句
    saturn: { vol: 1.45, form: [
      { s: 'A', lead: [['flute', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['harp', '123123', 0.25], ['triangle', 'x.....', 0.25]] },
      { s: 'B', lead: [['celesta', 0, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['violins', '.x.x.x', 0.25], ['triangle', '...x..', 0.2]] },
      { s: 'A', lead: [['celesta', 0, 0.6], ['clarinet', -12, 0.5]], bass: [['cellos', 0, 0.35, 's']], grid: [['harp', '135135', 0.3, 12], ['tock', 'x,,x,,', 0.4]] },
      { s: 'B', lead: [['oboe', -12, 0.55], ['flute', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['glock', 'x.....', 0.18, 12], ['harp', '123456', 0.3]] },
    ] },
    // 水の星：ホルンの呼びかけに木管が答える
    venus: { vol: 1.55, form: [
      { s: 'A', lead: [['horn', 0, 0.75]], counter: [['flute', 0, 0.45]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1.3.5.3.', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.6]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345678', 0.3], ['celesta', '..5...3.', 0.2, 12]] },
    ] },
    // 紫の星雲：遠い声とガラス、ハープとチェレスタの波
    neptune: { vol: 2.0, form: [
      { s: 'A', lead: [['glass', 0, 0.6]], counter: [['choir', 0, 0.35]], bass: [['cellos', 0, 0.3]], grid: [['celesta', '1234565432', 0.22, 12]] },
      { s: 'B', lead: [['choir', 0, 0.7]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.35]], grid: [['harp', '123454321.', 0.3], ['glass', 'x----', 0.2, 12]] },
      { s: 'A', from: 4, bars: 4, lead: [['celesta', 0, 0.6], ['choir', -12, 0.5]], counter: [['choir', 0, 0.25]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.3.5.3.5.', 0.25, 12]] },
    ] },
    // 目盛り盤から月の都：木星の旋律がだんだん大きくなる
    jupiter: { vol: 1.2, form: [
      { s: 'A', lead: [['horn', 0, 0.7], ['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35], ['sleigh', 'x.....', 0.12]] },
      { s: 'B', lead: [['violins', 0, 0.75]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.3], ['timpani', 'o.....', 0.3]] },
      { s: 'A', lead: [['violins', 12, 0.5], ['trumpet', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.6], ['trombone', 0, 0.3]], grid: [['celesta', '135135', 0.25, 12], ['timpani', 'o...f.', 0.4], ['cymbal', 'x.....', 0.14]] },
      { s: 'B', lead: [['celesta', 12, 0.55], ['flute', 0, 0.5]], counter: [['choir', 0, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['harp', 'o.f.5.', 0.35], ['glock', 'x.....', 0.14, 12]] },
    ] },
    win: { vol: 1.15, fresh: true, last: true, form: [{ s: 'A', lead: [['horn', -12, 0.65], ['violins', 0, 0.6], ['celesta', 12, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.35], ['timpani', 'o..r..', 0.35], ['cymbal', 'x.....', 0.2]] }] },
    over: { vol: 1.5, fresh: true, last: true, form: [{ s: 'A', lead: [['celesta', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['choir', 'x---', 0.3], ['tock', 'x...x.......', 0.5]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.x >= 24 && b.z >= 19) return 'jupiter';
    if (b.z >= 19 && b.x >= 14.5) return 'neptune';
    if (b.z >= 14) return 'venus';
    if (b.z >= 4) return 'saturn';
    if (b.x >= 5) return 'mars';
    return 'start';
  },
  sounds: {
    goal: (s, t) => { [62, 66, 69, 73, 74, 78, 81, 85, 86].forEach((n, i) => s.voice('box', note(n), t + i * 0.07, 1.4, 0.8)); [2349, 3520].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.12, 1.4, 0.07, 'sine')); },
    // 真ちゅうを打つ響き
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(523, t, 0.16, k * 0.22, 'triangle', 515); s.tone(1402, t, 0.22, k * 0.07, 'sine'); s.burst(t, 0.03, k * 0.18, 2600); },
    check: (s, t) => { [74, 78, 81, 86].forEach((n, i) => s.voice('box', note(n), t + i * 0.09, 1.2, 0.75)); s.tone(2960, t + 0.36, 1.2, 0.06, 'sine'); },
    bump: (s, t) => [988, 1568, 2349].forEach((f, i) => s.tone(f, t + i * 0.03, 0.6, 0.15 - i * 0.04, 'sine')),
    ride: (s, t) => { for (let i = 0; i < 5; i++) s.burst(t + i * 0.08, 0.02, 0.18, 3200); },
    hop: (s, t) => s.tone(392, t, 0.3, 0.18, 'sine', 988),
    float: (s, t) => [880, 1175, 1480, 1976].forEach((f, i) => s.tone(f, t + i * 0.07, 1.2, 0.05, 'sine')),
    tick: (s, t) => { s.burst(t, 0.02, 0.25, 3000); s.tone(1760, t, 0.06, 0.1, 'sine'); },
    fall: (s, t) => { s.tone(880, t, 0.8, 0.15, 'sine', 110); s.voice('glass', 220, t + 0.1, 1.2, 0.5); },
    timeup: (s, t) => [0, 0.4, 0.8].forEach((d, i) => { s.voice('box', note(64 - i), t + d, 1.2, 0.8); s.burst(t + d, 0.03, 0.2, 2200); }),
  },
  world: { air: ['wind'], space: 0.5 },
  bridge: { run: 'celesta', hold: [['choir', 0.22]], roll: 'timpani', swell: 'swell' },
};
