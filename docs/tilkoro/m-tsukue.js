// 机の上の夜の曲。全部自作（既存の旋律は引いていない）
const main = `
key: C
meter: 48
bpm: 84

[A.lead]
E5/24 G5/12 E5/12 | D5/36 C5/12 | A4/12 C5/12 E5/12 D5/12 | D5/48 |
E5/24 G5/12 A5/12 | G5/36 E5/12 | F5/12 E5/12 D5/12 B4/12 | C5/48 |
[A.counter]
C4/48 | B3/48 | A3/48 | B3/48 |
C4/48 | E4/48 | A3/24 G3/24 | E4/48 |
[A.bass]
C3/48 | G2/48 | A2/48 | G2/48 |
C3/48 | E2/48 | F2/24 G2/24 | C3/48 |
[A.chords]
C/48 | G/48 | Am/48 | G/48 |
C/48 | Em/48 | F/24 G/24 | C/48 |

[B.lead]
A4/6 C5/6 F5/12 F5/12 E5/12 | D5/12 F5/12 A5/24 | G5/6 F5/6 E5/12 C5/12 G4/12 | A4/36 r/12 |
A#4/6 D5/6 F5/12 G5/12 A5/12 | A5/12 G5/12 F5/12 D5/12 | E5/12 G5/12 C6/12 A#5/12 | A5/48 |
[B.counter]
C4/48 | A3/48 | C4/48 | C4/48 |
D4/48 | A#3/48 | A#3/48 | C4/48 |
[B.bass]
F2/24 C3/24 | D3/24 A2/24 | C3/24 G2/24 | F2/24 C3/24 |
A#2/24 F2/24 | G2/24 D3/24 | C3/24 E3/24 | F2/48 |
[B.chords]
F/48 | Dm/48 | C/48 | F/48 |
Bb/48 | Gm/48 | C7/48 | F/48 |

[C.lead]
D5/36 E5/12 | F5/24 E5/12 D5/12 | B4/48 | r/24 A4/12 C5/12 |
D5/36 F5/12 | G5/24 A5/12 F5/12 | E5/48 | D5/36 r/12 |
[C.bass]
D3/48 | D3/48 | G2/48 | A2/48 |
D3/48 | G2/48 | A2/48 | D3/48 |
[C.chords]
Dm/48 | Dm/48 | G/48 | Am/48 |
Dm/48 | G/48 | Am/48 | Dm/48 |

[D.lead]
B4/24 D5/24 | C#5/36 A4/12 | B4/12 D5/12 F#5/12 E5/12 | D5/48 |
G5/24 F#5/12 D5/12 | E5/36 C#5/12 | D5/12 E5/12 F#5/12 A5/12 | G5/48 |
[D.bass]
G2/48 | A2/48 | B2/48 | G2/48 |
E2/48 | A2/48 | D3/48 | G2/48 |
[D.chords]
Gmaj7/48 | A/48 | Bm7/48 | Gmaj7/48 |
Em7/48 | A/48 | Dmaj7/48 | Gmaj7/48 |

[E.lead]
A4/6 r/6 C5/6 r/6 E5/6 r/6 A5/12 | G5/6 r/6 E5/6 r/6 C5/24 | F4/6 r/6 A4/6 r/6 C5/6 r/6 F5/12 | E5/6 D5/6 C5/6 B4/6 G#4/24 |
A4/6 r/6 E5/6 r/6 A5/6 r/6 C6/12 | B5/6 r/6 G5/6 r/6 D5/24 | F5/6 E5/6 D5/6 C5/6 B4/12 G#4/12 | A4/24 r/24 |
[E.bass]
A2/12 E3/12 A2/12 E3/12 | C3/12 G2/12 C3/12 G2/12 | F2/12 C3/12 F2/12 C3/12 | E2/12 B2/12 E2/12 B2/12 |
A2/12 E3/12 A2/12 E3/12 | G2/12 D3/12 G2/12 D3/12 | D3/12 A2/12 E2/12 B2/12 | A2/24 E2/24 |
[E.chords]
Am/48 | C/48 | F/48 | E/48 |
Am/48 | G/48 | Dm/24 E/24 | Am/48 |

[F.lead]
A4/12 D5/36 | F#5/24 E5/12 D5/12 | E5/12 A5/36 | F#5/48 |
G5/24 B5/12 A5/12 | F#5/36 D5/12 | E5/12 F#5/12 G5/12 C#5/12 | D5/48 |
[F.counter]
F#4/48 | A4/48 | C#5/48 | A4/48 |
B4/48 | A4/48 | G4/48 | F#4/48 |
[F.bass]
D3/48 | F#2/48 | A2/48 | B2/48 |
G2/48 | D3/48 | A2/48 | D3/48 |
[F.chords]
D/48 | F#m/48 | A/48 | Bm/48 |
G/48 | D/48 | A7/48 | D/48 |

[W.lead]
G4/12 C5/12 E5/12 G5/12 | A5/24 G5/24 | F5/12 E5/12 D5/12 E5/12 | C5/48 |
E5/12 G5/12 C6/24 | B5/12 A5/12 G5/24 | A5/12 F5/12 D5/12 B4/12 | [C5 E5 G5 C6]/48 |
[W.counter]
E4/48 | F4/48 | A4/24 G4/24 | E4/48 |
G4/48 | G4/48 | F4/48 | E4/48 |
[W.bass]
C3/48 | F2/48 | D3/24 G2/24 | C3/48 |
C3/48 | G2/48 | F2/24 G2/24 | C3/48 |
[W.chords]
C/48 | F/48 | Dm/24 G/24 | C/48 |
C/48 | G/48 | F/24 G/24 | C/48 |
`;

export default {
  score: { main },
  plan: {
    // 夜更け：オルゴールがひとりで弾き、二巡目にフルートとハープ
    main: { vol: 1.9, form: [
      { s: 'A', lead: [['box', 0, 0.8]], bass: [['cellos', 0, 0.35]], grid: [['harp', '1...3...', 0.3]] },
      { s: 'A', lead: [['flute', 0, 0.65], ['celesta', 12, 0.25]], counter: [['cellos', -12, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    // 紙の町：はずんで明るく
    town: { vol: 1.8, score: 'main', speed: 1.12, form: [
      { s: 'B', lead: [['clarinet', 0, 0.7]], bass: [['pizz', 0, 0.6]], grid: [['pizz', '..3...5.', 0.35], ['triangle', '......x.', 0.25]] },
      { s: 'B', lead: [['flute', 0, 0.65], ['glock', 12, 0.25]], counter: [['violins', 0, 0.35]], bass: [['bassoon', 0, 0.4]], grid: [['pizz', '..3...5.', 0.35], ['tambourine', '....x...', 0.25]] },
    ] },
    // 消しゴムの砂丘：まばらで乾いた音
    sand: { vol: 2.0, score: 'main', speed: 0.86, form: [
      { s: 'C', lead: [['oboe', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['tambourine', 'x..,x.,.', 0.2]] },
      { s: 'C', lead: [['clarinet', -12, 0.65]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1...5...', 0.35], ['wood', '..x...x.', 0.2]] },
    ] },
    // 削りかすと水入れ：分散和音が波になる
    water: { vol: 1.8, score: 'main', speed: 0.92, form: [
      { s: 'D', lead: [['celesta', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '12345432', 0.35]] },
      { s: 'D', lead: [['flute', 0, 0.6]], bass: [['cellos', 0, 0.4]], grid: [['harp', '13565313', 0.35], ['triangle', 'x.......', 0.2]] },
    ] },
    // クリップの橋：つまびきと木の音
    clip: { vol: 1.9, score: 'main', speed: 1.1, form: [
      { s: 'E', lead: [['pizz', 0, 0.85], ['box', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.x.x.x.', 0.25], ['triangle', '....x...', 0.2]] },
      { s: 'E', lead: [['bassoon', -24, 0.6], ['glock', 12, 0.25]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.,,x.,.', 0.3], ['snare', '..,...,.', 0.15]] },
    ] },
    // 地球儀：ホルンと弦が大きく回る
    globe: { vol: 1.4, score: 'main', speed: 1.0, form: [
      { s: 'F', lead: [['horn', -12, 0.8]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.35], ['timpani', 'x.......', 0.35]] },
      { s: 'F', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.25]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55]], grid: [['harp', '13561356', 0.3], ['timpani', 'x...x.x.', 0.3], ['cymbal', 'x.......', 0.18], ['glock', '....x...', 0.2]] },
    ] },
    // 帰り道：はじめの節が弦で戻る。朝が近い
    home: { vol: 1.5, score: 'main', speed: 0.95, form: [
      { s: 'A', lead: [['violins', 0, 0.6]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.6.', 0.35], ['glock', '......x.', 0.2]] },
      { s: 'D', lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.35]] },
    ] },
    win: { vol: 1.4, score: 'main', speed: 1.08, fresh: true, last: true, form: [
      { s: 'W', lead: [['flute', 0, 0.75], ['glock', 12, 0.25]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.6.', 0.4], ['triangle', 'x...x...', 0.25]] },
    ] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.z > 40 && b.x > 40) return 'home';
    if (b.x > 52) return 'globe';
    if (b.x > 39.9) return 'clip';
    if (b.z > 30.8) return 'water';
    if (b.z > 23.6 && b.x > 18) return 'sand';
    if (b.z > 16.5 && b.y < 11.5 || b.x > 18 && b.z > 20) return 'town';
    return 'main';
  },
  sounds: {
    // 中間点は豆電球のかちりと、オルゴール二音
    check: (s, t) => { s.burst(t, 0.02, 0.3, 3000); s.voice('box', 1047, t + 0.05, 1, 0.8); s.voice('box', 1568, t + 0.2, 1.2, 0.8); },
    goal: (s, t) => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.09, 1.4, 0.7)); s.burst(t, 0.06, 0.4, 900); },
    strike: (s, t) => { s.tone(140, t, 0.35, 0.3, 'triangle', 460); s.burst(t, 0.05, 0.25, 1800); s.tone(196, t, 0.4, 0.2, 'sine', 392); },
    ride: (s, t) => { [784, 988, 1175, 1568].forEach((f, i) => s.tone(f, t + i * 0.08, 0.5, 0.05, 'sine')); s.burst(t, 0.4, 0.12, 2600); },
    bump: (s, t) => { s.tone(240, t, 0.18, 0.28, 'sine', 120); s.burst(t, 0.05, 0.18, 700); },
    splash: (s, t) => { s.burst(t, 0.45, 0.4, 1500); s.tone(220, t, 0.3, 0.16, 'sine', 80); },
    'hit:snow': (s, t, v) => s.burst(t, 0.06, Math.min(v / 9, 1) * 0.25, 900),
    'hit:vine': (s, t, v) => [2349, 3136].forEach((f, i) => s.tone(f, t + i * 0.02, 0.25, Math.min(v / 9, 1) * 0.08, 'sine')),
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(330, t, 0.09, k * 0.28, 'triangle', 260); s.burst(t, 0.03, k * 0.18, 1600); },
    fall: (s, t) => { s.tone(700, t, 0.6, 0.15, 'sine', 200); s.voice('box', 262, t + 0.15, 1, 0.6); },
  },
  world: { air: ['crickets', 'wind'], space: 0.32 },
  bridge: { run: 'harp', hold: [['celesta', 0.2]], roll: 'timpani', swell: 'swell' },
};
