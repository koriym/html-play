// プールトン「オーラ・リー」と、バッハ 管弦楽組曲第3番「エア」。旋律は記憶で書いた(記憶・未照合)
export default {
  score: {
    main: `
key: C
meter: 24
bpm: 80

[P.lead]
r/12 E3/6 F3/6 |
[P.chords]
C/24 |
[A.lead]
G3/6 C4/6 B3/6 C4/6 | D4/6 A3/6 D4/12 | C4/6 B3/6 A3/6 B3/6 | C4/24 |
G3/6 C4/6 B3/6 C4/6 | D4/6 A3/6 D4/12 | C4/6 B3/6 A3/6 B3/6 | C4/18 r/6 |
[A.counter]
E4/12 E4/12 | F#4/12 F#4/12 | F4/12 F4/12 | E4/24 |
E4/12 G4/12 | F#4/12 A4/12 | F4/12 D4/12 | E4/18 r/6 |
[A.bass]
C3/12 G2/12 | D3/12 A2/12 | G2/12 D3/12 | C3/12 G2/12 |
C3/12 E3/12 | D3/12 A2/12 | G2/12 G2/12 | C3/24 |
[A.chords]
C/24 | D7/24 | G7/24 | C/24 | C/24 | D7/24 | G7/24 | C/24 |

[B.lead]
E4/6 E4/6 E4/6 E4/6 | E4/6 E4/6 E4/12 | E4/6 D4/6 C4/6 D4/6 | E4/24 |
E4/6 E4/6 F4/6 E4/6 | D4/6 A3/6 D4/12 | C4/6 B3/6 A3/6 B3/6 | C4/18 r/6 |
[B.counter]
G4/24 | G#4/24 | A4/24 | G4/12 A#4/12 |
A4/24 | F#4/24 | F4/12 D4/12 | E4/18 r/6 |
[B.bass]
C3/12 G2/12 | E3/12 B2/12 | A2/12 E3/12 | C3/12 E3/12 |
F3/12 C3/12 | D3/12 A2/12 | G2/12 G2/12 | C3/24 |
[B.chords]
C/24 | E7/24 | Am/24 | C7/24 | F/24 | D7/24 | D7/12 G7/12 | C/24 |
`,
    air: `
key: D
meter: 48
bpm: 56

[A.lead]
F#5/48 | _/12 B5/6 G5/6 E5/3 D5/3 C#5/3 D5/3 C#5/12 | A5/24 F#5/6 C5/6 B4/6 E5/6 | D#5/6 A5/6 G5/36 | G5/24 E5/6 B4/6 A4/6 D5/6 | C#5/6 G5/6 F#5/36 |
[A.counter]
A4/48 | G4/24 A4/24 | D5/24 A4/24 | B4/48 | B4/24 C#5/24 | E5/24 D5/24 |
[A.bass]
D3/6 D2/6 C#3/6 C#2/6 B2/6 B1/6 A2/6 A1/6 | G2/6 G3/6 F#3/6 E3/6 A2/6 G3/6 A2/6 A1/6 | F#2/6 F#3/6 E3/6 D3/6 D#3/6 D#2/6 B2/6 B1/6 | B2/6 B1/6 D#2/6 B1/6 E2/6 F#2/6 G2/6 G3/6 | E3/6 E2/6 G2/6 G3/6 A2/6 A1/6 F#2/6 D2/6 | A2/6 A1/6 E2/6 A1/6 D2/6 A2/6 D3/12 |
[A.chords]
D/24 Bm/24 | Em/24 A7/24 | D7/24 B7/24 | B7/24 Em/24 | Em/24 A7/24 | A7/24 D/24 |
`,
    win: `
key: C
meter: 24
bpm: 80

[A.lead]
C5/6 B4/6 A4/6 B4/6 | [E4 G4 C5]/24 |
[A.bass]
G2/12 G2/12 | C2/24 |
[A.chords]
D7/12 G7/12 | C/24 |
`,
  },
  plan: {
    // 乾いた朝。弦を薄く、笛で呼ぶ
    main: {
      score: 'main', loop: 0,
      form: [
        { s: 'P', lead: [['flute', 12, 0.7]], grid: [['pizz', ',.x.', 0.4]] },
        { s: 'A', lead: [['flute', 12, 0.75]], bass: [['pizz', 0, 0.8]], grid: [['pizz', '.x.x', 0.4]] },
        { s: 'B', lead: [['oboe', 12, 0.7]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'A', lead: [['violins', 12, 0.55]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.35]] },
        { s: 'B', loud: 1.05, lead: [['flute', 12, 0.55], ['violins', 0, 0.45]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.x', 0.4]] },
      ],
    },
    // 雨。刻みと太鼓
    rain: {
      score: 'main', speed: 1.12,
      form: [
        { s: 'A', lead: [['violins', 12, 0.65, 't']], counter: [['clarinet', 0, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['pizz', 'xxxxxxxx', 0.3], ['timpani', 'o...', 0.45]] },
        { s: 'B', lead: [['violins', 12, 0.65, 't'], ['clarinet', 0, 0.45]], bass: [['cellos', 0, 0.8]], grid: [['pizz', 'xxxxxxxx', 0.3], ['timpani', 'o.o,', 0.4]] },
      ],
    },
    // 水の中。低くゆっくり
    under: {
      score: 'air', vol: 0.95,
      form: [
        { s: 'A', lead: [['cellos', -24, 0.85]], bass: [['pizz', 12, 0.55]], grid: [['harp', '1.3.5.3.', 0.35], ['celesta', '....,...', 0.3, 12]] },
        { s: 'A', lead: [['clarinet', -12, 0.75]], counter: [['violins', -12, 0.25]], bass: [['pizz', 12, 0.55]], grid: [['harp', '13531353', 0.3]] },
      ],
    },
    // 水面へ出る。弦が歌う
    water: {
      score: 'air', speed: 1.06,
      form: [
        { s: 'A', lead: [['violins', 0, 0.75]], counter: [['flute', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.4]] },
        { s: 'A', lead: [['flute', 0, 0.75]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.4]] },
      ],
    },
    // 樹冠と夕焼け。全部の楽器ではじめの歌が帰る
    canopy: {
      score: 'main', speed: 0.94,
      form: [
        { s: 'A', lead: [['violins', 12, 0.8], ['flute', 12, 0.35]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345432', 0.35]] },
        { s: 'B', lead: [['trumpet', 0, 0.55], ['violins', 0, 0.55]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345432', 0.35], ['triangle', 'x...', 0.45]] },
        { s: 'A', lead: [['flute', 12, 0.6], ['glock', 24, 0.3]], counter: [['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.8]], grid: [['harp', '1.3.5.3.', 0.45]] },
        { s: 'B', loud: 1.1, lead: [['violins', 12, 0.8], ['horn', 0, 0.55]], counter: [['flute', 12, 0.3]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.45], ['timpani', 'o...', 0.35]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.85], ['trumpet', 0, 0.45], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345678', 0.5], ['timpani', 'o.......', 0.5]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.y > 6.6) return 'canopy';
    if (ball.z < 19 && ball.y < 4.6) return 'under';
    if (ball.z < 19 && ball.x < 8) return 'water';
    if (ball.x < 31 && ball.z > 19) return 'rain';
    return 'main';
  },
  world: { air: ['birds', 'crickets'], space: 0.4 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], swell: 'swell' },
};
