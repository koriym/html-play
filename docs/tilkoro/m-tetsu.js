// 砂漠の鉱石列車の曲。ボロディン「だったん人の踊り」娘たちの踊り、ムソルグスキー「展覧会の絵」ビドロ、
// リムスキー＝コルサコフ「シェエラザード」第1楽章の海。旋律は記憶で書いた(記憶・未照合)

const DUNE = {
  lead: `F#5/24 B4/24 | F#5/36 E5/12 | D5/12 E5/12 F#5/12 D5/12 | C#5/48 | E5/24 A4/24 | E5/36 D5/12 | C#5/12 D5/12 E5/12 C#5/12 | B4/48`,
  bass: `B2/12 F#3/12 B3/12 F#3/12 | B2/12 F#3/12 B3/12 F#3/12 | G2/12 D3/12 G3/12 D3/12 | F#2/12 C#3/12 F#3/12 C#3/12 | A2/12 E3/12 A3/12 E3/12 | A2/12 E3/12 A3/12 E3/12 | F#2/12 C#3/12 F#3/12 C#3/12 | B2/12 F#3/12 B3/12 F#3/12`,
  chords: `Bm/48 | Bm/48 | G/48 | F#/48 | A/48 | A/48 | F#m/48 | Bm/48`,
};

const BYDLO = `key: B
meter: 24
bpm: 72

[A.lead]
G#4/24 | D#5/24 | C#5/12 B4/12 | A#4/6 B4/6 C#5/12 | D#5/12 G#4/12 | B4/12 A#4/12 | G#4/24 | r/12 D#4/12 |
G#4/12 A#4/12 | B4/12 C#5/12 | D#5/18 E5/6 | D#5/12 C#5/12 | B4/12 G#4/12 | A#4/12 D#4/12 | G#4/24 | _/24

[A.bass]
G#2/12 D#2/12 | G#2/12 D#2/12 | C#3/12 G#2/12 | F#2/12 C#3/12 | B2/12 F#2/12 | D#2/12 A#2/12 | G#2/12 D#2/12 | G#2/12 D#2/12 |
G#2/12 D#2/12 | G#2/12 D#2/12 | B2/12 F#2/12 | B2/12 F#2/12 | E2/12 B2/12 | D#2/12 A#2/12 | G#2/12 D#2/12 | G#2/12 D#2/12

[A.chords]
G#m/24 | G#m/24 | C#m/24 | F#/24 | B/24 | D#/24 | G#m/24 | G#m/24 | G#m/24 | G#m/24 | B/24 | B/24 | E/24 | D#/24 | G#m/24 | G#m/24`;

const SEA = `key: E
meter: 72
bpm: 66

[A.lead]
E5/36 D5/12 C5/12 D5/12 | A#4/12 B4/60 | G#5/36 F#5/12 E5/12 F#5/12 | D5/12 D#5/60 |
B5/36 A5/12 G#5/12 A5/12 | F#5/36 G#5/12 F#5/12 D#5/12 | E5/72 | _/72

[A.bass]
E2/12 B2/12 E3/12 G#3/12 E3/12 B2/12 | E2/12 B2/12 E3/12 G#3/12 E3/12 B2/12 | C2/12 G2/12 C3/12 E3/12 C3/12 G2/12 | B1/12 F#2/12 B2/12 D#3/12 B2/12 F#2/12 |
E2/12 B2/12 E3/12 G#3/12 E3/12 B2/12 | B1/12 F#2/12 B2/12 D#3/12 B2/12 F#2/12 | E2/12 B2/12 E3/12 G#3/12 E3/12 B2/12 | E2/12 B2/12 E3/12 G#3/12 E3/12 B2/12

[A.chords]
E/72 | E/72 | C/72 | B/72 | E/72 | B/72 | E/72 | E/72`;

const score = (bpm) => `key: D
meter: 48
bpm: ${bpm}

[A.lead]
${DUNE.lead}
[A.bass]
${DUNE.bass}
[A.chords]
${DUNE.chords}`;

const R = 58;
const along = (b) => Math.atan2(b.x, R - b.z) * R;

export default {
  score: { main: score(100), night: score(72), ore: BYDLO, sea: SEA },
  plan: {
    // 夕方の出発。車輪の拍はピチカートと小太鼓
    main: { vol: 0.95, form: [
      { s: 'A', lead: [['oboe', 0, 0.85]], bass: [['pizz', 0, 0.8]], grid: [['snare', 'o.xxo.xx', 0.16]] },
      { s: 'A', lead: [['flute', 12, 0.7], ['clarinet', 0, 0.6]], bass: [['pizz', 0, 0.85]], grid: [['snare', 'o.xxo.xx', 0.2], ['triangle', '....o...', 0.25]], grow: true },
      { s: 'A', lead: [['violins', 0, 0.8]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['snare', 'o.xxo.xx', 0.18]] },
    ] },
    ore: { score: 'ore', form: [
      { s: 'A', lead: [['cellos', -24, 0.95], ['bassoon', -12, 0.6]], bass: [['pizz', 0, 0.9]], grid: [['timpani', '1...', 0.3]], grow: true },
      { s: 'A', lead: [['horn', 0, 0.85], ['violins', 0, 0.55]], bass: [['cellos', 0, 0.75]], grid: [['timpani', '1.1.', 0.35], ['snare', 'o.xx', 0.16]] },
    ] },
    // 砂嵐。ビドロを遠い笛と低い弦だけで
    storm: { score: 'ore', speed: 0.9, vol: 0.7, form: [
      { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]] },
      { s: 'A', lead: [['flute', 12, 0.55]], bass: [['pizz', 0, 0.5]], grid: [['swell', 'o...', 0.2]] },
    ] },
    night: { score: 'night', vol: 0.8, form: [
      { s: 'A', lead: [['clarinet', 0, 0.75]], grid: [['harp', '1.3.5.8.', 0.45]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.8.', 0.4]] },
    ] },
    sea: { score: 'sea', form: [
      { s: 'A', lead: [['violins', 0, 0.85]], bass: [['cellos', 0, 0.75]], grid: [['harp', '1.3.5.8.5.3.', 0.35]] },
      { s: 'A', lead: [['violins', 0, 0.85], ['horn', -12, 0.6], ['flute', 12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['harp', '1.3.5.8.5.3.', 0.4], ['cymbal', 'o.....', 0.18]], grow: true },
    ] },
    win: { score: 'sea', fresh: true, last: true, form: [
      { s: 'A', from: 4, bars: 4, lead: [['trumpet', 0, 0.6], ['violins', 0, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['timpani', '1.....', 0.4], ['glock', 'x.....', 0.25], ['cymbal', 'o.....', 0.3]] },
    ] },
  },
  scene(mode, b, want) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    const s = along(b);
    if (b.z > 56 || s >= 82) return 'sea';
    if (s >= 65) return 'night';
    if (s >= 45) return 'storm';
    if (s >= 23) return 'ore';
    return 'main';
  },
  sounds: {
    // 連結器が打ち合う音
    strike: (s, t, v) => { s.tone(150, t, 0.5, 0.35 * v, 'square', 60); s.tone(880, t, 0.35, 0.12 * v, 'triangle', 830); s.burst(t, 0.25, 0.4 * v, 900); },
  },
  world: { air: ['wind', 'rail'], space: 0.3 },
};
