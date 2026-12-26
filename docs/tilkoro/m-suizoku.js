// 水族館の曲。ドビュッシー「小組曲」の「小舟にて」。旋律は記憶で書いていて、原譜と照合していない。編曲は自前
export default {
  score: {
    main: `
key: G
meter: 36
bpm8: 150

[A.lead]
D5/18 B4/6 D5/6 G5/6 | F#5/18 E5/12 D5/6 | E5/18 G4/6 B4/6 E5/6 | D5/36 | C5/18 E5/6 G5/6 B5/6 | A5/18 F#5/12 D5/6 | E5/12 C5/6 A4/12 F#5/6 | G5/36 |
[A.counter]
B4/36 | A4/36 | G4/36 | F#4/36 | G4/36 | F#4/36 | E4/18 C4/18 | B3/36 |
[A.bass]
G2/36 | D3/36 | E3/36 | B2/36 | C3/36 | D3/36 | A2/18 D3/18 | G2/36 |
[A.chords]
G/36 | D/36 | Em/36 | Bm/36 | C/36 | D/36 | Am/18 D7/18 | G/36 |

[B.lead]
B4/12 C5/6 D5/12 E5/6 | F#5/18 D5/18 | C5/12 D5/6 E5/12 G5/6 | F#5/36 | E5/12 F#5/6 G5/12 A5/6 | B5/18 G5/18 | A5/12 E5/6 F#5/12 C5/6 | D5/36 |
[B.counter]
G4/36 | A4/36 | E4/36 | A4/36 | G4/36 | D5/36 | C5/18 A4/18 | B4/18 C5/18 |
[B.bass]
E3/36 | B2/36 | A2/36 | D3/36 | C3/36 | B2/36 | A2/36 | D3/36 |
[B.chords]
Em/36 | Bm/36 | Am/36 | D/36 | C/36 | Bm/36 | Am/36 | D7/36 |
`,
    win: `
key: G
meter: 36
bpm8: 170

[A.lead]
D5/6 G5/6 B5/6 D6/18 | C6/12 A5/6 F#5/12 A5/6 | [B4 D5 G5]/36 |
[A.bass]
G2/36 | D3/36 | G2/36 |
[A.chords]
G/36 | D7/36 | G/36 |
`,
  },
  band: {
    voice: { long: { lo: 45, hi: 84, sec: 4, voices: 6, spread: 14, vib: 14, attack: 0.3, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 620) / 0.55) ** 2)) + 0.45 * Math.exp(-((Math.log2(f / 1100) / 0.35) ** 2)) + 0.12) / k }, seat: [-0.1, 0.45, 0.75], centre: 64 },
  },
  plan: {
    main: {
      vol: 1.3,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123432', 0.45]] },
        { s: 'A', lead: [['clarinet', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '123432', 0.4]] },
        { s: 'B', lead: [['oboe', 0, 0.6]], counter: [['voice', 0, 0.3]], bass: [['pizz', 0, 0.65]], grid: [['harp', '1.3.5.', 0.45]] },
      ],
    },
    ice: {
      vol: 1.25,
      score: 'main',
      speed: 1.12,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.85]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1.3.4.', 0.35], ['triangle', 'x.....', 0.25]] },
        { s: 'A', lead: [['flute', 0, 0.6], ['box', 12, 0.45]], counter: [['clarinet', 0, 0.3]], bass: [['pizz', 0, 0.7]], grid: [['pizz', '1.2.3.', 0.35]] },
        { s: 'B', lead: [['celesta', 0, 0.8]], bass: [['bassoon', 0, 0.45]], grid: [['harp', '123432', 0.35]] },
      ],
    },
    jelly: {
      vol: 1.25,
      score: 'main',
      speed: 0.78,
      form: [
        { s: 'B', lead: [['voice', 0, 0.55], ['harp', 0, 0.5]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.4], ['celesta', '..4..3', 0.3, 12]] },
        { s: 'A', lead: [['celesta', 0, 0.6]], counter: [['voice', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['harp', '654321', 0.4]] },
        { s: 'B', lead: [['flute', 0, 0.55]], counter: [['voice', 0, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123456', 0.4]] },
      ],
    },
    tank: {
      vol: 1.25,
      score: 'main',
      speed: 0.9,
      form: [
        { s: 'A', lead: [['horn', -12, 0.7]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.4], ['timpani', 'o.....', 0.25]], grow: true },
        { s: 'A', lead: [['violins', 0, 0.8]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.75]], grid: [['harp', '12345678', 0.45], ['timpani', 'o..o..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 0, 0.5]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123456', 0.45], ['swell', 'x', 0.3]] },
      ],
    },
    roof: {
      vol: 1.2,
      score: 'main',
      speed: 1.0,
      form: [
        { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['voice', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.4]] },
        { s: 'A', lead: [['violins', 0, 0.65]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '123432', 0.4]] },
      ],
    },
    dawn: {
      vol: 1.2,
      score: 'main',
      speed: 1.05,
      form: [
        { s: 'A', lead: [['violins', 0, 0.8], ['flute', 0, 0.55]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '12345678', 0.45], ['triangle', 'x..x..', 0.25]] },
        { s: 'B', lead: [['violins', 0, 0.7]], counter: [['voice', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.45]] },
        { s: 'A', lead: [['oboe', 0, 0.65]], counter: [['violins', 0, 0.3]], bass: [['pizz', 0, 0.6]], grid: [['harp', '123432', 0.4]] },
      ],
    },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['flute', 0, 0.6], ['celesta', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456', 0.5], ['triangle', 'x..x..', 0.35]] }] },
    over: { score: 'main', speed: 0.6, fresh: true, last: true, form: [{ s: 'A', bars: 4, lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1..3..', 0.4]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'over';
    if (mode === 'pause') return null;
    if (mode !== 'play') return 'main';
    const { x, y, z, vy } = ball;
    if (vy < -6) return null;
    if (y > 11.2 || (x < -1 && z < 20)) return x + z * 0.35 < -4 ? 'dawn' : 'roof';
    if ((z > 16.5 && y < 3.6) || (z > 20.5 && x < 13)) return 'tank';
    if (x > 18.5 && y < 6.3) return 'jelly';
    return x > 10.5 ? 'ice' : 'main';
  },
  world: { air: ['sea'], space: 0.65 },
  bridge: { run: 'harp', hold: [['voice', 0.25]], swell: 'swell' },
};
