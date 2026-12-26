// 潮の面の曲。ドビュッシー「沈める寺」(干潟・崖の上・到着)とフォーレ「パヴァーヌ」(町)。記憶から書いた譜
export default {
  score: {
    // 沈める寺の冒頭。低い持続音の上を、4度と5度の重なりが上っていく
    main: `
key: C
meter: 72
bpm: 66

[A.lead]
[G3 D4 G4]/24 [A3 E4 A4]/24 [D4 A4 D5]/24 | [G3 D4 G4]/24 [A3 E4 A4]/24 [E4 B4 E5]/24 | D4/12 E4/12 B4/12 B4/36 | _/48 r/24 |
[A.counter]
r/72 | r/72 | r/24 r/24 D6/12 B5/12 | E6/48 r/24 |
[A.bass]
[G1 G2]/72 | [E2 B2]/72 | [C2 G2]/72 | [C2 G2]/72 |
[A.chords]
G/72 | Em/72 | C/72 | C/72 |

[B.lead]
[G4 D5 G5]/24 [A4 E5 A5]/24 [D5 A5 D6]/24 | [B4 F#5 B5]/48 [A4 E5 A5]/24 | D5/12 E5/12 B5/12 B5/36 | _/36 A5/12 G5/12 E5/12 |
[B.bass]
[G2 D3]/72 | [B1 F#2]/72 | [E2 B2]/72 | [A1 E2]/72 |
[B.chords]
G/72 | Bm/72 | Em/72 | Am7/72 |
`,
    // 町はパヴァーヌ。笛の主題を弦のはじく音で支える
    town: `
key: F#m
meter: 48
bpm: 76

[A.lead]
C#5/30 B4/6 A4/12 | B4/12 C#5/6 B4/6 A4/12 G#4/12 | F#4/12 G#4/6 A4/6 B4/12 C#5/12 | G#4/36 r/12 |
D5/30 C#5/6 B4/12 | C#5/12 D5/6 C#5/6 B4/12 A4/12 | B4/12 C#5/6 D5/6 G#4/12 B4/12 | F#4/36 r/12 |
[A.bass]
F#2/24 C#3/24 | B1/24 E2/24 | D2/24 A2/24 | C#2/24 G#2/24 |
B1/24 F#2/24 | A2/24 D2/24 | C#2/24 C#3/24 | F#2/48 |
[A.chords]
F#m/48 | Bm7/24 E7/24 | D/48 | C#7/48 |
Bm/48 | A/24 D/24 | C#7/48 | F#m/48 |

[B.lead]
E5/30 D5/6 C#5/12 | D5/12 E5/6 D5/6 C#5/12 B4/12 | C#5/12 B4/6 C#5/6 D5/12 E5/12 | F#5/36 E5/12 |
[B.bass]
A2/24 E3/24 | D3/24 G2/24 | F#2/24 B1/24 | B1/24 C#2/24 |
[B.chords]
A/48 | Dmaj7/24 G/24 | F#m/24 Bm/24 | Bm7/24 C#7/24 |
`,
    // 沈める寺の鐘の主題。和音を平行に動かし、低いドを鳴らしつづける
    bells: `
key: C
meter: 72
bpm: 72

[A.lead]
[C5 E5 G5 C6]/24 [D5 F5 A5 D6]/24 [G5 B5 D6 G6]/24 | [G5 B5 D6]/36 [F5 A5 C6]/12 [E5 G5 B5]/24 | [D5 F5 A5]/24 [C5 E5 G5]/24 [D5 F5 A5]/24 | [E5 G5 B5]/48 [D5 F5 A5]/24 |
[C5 E5 G5]/24 [D5 F5 A5]/24 [A5 C6 E6]/24 | [G5 B5 D6]/48 [E5 G5 B5]/24 | [F5 A5 C6]/24 [E5 G5 B5]/24 [D5 F5 A5]/24 | [C5 E5 G5 C6]/72 |
[A.bass]
[C2 C3]/72 | [C2 C3]/72 | [C2 G2]/72 | [C2 G2]/72 |
[C2 C3]/72 | [C2 G2]/72 | [C2 G2]/72 | [C2 G2 C3]/72 |
[A.chords]
C/72 | G/72 | Dm/72 | Em/72 |
C/72 | G/72 | F/72 | C/72 |
`,
  },
  plan: {
    main: {
      vol: 0.95,
      form: [
        { s: 'A', lead: [['harp', 0, 0.7], ['pad', 0, 0.5]], counter: [['box', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.....3.....', 0.22]] },
        { s: 'B', lead: [['choir', -12, 0.55], ['harp', 0, 0.5]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.2.3.4.5.4.', 0.22]] },
        { s: 'A', lead: [['flute', 12, 0.45], ['pad', 0, 0.5]], counter: [['glock', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.....5.....', 0.2]] },
        { s: 'B', lead: [['violins', -12, 0.55], ['choir', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.1.3.', 0.25], ['timpani', 'o...........', 0.25]] },
        { s: 'A', lead: [['harp', 0, 0.6], ['pad', 0, 0.45]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1...3...5...', 0.2]] },
      ],
    },
    town: {
      score: 'town',
      form: [
        { s: 'A', lead: [['flute', 0, 0.9]], bass: [['pizz', 0, 0.7]], grid: [['pizz', '..x...x.', 0.35]] },
        { s: 'B', lead: [['oboe', 0, 0.7]], bass: [['pizz', 0, 0.75]], grid: [['pizz', '..x.,.x.', 0.35], ['triangle', 'x.......', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.6], ['flute', 12, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['harp', '1.3.2.3.', 0.35]] },
      ],
    },
    top: {
      score: 'bells', vol: 0.85,
      form: [
        { s: 'A', lead: [['choir', -12, 0.6], ['harp', 0, 0.4]], bass: [['cellos', 0, 0.5]], grow: true },
        { s: 'A', lead: [['horn', -24, 0.5], ['violins', 0, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['box', 'x.....,.....', 0.3]] },
      ],
    },
    // 到着。鐘の主題を全奏で
    win: {
      score: 'bells', fresh: true, last: true,
      form: [{ s: 'A', lead: [['violins', 0, 0.75], ['horn', -24, 0.55], ['box', 0, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.....,.....', 0.4], ['swell', 'x...........', 0.3]] }],
    },
  },
  // 浜と杭道は「沈める寺」、町はパヴァーヌ、踏み車から上は鐘
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 8.2 || (ball.x < 8 && ball.z < 8)) return 'top';
    return ball.z < 15.5 ? 'town' : 'main';
  },
  band: {
    choir: { long: { lo: 48, hi: 81, sec: 4, voices: 8, spread: 16, vib: 12, attack: 0.25, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.5, 0.6], centre: 64 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
  },
  world: { air: ['sea', 'wind', 'birds'], space: 0.55 },
};
