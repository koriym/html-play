// ベートーヴェン「トルコ行進曲」(『アテネの廃墟』)と、イヴァノヴィチ「ドナウ川のさざ波」。どちらも旋律は記憶で、譜面と未照合。
export default {
  score: {
    march: `
key: Bb
meter: 48
bpm: 116

[A.lead]
D5/12 Bb4/12 Bb4/12 Bb4/12 | D5/12 Bb4/12 Bb4/12 Bb4/12 | D5/12 Bb4/12 Eb5/12 C5/12 | D5/12 Bb4/12 Bb4/24 |
F5/12 D5/12 D5/12 D5/12 | F5/12 D5/12 D5/12 D5/12 | F5/12 D5/12 Eb5/12 C5/12 | Bb4/24 r/24 |
[A.bass]
Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 F2/24 | Bb2/24 r/24 |
[A.chords]
Bb/48 | Bb/48 | Bb/24 F7/24 | Bb/48 | Bb/48 | Bb/48 | Bb/24 F7/24 | Bb/48 |
`,
    wave: `
key: Am
meter: 36
bpm: 144

[A.lead]
A4/12 B4/12 C5/12 | E5/36 | E5/12 D5/12 C5/12 | B4/36 | G#4/12 A4/12 B4/12 | D5/36 | D5/12 C5/12 B4/12 | A4/36 |
A4/12 C5/12 E5/12 | A5/36 | A5/12 G5/12 F5/12 | E5/36 | B4/12 C5/12 D5/12 | F5/36 | E5/12 D5/12 B4/12 | A4/36 |
[A.counter]
E4/36 | A4/36 | A4/36 | G#4/36 | E4/36 | B4/36 | G#4/36 | E4/36 |
E4/36 | C5/36 | D5/36 | C5/36 | G#4/36 | D5/36 | G#4/36 | E4/36 |
[A.bass]
A2/36 | A2/36 | A2/36 | E2/36 | E2/36 | B2/36 | E2/36 | A2/36 |
A2/36 | A2/36 | D3/36 | A2/36 | E2/36 | B2/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | Am/36 | Am/36 | E7/36 | E7/36 | E7/36 | E7/36 | Am/36 |
Am/36 | Am/36 | Dm/36 | Am/36 | E7/36 | E7/36 | E7/36 | Am/36 |
`,
  },
  plan: {
    // 夜明け。行進曲が遠くから近づく
    arrive: { score: 'march', speed: 0.86, vol: 2.3, form: [
      { s: 'A', lead: [['clarinet', -12, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['drum', 'x...x...', 0.15]], grow: true },
      { s: 'A', lead: [['flute', 0, 0.6]], bass: [['bassoon', 0, 0.55]], grid: [['wood', '..x...x.', 0.3], ['triangle', '....x...', 0.25]] },
      { s: 'A', lead: [['oboe', 0, 0.55], ['glock', 12, 0.2]], bass: [['pizz', 0, 0.55]], grid: [['accordion', '.x.x', 0.28]] },
    ] },
    // 綱を引いてテントが立ち、昼の練習
    noon: { score: 'march', speed: 1.02, vol: 2.2, form: [
      { s: 'A', lead: [['flute', 0, 0.55], ['clarinet', -12, 0.45]], bass: [['bassoon', 0, 0.55]], grid: [['accordion', '.x.x', 0.3], ['snare', 'x.,,x.,,', 0.3]] },
      { s: 'A', lead: [['trumpet', -12, 0.6]], bass: [['trombone', 0, 0.5]], grid: [['snare', 'x.,,x.,,', 0.35], ['cymbal', 'x.......', 0.18]], grow: true },
      { s: 'A', lead: [['oboe', 0, 0.6]], bass: [['pizz', 0, 0.55]], grid: [['wood', 'x..x..x.', 0.3], ['glock', '1.......', 0.2]] },
    ] },
    // 日暮れ。お客を待つ円い舞台
    dusk: { score: 'wave', speed: 0.74, vol: 1.7, form: [
      { s: 'A', lead: [['clarinet', -12, 0.6]], bass: [['cellos', 0, 0.45]], grid: [['harp', '135', 0.3]] },
      { s: 'A', lead: [['oboe', 0, 0.55]], counter: [['cellos', -12, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['accordion', '.xx', 0.25]] },
    ] },
    // 本番の空中ぶらんこ。全員のワルツ
    swing: { score: 'wave', speed: 1.05, fresh: true, form: [
      { s: 'A', lead: [['violins', 0, 0.85], ['flute', 0, 0.35]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '135', 0.35], ['triangle', 'x..', 0.25]], grow: true },
      { s: 'A', lead: [['violins', 0, 0.8], ['trumpet', -12, 0.5]], counter: [['flute', 12, 0.25]], bass: [['trombone', 0, 0.5]], grid: [['timpani', 'o..', 0.3], ['cymbal', 'x..', 0.15], ['accordion', '.xx', 0.25]] },
    ] },
    // 屋根と綱渡り。息をひそめたワルツ
    rope: { score: 'wave', speed: 0.82, vol: 2, form: [
      { s: 'A', lead: [['box', 0, 0.55]], bass: [['pizz', 0, 0.45]], grid: [['celesta', '..5', 0.2]] },
      { s: 'A', lead: [['flute', 0, 0.45]], bass: [['pizz', 0, 0.4]], grid: [['harp', '1..', 0.25]] },
    ] },
    // 大砲。行進曲が一気に鳴る
    boom: { score: 'march', speed: 1.14, vol: 1.6, fresh: true, form: [
      { s: 'A', lead: [['trumpet', 0, 0.75], ['violins', 0, 0.6]], bass: [['trombone', 0, 0.65]], grid: [['snare', 'x,,,x,,,', 0.45], ['cymbal', 'X.......', 0.3], ['drum', 'x...x...', 0.35], ['horn', '.x.x', 0.3]] },
    ] },
    win: { score: 'march', vol: 1.8, fresh: true, last: true, form: [{ s: 'A', from: 4, lead: [['trumpet', -12, 0.6], ['glock', 12, 0.3]], bass: [['trombone', 0, 0.55]], grid: [['cymbal', 'X.......', 0.25]], slow: 1.2 }] },
    // 翌朝。同じワルツをオルゴールでゆっくり
    morning: { score: 'wave', speed: 0.6, vol: 2, form: [
      { s: 'A', lead: [['box', 0, 0.6]], grid: [] },
      { s: 'A', lead: [['clarinet', -12, 0.45]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1..', 0.2]] },
    ] },
  },
  band: {
    accordion: { long: { lo: 43, hi: 93, sec: 3, voices: 3, spread: 16, vib: 3, attack: 0.03, amp: (k) => (k % 2 ? 1 : 0.55) / k ** 0.95 }, seat: [0.2, 0.3, 0.35], centre: 64 },
  },
  sounds: {
    goal: (s, t) => { [466, 587, 698, 932].forEach((f, i) => s.voice('glass', f, t + i * 0.12, 1.6, 0.7)); },
    check: (s, t) => [698, 880, 1047].forEach((f, i) => s.voice('box', f, t + i * 0.08, 1, 0.8)),
    ride: (s, t) => [0, 0.12, 0.24].forEach((d) => s.burst(t + d, 0.06, 0.2, 2600)),
    'strike:cannon': (s, t) => { s.tone(90, t, 0.45, 0.45, 'sine', 40); s.burst(t, 0.5, 0.5, 300); s.burst(t + 0.25, 0.9, 0.15, 5000); },
  },
  world: { air: ['wind', 'birds'], space: 0.3 },
  scene(mode, ball) {
    if (mode === 'won') return 'morning';
    if (mode === 'clear') return 'win';
    if (mode !== 'play') return 'arrive';
    const { x, y, z } = ball;
    if (x < -10 && y > 3) return 'boom';
    if (x < -2 && z > -24) return 'morning';
    if (z < -33 && x < 11) return 'rope';
    if (z < -28 && x < 27 && y > 0.8) return 'swing';
    if (z < -20) return 'dusk';
    if (x > 12) return 'noon';
    return 'arrive';
  },
};
