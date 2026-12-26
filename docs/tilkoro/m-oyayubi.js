// モーツァルト「春への憧れ」K.596（歌の旋律と後奏。楽譜の画像で音を照合）。場所ごとに楽器と速さが替わる
export default {
  score: {
    main: `
key: F
meter: 36
bpm: 99

[P.lead]
r/36 | r/30 F4/6 |
[P.bass]
F3/36 | C3/36 |
[P.chords]
F/36 | C7/36 |

[A.lead]
F4/12 A4/6 C5/12 F5/6 | C5/18 C5/6 A4/6 F4/6 | Bb4/12 Bb4/6 Bb4/6 C5/6 Bb4/6 | A4/18 r/12 F4/6 |
F4/12 A4/6 C5/12 F5/6 | C5/18 C5/6 A4/6 F4/6 | G4/12 G4/6 G4/6 A4/6 G4/6 | F4/18 r/12 A4/6 |
[A.counter]
A4/36 | A4/36 | G4/36 | F4/18 C4/18 |
A4/36 | A4/36 | E4/36 | C4/36 |
[A.bass]
F3/18 F3/18 | F3/18 F3/18 | C3/18 C3/18 | F3/18 F3/18 |
F3/18 F3/18 | F3/18 F3/18 | C3/18 C3/18 | F3/18 F3/18 |
[A.chords]
F/36 | F/36 | C7/36 | F/36 |
F/36 | F/36 | C7/36 | F/36 |

[B.lead]
Bb4/12 F#4/6 G4/6 A4/6 Bb4/6 | C5/12 A4/6 F5/6 r/6 F5/6 | F5/6 E5/6 D5/6 D5/6 C5/6 B4/6 | C5/18 r/12 F4/6 |
F4/12 A4/6 C5/12 F5/6 | F5/6 D5/6 Bb4/6 G4/12 D5/6 | C5/6 A4/6 C5/6 Bb4/6 A4/6 G4/6 |
[B.counter]
E4/36 | F4/36 | G4/36 | E4/36 |
A4/36 | Bb4/36 | A4/18 E4/18 |
[B.bass]
C3/18 E3/18 | F3/18 D3/18 | G3/18 G3/18 | C3/18 C3/18 |
F3/18 F3/18 | Bb2/18 G2/18 | C3/18 C3/18 |
[B.chords]
C7/36 | F/18 Dm/18 | G/18 G7/18 | C/18 C7/18 |
F/36 | Bb/18 Gm/18 | F/18 C7/18 |

[C.lead]
F4/12 C5/6 D5/6 C5/6 C5/6 | B4/6 C5/6 C5/6 C5/6 D5/6 E5/6 | F5/6 r/6 C6/6 D6/6 C6/6 C6/6 | B5/6 C6/6 A5/6 D6/6 Bb5/6 G5/6 | F5/6 C5/6 A5/6 F5/6 r/6 F4/6 |
[C.counter]
A4/36 | A4/36 | A4/18 G4/18 | A4/18 E4/18 | A4/36 |
[C.bass]
F3/18 F3/18 | F3/18 F3/18 | F3/18 C3/18 | F3/18 C3/18 | F3/36 |
[C.chords]
F/36 | F/36 | F/18 C7/18 | F/18 C7/18 | F/36 |
`,
    win: `
key: F
meter: 36
bpm: 84

[A.lead]
F4/12 A4/6 C5/12 F5/6 | C5/18 C5/6 A4/6 F4/6 | Bb4/12 Bb4/6 Bb4/6 C5/6 Bb4/6 | A4/18 r/12 F4/6 |
C5/6 A4/6 C5/6 Bb4/6 A4/6 G4/6 | [F4 A4 C5 F5]/36 |
[A.bass]
F3/36 | F3/36 | C3/36 | F3/36 | C3/36 | F2/36 |
[A.chords]
F/36 | F/36 | C7/36 | F/36 | F/18 C7/18 | F/36 |
`,
  },
  plan: {
    // 花の中: ハープと木管
    tulip: { score: 'main', speed: 0.95, vol: 1.25, form: [
      { s: 'P', lead: [['flute', 0, 0.55]], bass: [['cellos', 0, 0.3]], grid: [['harp', '135853', 0.5]] },
      { s: 'A', lead: [['flute', 0, 0.75]], counter: [['clarinet', 0, 0.3]], bass: [['bassoon', 0, 0.4]], grid: [['harp', '135135', 0.4]] },
      { s: 'A', lead: [['oboe', 0, 0.65]], bass: [['bassoon', 0, 0.4]], grid: [['harp', '135853', 0.4]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['flute', 0, 0.25]], bass: [['bassoon', 0, 0.4]], grid: [['harp', '135135', 0.4]] },
      { s: 'C', lead: [['flute', 0, 0.6]], counter: [['clarinet', 0, 0.3]], bass: [['bassoon', 0, 0.4]], grid: [['harp', '135853', 0.35]] },
    ], loop: 1 },
    // 水: 弦のさざ波
    stream: { score: 'main', speed: 1.02, vol: 1.1, form: [
      { s: 'A', lead: [['violins', 0, 0.65]], bass: [['cellos', 0, 0.45]], grid: [['violins', '135853', 0.22], ['harp', '1.3.5.', 0.3]] },
      { s: 'B', lead: [['flute', 0, 0.65]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['violins', '131535', 0.22], ['celesta', '...x..', 0.2]] },
      { s: 'C', lead: [['violins', 0, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123456', 0.35]] },
    ] },
    meadow: { score: 'main', speed: 1.04, vol: 1.4, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.7]], grid: [['pizz', '.xx.xx', 0.3], ['triangle', 'x.....', 0.3]] },
      { s: 'B', lead: [['clarinet', 0, 0.7]], bass: [['bassoon', 0, 0.55]], grid: [['pizz', '.xx.xx', 0.3], ['tambourine', 'x..x..', 0.2]] },
      { s: 'C', lead: [['flute', 0, 0.6]], bass: [['pizz', 0, 0.6]], grid: [['harp', '135135', 0.3]] },
    ] },
    // 冬の巣穴: 低い弦とオルゴール
    winter: { score: 'main', speed: 0.8, vol: 1.35, form: [
      { s: 'A', lead: [['box', 12, 0.75]], counter: [['cellos', -12, 0.35]], bass: [['cellos', -12, 0.4]] },
      { s: 'B', lead: [['cellos', -12, 0.6]], bass: [['cellos', -12, 0.35]], grid: [['box', '1..3..', 0.3]] },
      { s: 'C', lead: [['box', 0, 0.7]], counter: [['cellos', -12, 0.35]], bass: [['cellos', -12, 0.4]] },
    ] },
    // つばめの空: 全員
    fly: { score: 'main', speed: 1.06, vol: 0.85, fresh: true, form: [
      { s: 'A', lead: [['violins', 12, 0.85], ['flute', 12, 0.35]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['cymbal', 'x.....|......|......|......', 0.3], ['timpani', 'o..o..', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.9], ['trumpet', 0, 0.45], ['glock', 12, 0.2]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.75], ['bassoon', 0, 0.35]], grid: [['harp', '135853', 0.4], ['triangle', 'x..x..', 0.3], ['timpani', 'o..o..', 0.3]] },
      { s: 'C', lead: [['violins', 0, 0.9], ['flute', 0, 0.45]], counter: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.75]], grid: [['harp', '123456', 0.45], ['timpani', 'o..o..', 0.3]] },
    ] },
    south: { score: 'main', vol: 1.0, form: [
      { s: 'A', lead: [['violins', 0, 0.7], ['glock', 12, 0.2]], counter: [['horn', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.35]] },
      { s: 'B', lead: [['flute', 0, 0.65], ['celesta', 0, 0.35]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135135', 0.3], ['triangle', 'x.....', 0.3]] },
      { s: 'C', lead: [['violins', 0, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135853', 0.35]] },
    ] },
    // 締め: 主題がゆったり戻る
    win: { fresh: true, last: true, vol: 0.65, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135853', 0.45], ['horn', 'x.....', 0.3]] }] },
  },
  world: { air: ['wind', 'birds'], space: 0.38 },
  bridge: { run: 'harp', hold: [['horn', 0.2]], roll: 'timpani', swell: 'swell' },
  sounds: {
    goal: (s, t) => [698, 880, 1047, 1397, 1760].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.8, 0.8)),
    ride: (s, t) => { s.burst(t, 0.5, 0.12, 2400); [0, 4, 7, 12].forEach((n, i) => s.voice('glass', 698 * 2 ** (n / 12), t + i * 0.1, 0.6, 0.35)); },
    ding: (s, t) => { s.voice('glass', 1397, t, 1, 0.5); s.voice('glass', 2093, t + 0.08, 0.9, 0.35); },
    check: (s, t) => [1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.08, 0.7, 0.55)),
    // 紙に当たる軽い音
    bump: (s, t, v) => { const k = Math.min(v / 9, 1); s.burst(t, 0.08, 0.3 * k, 1600); s.tone(180, t, 0.09, 0.15 * k, 'sine', 90); },
    'hit:floor': (s, t, v) => s.burst(t, 0.06, Math.min(v / 9, 1) * 0.2, 1400),
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'menu' || mode === 'level') return 'tulip';
    if (mode !== 'play' || ball.vy < -6) return null;
    const { x, z } = ball;
    if (x < -20.5 && z < -22.5) return z < -42 ? 'south' : 'fly';
    if (z < -42) return 'south';
    if (z < -12) return 'winter';
    if (z < 10) return 'meadow';
    if (z < 30) return 'stream';
    return 'tulip';
  },
};
