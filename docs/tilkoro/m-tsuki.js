// 月への階段の曲。星の界(コンヴァースの讃美歌の節)、月光ソナタ第1楽章（ベートーヴェン）、月の光（ドビュッシー）。記憶で書き起こし、楽譜とは未照合
export default {
  score: {
    main: `
key: G
meter: 48
bpm: 92

[A.lead]
D5/18 D5/6 E5/12 D5/12 | G5/18 G5/6 B5/24 | A5/18 G5/6 E5/12 G5/12 | D5/36 r/12 | D5/18 D5/6 E5/12 D5/12 | G5/18 G5/6 B5/24 | A5/18 G5/6 F#5/12 A5/12 | G5/36 r/12 |
[A.counter]
B4/48 | D5/48 | C5/48 | B4/48 | B4/48 | D5/48 | C5/48 | B4/48 |
[A.bass]
G2/24 D3/24 | G2/24 B2/24 | C3/24 E3/24 | G2/24 D3/24 | G2/24 D3/24 | G2/24 B2/24 | D3/24 D2/24 | G2/48 |
[A.chords]
G/48 | G/48 | C/48 | G/48 | G/48 | G/48 | D7/48 | G/48 |

[B.lead]
F#5/18 F#5/6 A5/12 F#5/12 | G5/18 B5/6 D6/24 | E6/18 C6/6 B5/12 A5/12 | B5/12 A5/24 r/12 | D5/18 D5/6 E5/12 D5/12 | G5/18 G5/6 B5/24 | A5/18 G5/6 F#5/12 A5/12 | G5/36 r/12 |
[B.counter]
C5/48 | B4/48 | G4/24 D5/24 | D5/12 C5/36 | B4/48 | D5/48 | C5/48 | B4/48 |
[B.bass]
D3/24 A2/24 | G2/24 B2/24 | C3/24 D3/24 | G2/12 D3/36 | G2/24 D3/24 | G2/24 B2/24 | D3/24 D2/24 | G2/48 |
[B.chords]
D7/48 | G/48 | C/24 G/12 D7/12 | G/12 D7/36 | G/48 | G/48 | D7/48 | G/48 |
`,
    moon: `
key: C#m
meter: 48
bpm: 58

[I.lead]
r/48 | r/48 | r/48 | r/36 G#4/9 G#4/3 |
[I.bass]
[C#2 C#3]/48 | [B1 B2]/48 | A1/24 F#2/24 | G#2/48 |
[I.chords]
C#m/48 | C#m/B/48 | A/24 D/F#/24 | G#7/24 C#m/G#/12 G#7/12 |

[A.lead]
G#4/36 G#4/9 G#4/3 | G#4/24 A4/24 | G#4/24 F#4/12 B4/12 | E4/48 |
[A.bass]
[C#2 C#3]/24 G#2/24 | C#3/24 F#2/24 | B1/24 B2/24 | [E2 E3]/48 |
[A.chords]
G#7/48 | C#m/24 F#m/24 | E/B/24 B7/24 | E/48 |
`,
    clair: `
key: Db
meter: 54
bpm8: 112

[A.lead]
r/6 [F5 Ab5]/48 | _/24 [Db5 F5]/30 | [C5 Eb5]/6 [Db5 F5]/6 [C5 Eb5]/42 | [Bb4 Db5]/6 [C5 Eb5]/6 [Bb4 Db5]/42 |
[Ab4 C5]/18 [Bb4 Db5]/18 [C5 Eb5]/18 | [Db5 F5]/18 [Eb5 Gb5]/18 [F5 Ab5]/18 | [Bb5 Db6]/36 [Ab5 C6]/18 | [F5 Ab5]/54 |
[A.bass]
r/54 | F3/54 | Gb3/54 | F3/54 |
Eb3/54 | Db3/27 F3/27 | Gb2/27 Ab2/27 | Db2/54 |
[A.chords]
Db/54 | Db/54 | Ab7/54 | Bbm/54 |
Ebm7/54 | Db/27 Db/F/27 | Gbmaj7/27 Ab7/27 | Db/54 |
`,
    win: `
key: Db
meter: 48
bpm: 76

[A.lead]
Ab4/6 Db5/6 F5/6 Ab5/6 Db6/24 | [F5 Ab5]/48 |
[A.bass]
Db2/48 | Db3/48 |
[A.chords]
Db/48 | Db/48 |
`,
  },
  plan: {
    main: {
      form: [
        { s: 'A', lead: [['violins', -12, 0.8]], bass: [['pizz', 0, 0.5]], grid: [['harp', '12345432', 0.42]] },
        { s: 'B', lead: [['flute', 0, 0.6], ['violins', -12, 0.5]], counter: [['violins', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345432', 0.45], ['triangle', 'x.......', 0.25]] },
        { s: 'A', lead: [['oboe', -12, 0.65]], counter: [['horn', -12, 0.3]], bass: [['pizz', 0, 0.5]], grid: [['harp', '135.531.', 0.4]] },
        { s: 'B', lead: [['celesta', 0, 0.45], ['violins', -12, 0.65]], counter: [['clarinet', -12, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '12345678', 0.45]] },
      ],
    },
    moon: {
      score: 'moon', loop: 1,
      form: [
        { s: 'I', bass: [['cellos', 0, 0.5]], grid: [['harp', '123123123123', 0.45]] },
        { s: 'A', lead: [['horn', -12, 0.65]], bass: [['cellos', 0, 0.55]], grid: [['harp', '123123123123', 0.42]] },
        { s: 'I', lead: [['oboe', 0, 0.5]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123123123123', 0.45], ['celesta', '1.....2.....', 0.3, 12]], grow: true },
        { s: 'A', lead: [['violins', 0, 0.6], ['horn', -12, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '123123123123', 0.5]] },
      ],
    },
    clair: {
      score: 'clair', loop: 1,
      form: [
        { s: 'A', lead: [['celesta', 0, 0.6], ['violins', -12, 0.4]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.5', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.7], ['flute', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123454321', 0.45], ['glock', '1........', 0.25, 24], ['horn', 'o--------', 0.3]] },
      ],
    },
    win: { fresh: true, last: true, score: 'win', form: [{ s: 'A', lead: [['glock', 12, 0.55], ['violins', 0, 0.75]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.5], ['cymbal', 'x.......', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 42 && (ball.y > 5.3 || (Math.abs(ball.x - ball.z + 3) < 3.6 && ball.y > 1.3 && ball.x < 62.5))) return 'clair';
    return ball.x > 27 && ball.z > 30 ? 'moon' : 'main';
  },
  world: { air: ['sea', 'crickets'], space: 0.34 },
};
