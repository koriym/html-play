// 雪山の一日の曲。ギース「アマリリス」(フランスの古い舞曲)、ピアポント「ジングル・ベル」、シューベルト「アヴェ・マリア」。
// 旋律は記憶で書いた(記憶・未照合)。アマリリスの B は受けの自作句。編曲は自作
const amaryllis = `
key: C
meter: 48
bpm: 92

[V.bass]
C3/12 G3/12 C3/12 G3/12 | C3/12 G3/12 G2/12 G3/12 |
[V.chords]
C/48 | C/24 G7/24 |

[A.lead]
G5/12 A5/12 G5/12 C6/12 | G5/12 A5/12 G5/24 | A5/12 A5/12 G5/12 A5/12 | G5/12 F5/12 E5/12 D5/12 |
G5/12 A5/12 G5/12 C6/12 | G5/12 A5/12 G5/24 | A5/12 A5/12 G5/12 F5/12 | E5/12 D5/12 C5/24 |
[A.bass]
C3/24 E3/24 | C3/24 E3/24 | F3/24 C3/24 | C3/24 G2/24 |
C3/24 E3/24 | C3/24 E3/24 | F3/24 G2/24 | C3/24 C2/24 |
[A.chords]
C/48 | C/48 | F/48 | C/24 G7/24 |
C/48 | C/48 | F/24 G7/24 | C/48 |

[B.lead]
E5/12 F5/12 G5/12 G5/12 | A5/12 G5/12 E5/24 | D5/12 E5/12 F5/12 F5/12 | G5/12 F5/12 D5/24 |
E5/12 F5/12 G5/12 C6/12 | B5/12 A5/12 G5/24 | A5/12 F5/12 G5/12 D5/12 | C5/36 r/12 |
[B.bass]
C3/24 G2/24 | F2/24 C3/24 | G2/24 D3/24 | G2/24 B2/24 |
C3/24 E3/24 | E3/24 G2/24 | F3/24 G2/24 | C3/24 C3/24 |
[B.chords]
C/48 | F/24 C/24 | Dm/48 | G7/48 |
C/48 | Em/48 | F/24 G7/24 | C/48 |
`;
const bells = `
key: G
meter: 48
bpm: 144

[A.lead]
B4/12 B4/12 B4/24 | B4/12 B4/12 B4/24 | B4/12 D5/12 G4/18 A4/6 | B4/48 |
C5/12 C5/12 C5/18 C5/6 | C5/12 B4/12 B4/12 B4/6 B4/6 | B4/12 A4/12 A4/12 B4/12 | A4/24 D5/24 |
[A.bass]
G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 B2/24 |
C3/24 E3/24 | G2/24 D3/24 | A2/24 E3/24 | D3/24 F#3/24 |
[A.chords]
G/48 | G/48 | G/48 | G/48 |
C/48 | G/48 | A7/48 | D7/48 |

[B.lead]
B4/12 B4/12 B4/24 | B4/12 B4/12 B4/24 | B4/12 D5/12 G4/18 A4/6 | B4/48 |
C5/12 C5/12 C5/18 C5/6 | C5/12 B4/12 B4/12 B4/6 B4/6 | D5/12 D5/12 C5/12 A4/12 | G4/36 r/12 |
[B.counter]
D4/48 | D4/48 | D4/24 B3/24 | D4/48 |
E4/48 | D4/48 | F#4/24 E4/24 | D4/48 |
[B.bass]
G2/24 D3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 B2/24 |
C3/24 E3/24 | G2/24 D3/24 | D3/24 D2/24 | G2/24 D3/24 |
[B.chords]
G/48 | G/48 | G/48 | G/48 |
C/48 | G/48 | D7/48 | G/48 |
`;
const ave = `
key: A#
meter: 48
bpm: 54

[V.bass]
A#1/48 |
[V.chords]
A#/48 |

[A.lead]
A#4/36 A4/6 A#4/6 | D5/36 r/12 | C5/36 A#4/12 | A#4/12 r/12 r/24 |
C5/24 C5/18 D5/6 | D#5/24 D5/12 r/12 | G4/18 A4/6 A#4/12 C5/12 | A#4/24 A4/12 r/12 |
D5/18 C5/6 A#4/12 A4/12 | A#4/18 C5/6 D5/24 | D#5/36 D5/6 C5/6 | A#4/48 |
[A.counter]
D4/48 | F4/48 | F4/24 D#4/24 | D4/48 |
D#4/48 | F4/48 | D#4/48 | D4/24 C4/24 |
F4/48 | F4/48 | G4/24 D#4/24 | D4/48 |
[A.bass]
A#2/48 | G2/48 | F2/48 | A#2/48 |
C3/48 | F2/48 | D#2/48 | F2/48 |
G2/48 | A#2/48 | C3/24 F2/24 | A#2/48 |
[A.chords]
A#/48 | Gm/48 | F7/48 | A#/48 |
Cm/48 | F7/48 | D#/48 | F7/48 |
Gm/48 | A#/48 | Cm/24 F7/24 | A#/48 |
`;
export default {
  score: {
    main: amaryllis,
    run: bells,
    night: ave,
    win: `
key: A#
meter: 48
bpm: 76

[A.lead]
F4/12 A#4/12 D5/12 F5/12 | [D5 A#5]/48 |
[A.bass]
A#2/48 | A#1/48 |
[A.chords]
A#/48 | A#/48 |
`,
  },
  plan: {
    main: {
      loop: 1,
      form: [
        { s: 'V', bass: [['pizz', 0, 0.6]], grid: [['celesta', '1.2.3.2.', 0.45]], loud: 0.8 },
        { s: 'A', lead: [['celesta', 0, 1]], bass: [['pizz', 0, 0.7]], grid: [['pizz', '..x.', 0.35]] },
        { s: 'B', lead: [['celesta', 0, 0.9], ['glock', 0, 0.25]], bass: [['pizz', 0, 0.7], ['clarinet', 12, 0.3]], grid: [['pizz', '..x.', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.75], ['celesta', 0, 0.55]], bass: [['bassoon', 0, 0.55, 's']], grid: [['harp', '1.3.', 0.4]] },
      ],
    },
    frost: { score: 'main', speed: 1.08, form: [
      { s: 'A', lead: [['celesta', 0, 1], ['oboe', -12, 0.35, 's']], bass: [['bassoon', 0, 0.55, 's']], grid: [['pizz', '..x.', 0.4], ['triangle', 'x...', 0.4]] },
      { s: 'B', lead: [['glock', 0, 0.45], ['celesta', 0, 0.9]], bass: [['pizz', 0, 0.7]], grid: [['harp', '1234', 0.35]] },
    ] },
    run: { score: 'run', form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['glock', 12, 0.3]], bass: [['pizz', 0, 0.8]], grid: [['sleigh', 'x.x.x.x.', 0.55], ['clarinet', '.x.x.x.x', 0.3]] },
      { s: 'B', lead: [['trumpet', 0, 0.55], ['flute', 12, 0.4]], counter: [['horn', 0, 0.45]], bass: [['cellos', 0, 0.7, 's']], grid: [['sleigh', 'x.x.x.x.', 0.6], ['snare', '..x...x.', 0.25], ['triangle', 'x.......', 0.4]] },
    ] },
    jump: { score: 'run', speed: 0.82, form: [
      { s: 'B', lead: [['horn', -12, 0.85], ['violins', 12, 0.55]], counter: [['cellos', 0, 0.6]], bass: [['cellos', 0, 0.6], ['pizz', 0, 0.6]], grid: [['harp', '12345432', 0.45], ['sleigh', 'x...x...', 0.3], ['timpani', 'o.......', 0.45]] },
    ] },
    night: { score: 'night', loop: 1, form: [
      { s: 'V', bass: [['cellos', 0, 0.5]], grid: [['harp', '123432123432', 0.45]] },
      { s: 'A', lead: [['choir', 0, 0.55], ['violins', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123432123432', 0.5]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['celesta', 12, 0.25]], counter: [['choir', 0, 0.35], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['harp', '123432123432', 0.5]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['glock', 12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.5], ['sleigh', 'x...x...', 0.3]] }] },
  },
  band: {
    choir: { long: { lo: 48, hi: 81, sec: 4, voices: 8, spread: 16, vib: 12, attack: 0.2, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
  },
  // 玉のいる場所で曲を替える
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (b.vy < -6) return null;
    if (b.z > 24.5 && b.y < 8) return 'night';
    if (b.z > 15.5 && b.x < 6 && b.y > 3) return 'jump';
    if (b.z > 14 && b.x >= 6) return 'frost';
    if (b.x > 7 || (b.z < -3 && b.y > 18)) return 'run';
    return 'main';
  },
  world: { air: ['wind'], space: 0.35 },
};
