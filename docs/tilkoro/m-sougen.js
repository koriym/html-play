// 「家をはこぶ草原」の曲。旋律は作曲者が 1955 年より前に亡くなったクラシックを記憶から書いた(記憶・未照合)。
export default {
  score: {
    // ショパン 練習曲作品10-3「別れの曲」(1810-1849)。家をはこぶ旅の節
    main: `
key: E
meter: 24
bpm: 58

[A.lead]
E4/6 D#4/3 E4/3 F#4/12 | G#4/6 F#4/3 G#4/3 A4/12 | G#4/6 G#4/6 C#5/6 B4/6 | B4/18 B3/6 |
E4/6 D#4/3 E4/3 F#4/12 | G#4/6 F#4/3 G#4/3 A4/12 | G#4/6 C#5/6 B4/6 D#4/6 | E4/18 B3/6 |
[A.counter]
B3/24 | E4/24 | E4/12 D#4/12 | G#4/24 | B3/24 | E4/12 C#4/12 | E4/12 A3/12 | G#3/24 |
[A.bass]
E2/12 B2/12 | E2/12 A2/12 | C#3/12 B2/12 | E2/12 B2/12 | E2/12 B2/12 | E2/12 A2/12 | B2/12 B1/12 | E2/24 |
[A.chords]
E/12 B7/12 | E/12 A/12 | C#m/12 B/12 | E/24 | E/12 B7/12 | E/12 A/12 | E/12 B7/12 | E/24 |
`,
    // モーツァルト ホルン協奏曲第4番の終楽章(1756-1791)。6/8 のひづめの拍
    herd: `
key: Eb
meter: 36
bpm8: 310

[A.lead]
Eb5/12 Eb5/6 Eb5/12 F5/6 | G5/12 Eb5/6 Bb4/12 Bb4/6 | C5/6 D5/6 Eb5/6 F5/6 Eb5/6 C5/6 | Bb4/18 r/12 Bb4/6 |
Eb5/12 Eb5/6 Eb5/12 F5/6 | G5/12 Bb5/6 G5/12 Eb5/6 | Ab5/6 G5/6 F5/6 Eb5/6 D5/6 F5/6 | Eb5/18 r/18 |
[A.counter]
G4/36 | Bb4/36 | Ab4/36 | F4/36 | G4/36 | Bb4/36 | C5/18 Ab4/18 | G4/36 |
[A.bass]
Eb3/18 Bb2/18 | Eb3/18 G2/18 | Ab2/18 Ab2/18 | Bb2/18 F2/18 | Eb3/18 Bb2/18 | Eb3/18 G2/18 | Ab2/18 Bb2/18 | Eb3/18 Eb2/18 |
[A.chords]
Eb/36 | Eb/36 | Ab/36 | Bb/36 | Eb/36 | Eb/36 | Ab/18 Bb7/18 | Eb/36 |
`,
    win: `
key: E
meter: 24
bpm: 58

[A.lead]
G#4/6 C#5/6 B4/6 D#5/6 | E5/24 |
[A.bass]
B1/12 B2/12 | E2/24 |
[A.chords]
E/12 B7/12 | E/24 |
`,
  },
  plan: {
    // 夜明けの村。オーボエと竪琴だけ
    main: { score: 'main', vol: 1.15, form: [
      { s: 'A', loud: 0.8, lead: [['oboe', 0, 0.75]], bass: [['cellos', 0, 0.4]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['flute', 12, 0.5], ['oboe', 0, 0.3]], counter: [['cellos', -12, 0.35]], bass: [['pizz', 0, 0.6]], grid: [['harp', '13531353', 0.35]] },
    ] },
    // らくだに揺られる。クラリネットと低い弦
    camel: { score: 'main', speed: 1.04, form: [
      { s: 'A', lead: [['clarinet', 0, 0.75]], bass: [['pizz', 0, 0.85]], grid: [['wood', 'x...o...', 0.25], ['sleigh', '....x...', 0.12]] },
      { s: 'A', lead: [['horn', -12, 0.65]], counter: [['clarinet', 0, 0.3]], bass: [['bassoon', 0, 0.5]], grid: [['harp', '1.5.3.5.', 0.3]] },
    ] },
    // 草の海。弦で大きく歌う
    sea: { score: 'main', form: [
      { s: 'A', grow: true, lead: [['violins', 0, 0.7]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345654', 0.35]] },
      { s: 'A', lead: [['violins', 12, 0.45], ['violins', 0, 0.45]], counter: [['horn', 0, 0.4]], bass: [['cellos', 0, 0.7]], grid: [['harp', '13531353', 0.35], ['cymbal', 'o.......|........', 0.12]] },
    ] },
    // 馬の群れ
    herd: { score: 'herd', fresh: true, form: [
      { s: 'A', lead: [['horn', -12, 0.85]], bass: [['pizz', 0, 0.85]], grid: [['wood', 'x.xx.x', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.7], ['flute', 12, 0.3]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.6]], grid: [['wood', 'x.xx.x', 0.3], ['tambourine', 'x..x..', 0.22]] },
      { s: 'A', loud: 0.85, lead: [['clarinet', 0, 0.6], ['trumpet', 0, 0.25]], bass: [['pizz', 0, 0.85]], grid: [['harp', '1.3.5.', 0.3], ['timpani', 'o.....', 0.2]] },
    ] },
    // 砂の丘。笛を低く、まばらに
    dune: { score: 'main', speed: 0.96, form: [
      { s: 'A', lead: [['flute', 12, 0.5]], bass: [['cellos', 0, 0.35]], grid: [['tambourine', 'x.....x.', 0.15], ['drum', 'o...o...', 0.2]] },
      { s: 'A', lead: [['oboe', 0, 0.6]], counter: [['bassoon', -12, 0.35]], bass: [['pizz', 0, 0.7]], grid: [['drum', 'o..oo...', 0.2]] },
    ] },
    // 夕立と虹。チェロの歌に雨粒の鍵
    rain: { score: 'main', form: [
      { s: 'A', lead: [['cellos', -12, 0.9]], bass: [['cellos', 0, 0.35]], grid: [['celesta', '.3.5.3.5', 0.35], ['timpani', 'rrrrrrrr|........|........|........', 0.15]] },
      { s: 'A', grow: true, lead: [['violins', 0, 0.65], ['horn', -12, 0.4]], bass: [['cellos', 0, 0.65]], grid: [['harp', '12345678', 0.35], ['triangle', 'x...', 0.2]] },
    ] },
    // 夜。鍵盤の小さな音から、家が建つにつれて厚くなる
    night: { score: 'main', speed: 0.92, fresh: true, form: [
      { s: 'A', loud: 0.75, lead: [['box', 12, 0.55], ['celesta', 12, 0.3]], grid: [['harp', '1...3...', 0.3]] },
      { s: 'A', grow: true, lead: [['violins', 0, 0.6], ['flute', 12, 0.25]], counter: [['horn', 0, 0.35]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.3], ['glock', 'x.......', 0.15]] },
    ] },
    win: { score: 'win', fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.8], ['flute', 12, 0.35], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.7]], grid: [['horn', 'x-------', 0.4], ['harp', '12345678', 0.4], ['timpani', 'rrrrrrrr|o.......', 0.2]] }] },
  },
  // 玉のいる場所で曲を替える。落ちている間はそのまま
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z > 41) return 'night';
    if (ball.x > 62) return 'rain';
    if (ball.x > 46 && ball.z > 27) return 'dune';
    if (ball.z > 20) return 'herd';
    if (ball.x > 27) return 'sea';
    return ball.x > 16 ? 'camel' : 'main';
  },
  sounds: {
    goal: (s, t) => [329.6, 415.3, 493.9, 659.3].forEach((f, i) => s.voice('harp', f, t + i * 0.12, 1.4, 1)),
    ride: (s, t) => s.tone(130, t, 0.5, 0.25, 'triangle', 190),
  },
  world: { air: ['wind', 'birds'], space: 0.4 },
};
