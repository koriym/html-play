// ロッシーニ「どろぼうかささぎ」序曲。旋律は記憶から書いたもので、楽譜と照合していない
export default {
  score: {
    // M 行進曲(4拍子)、A 速い主題(8分の3)、B はずむ第2主題、C 上りつめる所
    main: `
key: E
meter: 48
bpm: 112

[M.lead]
r/36 B4/9 B4/3 | E5/24 E5/9 F#5/3 G#5/9 A5/3 | B5/24 B5/12 G#5/9 B5/3 | E6/18 D#6/6 C#6/12 B5/12 | A5/12 G#5/12 F#5/12 B4/9 B4/3 | F#5/24 F#5/9 G#5/3 A5/9 B5/3 | C#6/24 A5/12 F#5/9 A5/3 | G#5/18 F#5/6 E5/12 r/12 |
[M.bass]
r/48 | E2/12 B2/12 E3/12 B2/12 | E2/12 B2/12 E3/12 B2/12 | C#3/12 G#2/12 A2/12 E3/12 | B2/12 F#3/12 B2/12 r/12 | B2/12 F#3/12 B2/12 F#3/12 | A2/12 E3/12 F#3/12 C#3/12 | B2/12 B1/12 E2/12 r/12 |
[M.chords]
B7/48 | E/48 | E/48 | C#m/24 A/24 | B7/48 | B7/48 | F#m/48 | B7/24 E/24 |
`,
    odori: `
key: Em
meter: 18
bpm: 132

[A.lead]
r/12 B4/6 | E5/6 E5/6 E5/6 | E5/9 F#5/3 G5/6 | F#5/6 D#5/6 B4/6 | F#5/12 B4/6 | G5/6 G5/6 G5/6 | G5/9 A5/3 B5/6 | A5/6 F#5/6 D#5/6 | E5/12 B4/6 | E5/6 G5/6 B5/6 | E6/9 D#6/3 E6/6 | C6/6 A5/6 E5/6 | A5/12 G5/6 | F#5/3 G5/3 A5/3 G5/3 F#5/3 E5/3 | D#5/6 F#5/6 B5/6 | E5/6 r/6 E5/6 | E5/12 r/6 |
[A.bass]
r/18 | E3/6 r/12 | E3/6 r/12 | B2/6 r/12 | B2/6 r/12 | E3/6 r/12 | E3/6 r/12 | B2/6 r/12 | E3/6 r/12 | E3/6 r/12 | E3/6 r/12 | A2/6 r/12 | A2/6 r/12 | B2/6 r/12 | B2/6 r/12 | E3/6 r/12 | E3/6 r/12 |
[A.chords]
Em/18 | Em/18 | Em/18 | B7/18 | B7/18 | Em/18 | Em/18 | B7/18 | Em/18 | Em/18 | Em/18 | Am/18 | Am/18 | B7/18 | B7/18 | Em/18 | Em/18 |

[B.lead]
r/12 D5/6 | B5/12 A5/6 | G5/6 F#5/6 G5/6 | A5/9 G5/3 F#5/6 | D5/12 D5/6 | C6/12 B5/6 | A5/6 G#5/6 A5/6 | B5/9 A5/3 G5/6 | D5/12 D5/6 | E5/6 G5/6 C6/6 | B5/9 D6/3 B5/6 | A5/6 C6/6 F#5/6 | G5/12 r/6 |
[B.counter]
r/18 | D5/18 | B4/18 | C5/18 | A4/18 | D5/18 | D5/18 | D5/18 | B4/18 | C5/18 | D5/18 | C5/18 | B4/12 r/6 |
[B.bass]
r/18 | G2/6 D3/6 D3/6 | G2/6 D3/6 D3/6 | D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | D3/6 A3/6 A3/6 | G2/6 D3/6 D3/6 | G2/6 D3/6 D3/6 | C3/6 G3/6 G3/6 | D3/6 B3/6 B3/6 | D3/6 A3/6 A3/6 | G2/6 D3/6 r/6 |
[B.chords]
G/18 | G/18 | G/18 | D7/18 | D7/18 | D7/18 | D7/18 | G/18 | G/18 | C/18 | G/D/18 | D7/18 | G/18 |

[C.lead]
B4/6 C5/3 B4/3 A#4/3 B4/3 | E5/6 F#5/3 E5/3 D#5/3 E5/3 | G5/6 A5/3 G5/3 F#5/3 G5/3 | B5/12 B5/6 | C6/6 B5/3 A5/3 G5/3 F#5/3 | B5/6 A5/3 G5/3 F#5/3 E5/3 | D#5/3 E5/3 F#5/3 G5/3 A5/3 B5/3 | E6/12 r/6 |
[C.bass]
E3/6 E3/6 E3/6 | E3/6 E3/6 E3/6 | E3/6 E3/6 E3/6 | E3/6 E3/6 E3/6 | A2/6 A2/6 A2/6 | B2/6 B2/6 B2/6 | B2/6 B2/6 B2/6 | E3/12 r/6 |
[C.chords]
Em/18 | Em/18 | Em/18 | Em/18 | Am/18 | Em/B/18 | B7/18 | Em/18 |
`,
    win: `
key: E
meter: 48
bpm: 116

[A.lead]
B4/9 B4/3 E5/9 G#5/3 B5/12 G#5/9 B5/3 | E6/18 D#6/6 C#6/12 B5/12 | A5/12 F#5/12 G#5/12 B5/12 | [E5 G#5 E6]/48 |
[A.bass]
E2/12 B2/12 E3/12 B2/12 | C#3/24 A2/24 | B2/24 E3/12 B2/12 | E2/48 |
[A.chords]
E/48 | C#m/24 A/24 | B7/24 E/24 | E/48 |
`,
  },
  plan: {
    // 朝市。太鼓の連打から始まる行進曲
    main: {
      loop: 1,
      form: [
        { s: 'M', bars: 1, grid: [['snare', 'rrrr', 0.45], ['timpani', 'o...o.oo', 0.4]], grow: true },
        { s: 'M', from: 1, lead: [['clarinet', 0, 0.8], ['flute', 0, 0.35]], bass: [['pizz', 0, 0.75]], grid: [['horn', ',...,...', 0.3], ['snare', 'x.,,x.,.', 0.3]] },
        { s: 'M', from: 1, lead: [['violins', 0, 0.75], ['oboe', 0, 0.4]], bass: [['cellos', 0, 0.6, 's']], grid: [['trumpet', ',.,,,...', 0.22], ['triangle', 'x...x...', 0.5], ['timpani', 'o...f...', 0.35]] },
      ],
    },
    // 台所。速い主題
    odori: {
      score: 'odori',
      form: [
        { s: 'A', lead: [['violins', 0, 0.6, 's']], bass: [['pizz', 0, 0.75]], grid: [['harp', '.33', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.8], ['clarinet', -12, 0.45]], counter: [['bassoon', -12, 0.4]], bass: [['pizz', 0, 0.7]], grid: [['wood', 'x.,', 0.35], ['triangle', 'x..', 0.3]] },
        { s: 'A', lead: [['oboe', 0, 0.7, 's'], ['box', 12, 0.3]], bass: [['bassoon', 0, 0.55, 's']], grid: [['pizz', '.33', 0.35], ['wood', 'x..', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.65]], counter: [['horn', -12, 0.4]], bass: [['cellos', 0, 0.55, 's']], grid: [['harp', '135', 0.4], ['glock', '...|...|x..|...', 0.3]] },
      ],
    },
    // かまどと大なべ。だんだん高まる
    nabe: {
      score: 'odori', fresh: true,
      form: [
        { s: 'C', lead: [['violins', -12, 0.7], ['bassoon', -24, 0.5]], bass: [['pizz', 0, 0.6]], grid: [['timpani', 'r..', 0.25]], grow: true },
        { s: 'C', lead: [['violins', 0, 0.7, 's'], ['clarinet', 0, 0.4]], bass: [['cellos', 0, 0.65, 's']], grid: [['horn', 'x..', 0.3], ['timpani', 'o.,', 0.4]], lift: true },
        { s: 'B', lead: [['violins', 0, 0.75], ['flute', 12, 0.35], ['trumpet', -12, 0.35]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7, 's']], grid: [['trombone', ',..', 0.25], ['timpani', 'o..', 0.4], ['cymbal', 'x..|...|...|...', 0.3], ['triangle', 'x,,', 0.3]] },
      ],
    },
    // 食堂。ゆっくり、灯りの曲に
    yoru: {
      score: 'odori', speed: 0.62, vol: 0.95, fresh: true,
      form: [
        { s: 'B', lead: [['box', 0, 0.75], ['celesta', 12, 0.35]], bass: [['pizz', 0, 0.5]], grid: [['harp', '135', 0.4]] },
        { s: 'B', lead: [['violins', 0, 0.55], ['flute', 0, 0.35]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '135', 0.35], ['glock', 'x..|...', 0.25]] },
      ],
    },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.45], ['glock', 12, 0.35]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...o...', 0.45], ['cymbal', 'x.......|........|........|x.......', 0.35], ['horn', 'x...x...', 0.3]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 27 && ball.z > 39) return 'yoru';
    if (ball.z > 27) return 'nabe';
    return ball.z > 8 ? 'odori' : 'main';
  },
  world: { air: ['birds'], space: 0.25 },
  sounds: {
    'hit:wall': (s, t, v) => s.voice('glass', 392, t, 0.5, Math.min(v / 9, 1) * 0.5),
    ride: (s, t) => s.burst(t, 0.3, 0.2, 500),
    strike: (s, t) => { s.tone(220, t, 0.5, 0.35, 'triangle', 210); s.burst(t, 0.12, 0.35, 2600); },
    splash: (s, t) => s.burst(t, 0.35, 0.3, 1400),
    check: (s, t) => { s.voice('glass', 1319, t, 0.8, 0.6); s.voice('glass', 1661, t + 0.08, 0.8, 0.5); },
  },
};
