// 海賊の島。曲はすべてこの面のための自作(既存の曲は使っていない)。
// 宝の動機(主音 → 5度上 → 4度 → 3度)が嵐では短調で、洞窟では長調で戻る。
export default {
  score: {
    main: `
key: Dm
meter: 48
bpm: 112

[A.lead]
D4/12 A4/24 G4/12 | F4/18 E4/6 D4/24 | D4/12 A4/12 Bb4/12 A4/12 | G4/36 r/12 |
F4/12 C5/24 Bb4/12 | A4/18 G4/6 F4/24 | E4/12 F4/12 G4/12 E4/12 | A4/36 r/12 |
[A.counter]
r/24 D5/6 E5/6 F5/12 | r/48 | r/24 F5/6 G5/6 A5/12 | r/48 |
r/24 A5/6 G5/6 F5/12 | r/48 | r/48 | C#5/6 E5/6 A5/36 |
[A.bass]
D2/24 A2/24 | D2/24 A2/24 | Bb1/24 F2/24 | C2/24 G2/24 |
F2/24 C3/24 | D2/24 A2/24 | G2/24 E2/24 | A1/24 E2/24 |
[A.chords]
Dm/48 | Dm/48 | Bb/48 | C/48 |
F/48 | Dm/48 | Gm/24 Edim/24 | A/48 |

[B.lead]
F4/12 C5/24 A4/12 | Bb4/18 C5/6 D5/24 | C5/12 A4/12 F5/24 | E5/36 r/12 |
D5/12 F5/12 E5/12 D5/12 | C5/18 A4/6 F4/24 | G4/12 Bb4/12 D5/12 E5/12 | F5/36 r/12 |
[B.bass]
F2/24 C3/24 | Bb1/24 F2/24 | F2/24 A2/24 | C2/24 G2/24 |
Bb1/24 F2/24 | F2/24 C3/24 | G2/24 C2/24 | F2/48 |
[B.chords]
F/48 | Bb/48 | F/48 | C/48 |
Bb/48 | F/48 | Gm7/24 C7/24 | F/48 |

[C.lead]
G5/6 r/6 B5/6 D6/6 r/6 B5/6 G5/12 | A5/6 r/6 C6/6 A5/6 F5/24 | G5/6 B5/6 D6/12 E6/6 D6/6 B5/12 | C6/6 A5/6 F5/12 D5/24 |
E5/6 r/6 G5/6 B5/6 r/6 G5/6 E5/12 | F5/6 A5/6 C6/12 A5/24 | B5/6 D6/6 G5/12 A5/6 B5/6 C6/12 | D6/12 B5/12 G5/24 |
[C.bass]
G2/18 D3/6 G2/24 | F2/18 C3/6 F2/24 | G2/18 D3/6 G2/24 | F2/18 C3/6 D2/24 |
E2/18 B2/6 E2/24 | F2/18 C3/6 F2/24 | G2/18 D3/6 A2/24 | D2/24 G2/24 |
[C.chords]
G/48 | F/48 | G/48 | F/24 Dm/24 |
Em/48 | F/48 | G/24 Am/24 | D7/24 G/24 |

[D.lead]
E3/24 B3/24 | A3/12 G3/12 F#3/24 | E3/12 B3/12 C4/12 B3/12 | A#3/48 |
G3/24 D4/24 | C4/12 B3/12 A3/24 | F3/12 A3/12 C4/12 B3/12 | B3/36 r/12 |
[D.counter]
r/36 B4/6 r/6 | r/36 F#4/6 r/6 | r/36 C5/6 r/6 | r/24 A#4/6 r/6 A#4/6 r/6 |
r/36 D5/6 r/6 | r/36 A4/6 r/6 | r/36 C5/6 r/6 | r/12 B4/6 D#5/6 F#5/24 |
[D.bass]
E2/48 | B1/48 | E2/48 | F#2/48 |
G2/48 | A1/48 | F2/48 | B1/48 |
[D.chords]
Em/48 | B/48 | Em/48 | F#7/48 |
G/48 | Am/48 | F/48 | B7/48 |

[E.lead]
E5/24 G5/12 B5/12 | A5/36 F#5/12 | G5/24 E5/12 C5/12 | D5/48 |
E5/24 G5/12 C6/12 | B5/36 A5/12 | F#5/24 A5/12 D6/12 | B5/48 |
[E.bass]
C3/48 | D3/48 | A2/48 | G2/48 |
C3/48 | E3/48 | D3/48 | G2/48 |
[E.chords]
Cmaj7/48 | D/48 | Am7/48 | Gmaj7/48 |
Cmaj7/48 | Em7/48 | D/48 | G/48 |

[F.lead]
D5/12 A5/24 G5/12 | F#5/18 E5/6 D5/24 | D5/12 A5/12 B5/12 A5/12 | G5/36 F#5/6 E5/6 |
F#5/12 D6/24 C#6/12 | B5/18 A5/6 G5/24 | F#5/12 A5/12 E5/12 C#5/12 | D5/48 |
[F.counter]
F#4/48 | A4/48 | F#4/24 G4/24 | B4/48 |
A4/48 | D5/24 B4/24 | A4/24 G4/24 | F#4/48 |
[F.bass]
D3/24 A2/24 | D3/24 A2/24 | B2/24 F#2/24 | G2/24 D3/24 |
D3/24 F#2/24 | G2/24 E2/24 | A2/24 A1/24 | D2/48 |
[F.chords]
D/48 | D/48 | Bm/48 | G/48 |
D/48 | G/24 Em/24 | A/24 A7/24 | D/48 |
`,
    win: `
key: D
meter: 48
bpm: 100

[A.lead]
D5/6 A5/18 G5/6 F#5/6 A5/12 | [F#5 A5 D6]/48 | B5/6 G5/6 D6/12 C#6/12 E6/12 | [A5 D6 F#6]/48 |
[A.bass]
D3/48 | D3/48 | G2/24 A2/24 | D2/48 |
[A.chords]
D/48 | D/48 | G/24 A/24 | D/48 |
`,
  },
  plan: {
    // 嵐の甲板と帆柱: 低い弦と太鼓
    main: { score: 'main', form: [
      { s: 'A', lead: [['cellos', -12, 0.9], ['horn', 0, 0.35]], counter: [['flute', 0, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o.....,,', 0.55], ['violins', ',~,~', 0.22]] },
      { s: 'B', lead: [['horn', 0, 0.8]], bass: [['cellos', 0, 0.8]], grid: [['timpani', 'o...o.,,', 0.5], ['violins', '1232', 0.25], ['cymbal', 'x.......|........', 0.25]] },
    ] },
    // 大砲で夜明けの浜へ
    dawn: { score: 'main', speed: 1.04, form: [
      { s: 'B', lead: [['trumpet', 0, 0.75], ['violins', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['horn', ',.,,', 0.35], ['snare', 'x.,,x.,,', 0.3], ['triangle', '....x...', 0.5]] },
      { s: 'A', lead: [['oboe', 12, 0.7]], bass: [['pizz', 0, 0.8]], grid: [['harp', '13531353', 0.4]] },
    ] },
    // 密林: 木の打楽器とはねる笛
    jungle: { score: 'main', form: [
      { s: 'C', lead: [['xylophone', 0, 0.8]], bass: [['pizz', 0, 0.9]], grid: [['wood', 'x.,x.,x,', 0.5], ['tambourine', ',.x.,.x.', 0.3], ['drum', 'x..x..x.', 0.35]] },
      { s: 'C', lead: [['flute', 0, 0.7], ['clarinet', -12, 0.4]], bass: [['pizz', 0, 0.9]], grid: [['wood', 'x.,x.,x,', 0.5], ['pizz', '.x.x.x.x', 0.3, 12]] },
    ] },
    // 髑髏の岩: ファゴット
    skull: { score: 'main', speed: 0.92, form: [
      { s: 'D', lead: [['bassoon', 0, 0.9]], counter: [['pizz', 0, 0.7]], bass: [['cellos', 0, 0.6]], grid: [['wood', '....x...|....x.x.', 0.35], ['timpani', 'o.......|........', 0.35]] },
    ] },
    // 潮の引いた入り江: ハープと笛
    cove: { score: 'main', speed: 0.88, form: [
      { s: 'E', lead: [['flute', 0, 0.75]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345432', 0.45, 12], ['glock', '......x.', 0.25, 12]] },
      { s: 'E', lead: [['violins', 0, 0.6], ['celesta', 12, 0.35]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.45, 12]] },
    ] },
    // 宝の洞窟: 長調に戻った動機、昼寝の子守歌のように
    cave: { score: 'main', speed: 0.9, form: [
      { s: 'F', lead: [['celesta', 0, 0.8], ['clarinet', -12, 0.4]], counter: [['violins', 0, 0.4]], bass: [['cellos', 0, 0.6]], grid: [['harp', '1.3.5.3.', 0.35], ['triangle', 'x.......', 0.35]] },
      { s: 'F', lead: [['violins', 0, 0.7], ['horn', -12, 0.4]], counter: [['flute', 12, 0.3]], bass: [['cellos', 0, 0.7]], grid: [['box', '13531353', 0.35], ['timpani', 'o.......', 0.3]] },
    ] },
    win: { fresh: true, last: true, form: [{ s: 'A', lead: [['trumpet', -12, 0.7], ['glock', 12, 0.5]], bass: [['cellos', 0, 0.8]], grid: [['harp', '13531353', 0.4], ['cymbal', 'x.......', 0.25]] }] },
  },
  band: {
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.4, 0.3], centre: 79 },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.x > 33) return ball.z > 19 ? 'main' : 'dawn';
    if (ball.z < 8 && ball.x > 9) return 'jungle';
    if (ball.z < 9 && ball.x > -3) return 'skull';
    return ball.x > -11 && ball.y < 8 ? 'cove' : 'cave';
  },
  sounds: {
    // 大砲
    strike: (s, t) => { s.burst(t, 0.9, 0.9, 500); s.tone(120, t, 0.8, 0.8, 'sine', 30); s.burst(t + 0.18, 1.2, 0.25, 1400); },
    splash: (s, t) => { s.burst(t, 0.5, 0.4, 1800); s.tone(500, t, 0.2, 0.15, 'sine', 120); },
    // 宝箱: 金貨の音と、オウムのひと声、寝息
    goal: (s, t) => {
      for (let i = 0; i < 14; i++) s.tone(2200 + ((i * 373) % 1400), t + i * 0.045, 0.14, 0.12, 'triangle');
      [0.8, 1.05].forEach((d) => s.tone(900, t + d, 0.16, 0.18, 'square', 1500));
      s.tone(130, t + 1.5, 0.7, 0.2, 'sawtooth', 90);
    },
  },
  world: { air: ['sea', 'wind'], space: 0.32 },
  bridge: { run: 'harp', hold: [['cellos', 0.25]], roll: 'timpani', swell: 'swell' },
};
