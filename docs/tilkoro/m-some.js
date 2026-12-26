// グリーグ「アニトラの踊り」(『ペール・ギュント』第1組曲、北アフリカの場面の曲)。旋律は記憶で、譜面と未照合。編曲は自作
const dance = `
key: Am
meter: 36
bpm: 132

[I.lead]
r/12 E4/12 E4/12 | r/12 E4/12 E4/12 | r/12 F4/12 E4/12 | r/12 E4/12 E4/12 |
[I.bass]
A2/36 | A2/36 | D3/36 | E3/36 |
[I.chords]
Am/36 | Am/36 | Dm/36 | E/36 |

[A.lead]
E5/12 r/6 F5/6 E5/12 | D#5/6 E5/6 A5/12 E5/12 | F5/6 E5/6 D5/12 C5/12 | B4/24 r/12 |
C5/12 r/6 D5/6 C5/12 | B4/6 C5/6 F5/12 C5/12 | E5/6 D5/6 C5/12 B4/12 | A4/24 r/12 |
[A.counter]
C4/36 | C4/36 | A3/36 | G#3/36 |
A3/36 | D4/36 | G#3/36 | A3/36 |
[A.bass]
A2/12 E3/12 E3/12 | A2/12 E3/12 E3/12 | D3/12 A3/12 A3/12 | E2/12 B2/12 B2/12 |
A2/12 E3/12 E3/12 | D3/12 A3/12 A3/12 | E2/12 B2/12 B2/12 | A2/12 E3/12 r/12 |
[A.chords]
Am/36 | Am/36 | Dm/36 | E/36 |
Am/36 | Dm/36 | E7/36 | Am/36 |

[B.lead]
G4/12 B4/12 D5/12 | G5/24 F5/12 | E5/12 C5/12 A4/12 | F5/24 E5/12 |
D5/12 B4/12 G#4/12 | E5/24 D5/12 | C5/12 B4/12 G#4/12 | A4/36 |
[B.counter]
B3/36 | D4/36 | C4/36 | C4/36 |
B3/36 | G#3/36 | G#3/36 | C4/36 |
[B.bass]
G2/12 D3/12 D3/12 | G2/12 D3/12 D3/12 | A2/12 E3/12 E3/12 | F2/12 C3/12 C3/12 |
E2/12 B2/12 B2/12 | E2/12 B2/12 B2/12 | E2/12 B2/12 B2/12 | A2/12 E3/12 r/12 |
[B.chords]
G/36 | G7/36 | Am/36 | F/36 |
E/36 | E7/36 | E7/36 | Am/36 |
`;
const win = `
key: A
meter: 36
bpm: 120

[A.lead]
E5/12 r/6 F#5/6 E5/12 | D#5/6 E5/6 A5/12 C#6/12 | B5/6 A5/6 F#5/12 G#5/12 | [C#5 E5 A5]/36 |
[A.bass]
A2/12 E3/12 E3/12 | A2/12 E3/12 E3/12 | E2/12 B2/12 B2/12 | A2/36 |
[A.chords]
A/36 | A/36 | E7/36 | A/36 |
`;
const over = `
key: Am
meter: 36
bpm: 84

[A.lead]
E5/12 r/6 F5/6 E5/12 | C5/12 B4/12 G#4/12 | A4/36 |
[A.bass]
A2/36 | E2/36 | A2/36 |
[A.chords]
Am/36 | E/36 | Am/36 |
`;
export default {
  score: { start: dance, alley: dance, souk: dance, cloth: dance, dye: dance, roof: dance, night: dance, win, over },
  plan: {
    // 題の面：ハープと弦がそっと刻む
    start: { vol: 1.8, speed: 0.6, form: [
      { s: 'I', lead: [['harp', 0, 0.6]], bass: [['cellos', 0, 0.35]] },
      { s: 'A', lead: [['flute', 0, 0.6]], counter: [['cellos', 0, 0.25]], bass: [['harp', 0, 0.6]] },
    ] },
    // 早朝の路地：クラリネットがゆっくり
    alley: { vol: 1.8, speed: 0.68, form: [
      { s: 'I', lead: [['pizz', 0, 0.45]], bass: [['pizz', 0, 0.45]] },
      { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.45]], grid: [['harp', '1.3.5.', 0.3, 12]] },
      { s: 'A', lead: [['flute', 0, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.4]] },
    ] },
    // 香辛料の市：オーボエと弦の爪弾き、タンバリン
    souk: { vol: 1.8, speed: 0.9, form: [
      { s: 'A', lead: [['oboe', 0, 0.75]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['tambourine', '..x...', 0.25], ['pizz', '..o.o.', 0.35, 12]] },
      { s: 'B', lead: [['violins', 0, 0.55]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['tambourine', 'x.x.x.', 0.2]] },
    ] },
    // 布の屋根：ハープの分散和音の上をすべる
    cloth: { vol: 1.8, speed: 0.82, form: [
      { s: 'B', lead: [['flute', 12, 0.55]], counter: [['cellos', 0, 0.35]], bass: [['pizz', 0, 0.4]], grid: [['harp', '123456', 0.35, 12]] },
      { s: 'A', lead: [['violins', 0, 0.5]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.45]], grid: [['harp', '135653', 0.3, 12]] },
    ] },
    // 染め場：昼の全員。二巡目は鉄琴がきらめく
    dye: { vol: 1.8, form: [
      { s: 'A', lead: [['violins', 0, 0.75], ['oboe', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '..o.o.', 0.4, 12], ['tambourine', '..x.x.', 0.28], ['triangle', 'x.....', 0.2]] },
      { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.35]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '..o.o.', 0.4, 12], ['tambourine', 'x.x.x.', 0.22]] },
      { s: 'A', lead: [['clarinet', 0, 0.65], ['glock', 12, 0.3]], counter: [['cellos', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.', 0.35, 12], ['drum', 'x.....', 0.2]] },
    ] },
    // 夕焼けの屋上：ホルンとフルートがのびやかに
    roof: { vol: 1.8, speed: 0.72, form: [
      { s: 'B', lead: [['horn', -12, 0.6], ['violins', 0, 0.4]], counter: [['cellos', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.5.', 0.35, 12]] },
      { s: 'A', lead: [['flute', 0, 0.6]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.3, 12]] },
    ] },
    // 夜の中庭：チェレスタが静かに回る
    night: { vol: 1.9, speed: 0.6, form: [
      { s: 'I', lead: [['celesta', 12, 0.45]], bass: [['cellos', 0, 0.35]] },
      { s: 'A', lead: [['celesta', 0, 0.75]], counter: [['clarinet', 0, 0.25]], bass: [['harp', 0, 0.55]] },
      { s: 'B', lead: [['flute', 0, 0.55]], counter: [['cellos', 0, 0.35]], bass: [['harp', 0, 0.5]], grid: [['celesta', '1.3.5.', 0.25, 12]] },
    ] },
    win: { vol: 0.9, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.4, 12], ['triangle', 'x.....', 0.3], ['cymbal', 'x.....', 0.15]] }] },
    over: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['cellos', 0, 0.45]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.x > 38.5 && b.z > 28.5) return 'night';
    if (b.x > 16.5 && b.z > 20 && b.y > 9.8) return 'roof';
    if (b.z > 30 && b.x < 16.5) return 'dye';
    if (b.z > 12 && b.y < 11) return 'cloth';
    if (b.x > 16 && b.z < 14) return 'souk';
    return 'alley';
  },
  sounds: {
    goal: (s, t) => { [57, 61, 64, 69, 73, 76, 81, 85, 88].forEach((n, i) => s.voice('harp', 440 * 2 ** ((n - 69) / 12), t + i * 0.06, 1.6, 0.8)); [1760, 2217, 2637].forEach((f, i) => s.tone(f, t + 0.6 + i * 0.09, 1.1, 0.07, 'sine')); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(330, t, 0.1, k * 0.3, 'triangle', 250); s.burst(t, 0.03, k * 0.2, 1800); },
    bump: (s, t) => { s.tone(196, t, 0.2, 0.3, 'sine', 98); s.burst(t, 0.04, 0.2, 900); },
    check: (s, t) => [1319, 1760, 2217].forEach((f, i) => s.tone(f, t + i * 0.08, 0.7, 0.1, 'sine')),
    splash: (s, t) => { s.burst(t, 0.45, 0.45, 1300); s.tone(160, t, 0.35, 0.2, 'sine', 60); },
    hop: (s, t) => s.tone(300, t, 0.18, 0.2, 'sine', 620),
    float: (s, t) => [880, 1109, 1319, 1760].forEach((f, i) => s.tone(f, t + i * 0.05, 0.9, 0.05, 'sine')),
    tick: (s, t) => s.tone(950, t, 0.05, 0.18, 'triangle', 700),
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.tone(165, t + 0.1, 0.5, 0.2, 'triangle'); },
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(330, t + d, 0.22, 0.3, 'sine', 180); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['wind', 'birds'], space: 0.34 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
};
