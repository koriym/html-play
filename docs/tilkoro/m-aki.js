// モーツァルト(1756-1791)ピアノ・ソナタ イ長調 K.331 第1楽章の主題と変奏。旋律は記憶で書いた(記憶・未照合)。編曲は自作
const chords = `A/36 | E/36 | F#m/18 E/18 | A/18 E/18 |
A/36 | E/36 | A/18 D/18 | E7/18 A/18 |`;
const bass = `A2/18 C#3/18 | G#2/18 E2/18 | F#2/18 E2/18 | A2/18 E2/18 |
A2/18 C#3/18 | G#2/18 E2/18 | A2/18 D3/18 | E2/18 A2/18 |`;
const inner = `E4/36 | E4/36 | C#4/18 D4/18 | E4/36 |
E4/36 | E4/36 | E4/18 F#4/18 | D4/18 C#4/18 |`;
const song = `
key: A
meter: 36
bpm: 63

[I.lead]
r/36 | r/18 E5/12 E5/6 |
[I.bass]
A2/36 | E2/36 |
[I.chords]
A/36 | E/36 |

[A.lead]
C#5/9 D5/3 C#5/6 E5/12 E5/6 | B4/9 C#5/3 B4/6 D5/12 D5/6 | A4/12 A4/6 B4/12 B4/6 | C#5/12 E5/3 D5/3 C#5/12 B4/6 |
C#5/9 D5/3 C#5/6 E5/12 E5/6 | B4/9 C#5/3 B4/6 D5/12 D5/6 | A4/12 B4/6 C#5/12 D5/6 | C#5/12 B4/6 A4/18 |
[A.counter]
${inner}
[A.bass]
${bass}
[A.chords]
${chords}

[V.lead]
C#5/3 E5/3 C#5/3 D5/3 C#5/6 E5/6 F#5/3 E5/3 D#5/3 E5/3 | B4/3 D5/3 B4/3 C#5/3 B4/6 D5/6 E5/3 D5/3 C#5/3 D5/3 | A4/3 C#5/3 E5/3 C#5/3 A4/6 B4/3 D5/3 F#5/3 D5/3 B4/6 | C#5/3 D5/3 E5/3 D5/3 C#5/3 D5/3 C#5/3 B#4/3 C#5/6 B4/6 |
C#5/3 E5/3 C#5/3 D5/3 C#5/6 E5/6 F#5/3 E5/3 D#5/3 E5/3 | B4/3 D5/3 B4/3 C#5/3 B4/6 D5/6 E5/3 D5/3 C#5/3 D5/3 | A4/12 B4/3 C#5/3 B4/6 C#5/6 D5/3 F#5/3 | E5/3 C#5/3 D5/3 B4/3 A4/6 C#5/3 E5/3 A5/12 |
[V.counter]
${inner}
[V.bass]
${bass}
[V.chords]
${chords}
`;
// 夕立: 同じ主題を短調で
const rain = `
key: Am
meter: 36
bpm: 63

[M.lead]
C5/9 D5/3 C5/6 E5/12 E5/6 | B4/9 C5/3 B4/6 D5/12 D5/6 | A4/12 A4/6 B4/12 B4/6 | C5/12 E5/3 D5/3 C5/12 B4/6 |
C5/9 D5/3 C5/6 E5/12 E5/6 | B4/9 C5/3 B4/6 D5/12 D5/6 | A4/12 B4/6 C5/12 D5/6 | C5/12 B4/6 A4/18 |
[M.counter]
E4/36 | E4/36 | C4/18 D4/18 | E4/36 |
E4/36 | E4/36 | E4/18 F4/18 | D4/18 C4/18 |
[M.bass]
A2/18 C3/18 | G#2/18 E2/18 | F2/18 E2/18 | A2/18 E2/18 |
A2/18 C3/18 | G#2/18 E2/18 | A2/18 D3/18 | E2/18 A2/18 |
[M.chords]
Am/36 | E/36 | F/18 E/18 | Am/18 E/18 |
Am/36 | E/36 | Am/18 Dm/18 | E7/18 Am/18 |
`;
const win = `
key: A
meter: 36
bpm: 66

[A.lead]
C#5/9 D5/3 C#5/6 E5/12 E5/6 | A4/12 B4/6 C#5/12 D5/6 | C#5/12 B4/6 A4/18 | [C#5 E5 A5]/36 |
[A.bass]
A2/18 C#3/18 | A2/18 D3/18 | E2/18 A2/18 | A2/36 |
[A.chords]
A/36 | A/18 D/18 | E7/18 A/18 | A/36 |
`;
const over = `
key: Am
meter: 36
bpm: 50

[A.lead]
C5/9 D5/3 C5/6 E5/12 E5/6 | C5/12 B4/6 A4/18 |
[A.bass]
A2/36 | E2/18 A2/18 |
[A.chords]
Am/36 | E/18 Am/18 |
`;
export default {
  score: { start: song, field: song, trays: song, mill: song, rain, sunset: song, win, over },
  plan: {
    // 夜明け前: クラリネットとチェロだけ、休みを多く
    start: { vol: 1.8, speed: 0.78, form: [
      { s: 'I', lead: [['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.35]] },
      { s: 'A', lead: [['clarinet', 0, 0.7]], counter: [['cellos', -12, 0.22]], bass: [['cellos', 0, 0.35]] },
      { s: 'I', bass: [['harp', 0, 0.45]] },
    ] },
    // 朝の畑と滑車: 笛とピチカート
    field: { vol: 1.8, speed: 0.95, form: [
      { s: 'A', lead: [['flute', 0, 0.65]], counter: [['cellos', -12, 0.2]], bass: [['pizz', 0, 0.55]], grid: [['harp', '135135', 0.32, 12]] },
      { s: 'V', lead: [['flute', 0, 0.55]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.55]], grid: [['pizz', '.oo.oo', 0.3, 12]] },
    ] },
    // かたむくざる: 弦の主題、二巡目は鉄琴がころがる
    trays: { vol: 1.8, speed: 1.05, form: [
      { s: 'A', lead: [['violins', 0, 0.65]], counter: [['clarinet', 0, 0.22]], bass: [['pizz', 0, 0.6]], grid: [['pizz', '.oo.oo', 0.38, 12], ['wood', 'x..x..', 0.2]] },
      { s: 'V', lead: [['glock', 12, 0.3], ['violins', 0, 0.5]], counter: [['horn', 0, 0.22]], bass: [['cellos', 0, 0.45]], grid: [['pizz', '.oo.oo', 0.35, 12], ['triangle', 'x.....', 0.2]] },
    ] },
    // 挽き臼: オーボエと木の拍
    mill: { vol: 1.8, speed: 0.98, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], counter: [['cellos', -12, 0.22]], bass: [['bassoon', 0, 0.45]], grid: [['wood', 'x.xx.x', 0.3], ['harp', '1.3.5.', 0.28, 12]] },
      { s: 'V', lead: [['clarinet', 0, 0.65]], counter: [['bassoon', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['wood', 'x.xx.x', 0.3]] },
    ] },
    // 夕立: 短調。雨つぶのハープと遠い太鼓
    rain: { vol: 1.9, speed: 1.1, form: [
      { s: 'M', lead: [['clarinet', 0, 0.7]], counter: [['cellos', -12, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['harp', '535353', 0.35, 24], ['timpani', 'x.....', 0.2]] },
      { s: 'M', lead: [['violins', 0, 0.65], ['oboe', 0, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.o.o.o', 0.35, 12], ['timpani', 'x..x..', 0.25], ['swell', 'x.....', 0.15]] },
    ] },
    // 夕映え: 同じ主題をゆったり、ホルンを重ねる
    sunset: { vol: 1.8, speed: 0.85, form: [
      { s: 'A', lead: [['horn', -12, 0.55], ['violins', 0, 0.55]], counter: [['cellos', -12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123456', 0.34, 12]] },
      { s: 'V', lead: [['flute', 0, 0.55], ['celesta', 12, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135653', 0.32, 12]] },
    ] },
    win: { vol: 1.0, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['flute', 12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135135', 0.4, 12], ['triangle', 'x.....', 0.25]] }] },
    over: { vol: 1.3, fresh: true, last: true, form: [{ s: 'A', lead: [['clarinet', 0, 0.8]], bass: [['cellos', 0, 0.45]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'start';
    if (b.vy < -6) return null;
    if (b.x > 76) return 'sunset';
    if (b.x > 59 && b.z > 33) return 'rain';
    if (b.x < 17.5 && b.y < 9) return b.x < 9 ? 'start' : 'field';
    if (b.x > 36 && b.z > 22) return 'mill';
    return 'trays';
  },
  sounds: {
    goal: (s, t) => { [57, 61, 64, 69, 73, 76, 81, 85, 88].forEach((n, i) => s.voice('harp', 440 * 2 ** ((n - 69) / 12), t + i * 0.06, 1.6, 0.8)); s.burst(t, 0.3, 0.2, 500); },
    hit: (s, t, v) => { const k = Math.min(v / 9, 1); s.tone(392, t, 0.08, k * 0.3, 'triangle', 300); s.burst(t, 0.03, k * 0.2, 2200); },
    bump: (s, t) => { s.tone(147, t, 0.22, 0.32, 'sine', 90); s.burst(t, 0.04, 0.18, 700); },
    tip: (s, t) => { s.tone(520, t, 0.09, 0.22, 'triangle', 390); for (let i = 0; i < 5; i++) s.burst(t + 0.02 + i * 0.035, 0.02, 0.08, 3800); },
    strike: (s, t) => { s.tone(98, t, 0.5, 0.45, 'sine', 55); s.burst(t, 0.08, 0.35, 900); },
    check: (s, t) => [1319, 1760, 2217].forEach((f, i) => s.tone(f, t + i * 0.08, 0.7, 0.1, 'sine')),
    fall: (s, t) => { s.tone(620, t, 0.6, 0.16, 'sine', 180); s.tone(165, t + 0.1, 0.5, 0.2, 'triangle'); },
    timeup: (s, t) => [0, 0.35, 0.6, 0.78].forEach((d) => { s.tone(330, t + d, 0.22, 0.3, 'sine', 180); s.burst(t + d, 0.04, 0.25, 1800); }),
  },
  world: { air: ['wind', 'birds'], space: 0.32 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
};
