// 曲はどれも記憶から書き、楽譜と照合していない。$S/music/want-mitsurin.md を参照。
export default {
  score: {
    // ドビュッシー「牧神の午後への前奏曲」の冒頭の笛（9/8）
    main: `
key: E
meter: 54
bpm: 62

[A.lead]
C#5/21 C5/3 B4/3 A#4/3 A4/3 G#4/3 G4/9 G#4/3 A4/3 A#4/3 | B4/3 C5/3 C#5/15 C5/3 B4/3 A#4/3 A4/3 G#4/3 G4/9 G#4/3 A#4/6 | C#5/18 E5/18 D#5/6 B4/6 C#5/6 | G#4/18 A#4/6 B4/6 C#5/24 |
[A.bass]
r/54 | r/54 | E3/27 B2/27 | A2/27 B2/27 |
[A.chords]
C#m7/54 | A#m7/54 | Emaj7/27 E6/27 | Amaj7/27 B9/27 |

[B.lead]
C#5/27 E5/9 D#5/9 B4/9 | G#5/18 F#5/9 E5/9 C#5/18 | B4/9 C#5/9 E5/9 F#5/27 | E5/36 r/18 |
[B.counter]
G#4/54 | A4/54 | B4/27 A4/27 | G#4/54 |
[B.bass]
C#3/27 G#2/27 | F#3/27 C#3/27 | B2/27 F#2/27 | E2/54 |
[B.chords]
C#m7/54 | F#m7/54 | B9/54 | Emaj7/54 |
`,
    // オードウェイ「旅愁」
    lion: `
key: C
meter: 48
bpm: 66

[A.lead]
G4/18 E4/6 G4/12 C5/12 | A4/12 C5/12 G4/24 | G4/12 C4/6 D4/6 E4/12 D4/6 C4/6 | D4/48 | G4/18 E4/6 G4/12 C5/12 | A4/12 C5/12 G4/24 | G4/12 D4/6 E4/6 F4/12 E4/6 D4/6 | C4/48 |
[A.bass]
C3/24 E3/24 | F2/24 C3/24 | C3/24 G2/24 | G2/48 | C3/24 E3/24 | F2/24 C3/24 | G2/48 | C3/48 |
[A.chords]
C/48 | F/24 C/24 | C/48 | G7/48 | C/48 | F/24 C/24 | G7/48 | C/48 |

[B.lead]
A4/12 C5/12 C5/24 | B4/12 A4/12 B4/12 C5/12 | A4/6 B4/6 C5/6 A4/6 A4/6 G4/6 E4/6 C4/6 | D4/48 | G4/18 E4/6 G4/12 C5/12 | A4/12 C5/12 G4/24 | G4/12 D4/6 E4/6 F4/12 E4/6 D4/6 | C4/48 |
[B.bass]
F2/48 | G2/48 | F2/24 C3/24 | G2/48 | C3/24 E3/24 | F2/24 C3/24 | G2/48 | C3/48 |
[B.chords]
F/48 | G/48 | F/24 C/24 | G7/48 | C/48 | F/24 C/24 | G7/48 | C/48 |
`,
    // リムスキー=コルサコフ「熊蜂の飛行」。雨の中を飛ぶ
    rain: `
key: Am
meter: 48
bpm: 92

[A.lead]
E6/3 D#6/3 D6/3 C#6/3 D6/3 C#6/3 C6/3 B5/3 C6/3 B5/3 A#5/3 A5/3 G#5/3 G5/3 F#5/3 F5/3 | E5/3 D#5/3 D5/3 C#5/3 D5/3 C#5/3 C5/3 B4/3 C5/3 B4/3 A#4/3 A4/3 G#4/3 G4/3 F#4/3 F4/3 | E4/3 D#4/3 D4/3 C#4/3 D4/3 C#4/3 C4/3 B3/3 E4/3 D#4/3 D4/3 C#4/3 D4/3 C#4/3 C4/3 B3/3 | E4/3 D#4/3 D4/3 C#4/3 C4/3 F4/3 E4/3 D#4/3 E4/3 D#4/3 D4/3 C#4/3 D4/3 D#4/3 E4/3 F4/3 | A4/3 G#4/3 G4/3 F#4/3 F4/3 A#4/3 A4/3 G#4/3 A4/3 G#4/3 G4/3 F#4/3 F4/3 F#4/3 G4/3 G#4/3 | A4/3 G#4/3 G4/3 F#4/3 F4/3 A#4/3 A4/3 G#4/3 A4/3 A#4/3 B4/3 C5/3 C#5/3 C5/3 B4/3 A#4/3 | D5/3 C#5/3 C5/3 B4/3 A#4/3 D#5/3 D5/3 C#5/3 D5/3 C#5/3 C5/3 B4/3 A#4/3 B4/3 C5/3 C#5/3 | E5/3 D#5/3 D5/3 C#5/3 C5/3 F5/3 E5/3 D#5/3 E5/3 D#5/3 D5/3 C#5/3 D5/3 D#5/3 E5/3 F5/3 |
[A.counter]
r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 | r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 | r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 | r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 r/6 [C4 E4]/6 | r/6 [D4 F4]/6 r/6 [D4 F4]/6 r/6 [D4 F4]/6 r/6 [D4 F4]/6 | r/6 [D4 F4]/6 r/6 [D4 F4]/6 r/6 [D4 F4]/6 r/6 [D4 F4]/6 | r/6 [A#3 D4]/6 r/6 [A#3 D4]/6 r/6 [A#3 D4]/6 r/6 [A#3 D4]/6 | r/6 [G#3 D4]/6 r/6 [G#3 D4]/6 r/6 [G#3 D4]/6 r/6 [G#3 D4]/6 |
[A.bass]
A2/6 r/6 E3/6 r/6 A2/6 r/6 E3/6 r/6 | A2/6 r/6 E3/6 r/6 A2/6 r/6 E3/6 r/6 | A2/6 r/6 E3/6 r/6 A2/6 r/6 E3/6 r/6 | A2/6 r/6 E3/6 r/6 A2/6 r/6 E3/6 r/6 | D3/6 r/6 A2/6 r/6 D3/6 r/6 A2/6 r/6 | D3/6 r/6 A2/6 r/6 D3/6 r/6 A2/6 r/6 | G2/6 r/6 D3/6 r/6 G2/6 r/6 D3/6 r/6 | E3/6 r/6 B2/6 r/6 E3/6 r/6 B2/6 r/6 |
[A.chords]
Am/48 | Am/48 | Am/48 | Am/48 | Dm/48 | Dm/48 | Gm/48 | E7/48 |
`,
  },
  plan: {
    // 部屋と葉の上: 笛ひとつから、弦とハープが重なる
    main: {
      vol: 1.4,
      form: [
        { s: 'A', lead: [['flute', 0, 0.85]], grid: [['harp', '1.......', 0.25]] },
        { s: 'B', lead: [['oboe', 0, 0.6], ['violins', 0, 0.35]], counter: [['clarinet', 0, 0.4]], bass: [['pizz', 0, 0.6]], grid: [['harp', '123456789', 0.35]] },
        { s: 'A', lead: [['flute', 0, 0.7], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.5]], grid: [['horn', 'x--------', 0.25], ['harp', '1.3.5.3.5', 0.3]] },
        { s: 'B', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '135789753', 0.4], ['triangle', 'x........', 0.4]], grow: true },
      ],
    },
    // 眠るライオンの背: ゆっくり低く
    lion: {
      vol: 1.45,
      form: [
        { s: 'A', lead: [['clarinet', 0, 0.7]], bass: [['cellos', 0, 0.55]], grid: [['pizz', '.x.x', 0.35]] },
        { s: 'B', lead: [['violins', 0, 0.55], ['celesta', 12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['harp', '.x.x', 0.35]] },
      ],
    },
    // 雨と虎: 低弦とティンパニ
    rain: {
      form: [
        { s: 'A', lead: [['violins', 0, 0.55]], counter: [['pizz', 0, 0.45]], bass: [['pizz', 0, 0.65]], grid: [['drum', '....,...', 0.3]] },
        { s: 'A', lead: [['violins', 0, 0.65], ['celesta', 12, 0.25]], counter: [['pizz', 0, 0.45], ['harp', 0, 0.25]], bass: [['cellos', 0, 0.65]], grid: [['tambourine', 'x.,.x.,.', 0.2]] },
        { s: 'A', lead: [['violins', 0, 0.75], ['celesta', 12, 0.3]], counter: [['horn', 0, 0.3]], bass: [['cellos', 0, 0.7], ['trombone', 0, 0.25]], grid: [['timpani', 'o...,...', 0.35]], grow: true },
      ],
    },
    // 月の砂と大きな花: 旅愁を笛とチェレスタで
    moon: {
      score: 'lion', speed: 0.92, vol: 1.6,
      form: [
        { s: 'A', lead: [['flute', 0, 0.7], ['celesta', 12, 0.3]], grid: [['harp', '1.3.', 0.3]] },
        { s: 'B', lead: [['flute', 0, 0.7]], bass: [['cellos', 0, 0.45]], grid: [['glock', '..5.', 0.2], ['harp', '1234', 0.3]] },
      ],
    },
    win: {
      score: 'main', fresh: true, last: true,
      form: [{ s: 'B', lead: [['flute', 12, 0.6], ['violins', 0, 0.75]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '123456789', 0.45], ['glock', 'x........', 0.35]] }],
    },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    const { x, z } = ball;
    if (z > 29 && x < 0) return 'moon';
    if (z > 9 && x < -1) return 'rain';
    if (z < 8 && x < 9) return 'lion';
    return 'main';
  },
  sounds: {
    goal: (s, t) => [554, 659, 831, 988, 1109].forEach((f, i) => s.voice('glass', f, t + i * 0.16, 1.6, 0.8)),
    gust: (s, t) => [831, 932, 1109].forEach((f, i) => s.voice('flute', f, t + i * 0.18, 0.6, 0.5)),
    strike: (s, t) => { s.tone(110, t, 0.5, 0.35, 'sawtooth', 70); s.burst(t, 0.35, 0.25, 500); },
    check: (s, t) => [659, 831].forEach((f, i) => s.voice('harp', f, t + i * 0.1, 1, 0.9)),
  },
  world: { air: ['birds', 'crickets'], space: 0.4 },
};
