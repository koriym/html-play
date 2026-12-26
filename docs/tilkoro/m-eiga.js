// ジョプリン「エンターテイナー」(1902)。旋律は記憶から書いて未照合。
const rag = `
key: C
meter: 24
bpm: 78

[A.lead]
E4/3 C5/6 E4/3 C5/6 E4/3 C5/3 | C5/12 r/3 C5/3 D5/3 D#5/3 | E5/3 C5/3 D5/3 E5/6 B4/3 D5/6 | C5/18 D4/3 D#4/3 | E4/3 C5/6 E4/3 C5/6 E4/3 C5/3 | C5/12 r/6 A4/3 G4/3 | F#4/3 A4/3 C5/3 E5/6 D5/3 C5/3 A4/3 | D5/18 D4/3 D#4/3 |
[A.counter]
G4/24 | G4/24 | G4/12 F4/12 | G4/24 | G4/24 | G4/24 | F#4/24 | F4/24 |
[A.bass]
C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [F3 G3 B3]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | D2/6 [F#3 A3 C4]/6 A2/6 [F#3 A3 C4]/6 | G2/6 [F3 G3 B3]/6 D2/6 [F3 G3 B3]/6 |
[A.chords]
C/24 | C/24 | C/12 G7/12 | C/24 | C/24 | C/24 | D7/24 | G7/24 |

[B.lead]
E4/3 C5/6 E4/3 C5/6 E4/3 C5/3 | C5/12 r/3 C5/3 D5/3 D#5/3 | E5/3 C5/3 D5/3 E5/6 B4/3 D5/6 | C5/18 C5/3 D5/3 | E5/3 C5/3 D5/3 E5/6 C5/3 D5/3 C5/3 | E5/3 C5/3 D5/3 E5/6 C5/3 D5/3 C5/3 | E5/3 C5/3 D5/3 E5/6 B4/3 D5/6 | C5/18 D4/3 D#4/3 |
[B.counter]
G4/24 | G4/24 | G4/12 F4/12 | G4/24 | G4/24 | A4/24 | G4/12 F4/12 | G4/24 |
[B.bass]
C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [F3 G3 B3]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | F2/6 [F3 A3 C4]/6 C2/6 [F3 A3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [F3 G3 B3]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 |
[B.chords]
C/24 | C/24 | C/12 G7/12 | C/24 | C/24 | F/24 | C/12 G7/12 | C/24 |
`;
const fin = `
key: C
meter: 24
bpm: 84

[A.lead]
E5/3 C5/3 D5/3 E5/6 C5/3 D5/3 C5/3 | E5/3 C5/3 D5/3 E5/6 C5/3 D5/3 C5/3 | E5/3 C5/3 D5/3 E5/6 B4/3 D5/6 | C5/24 | [E5 G5 C6]/24 |
[A.counter]
G4/24 | A4/24 | G4/12 F4/12 | E4/24 | [C4 E4 G4]/24 |
[A.bass]
C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | F2/6 [F3 A3 C4]/6 C2/6 [F3 A3 C4]/6 | C2/6 [E3 G3 C4]/6 G2/6 [F3 G3 B3]/6 | C2/6 [E3 G3 C4]/6 G2/6 [E3 G3 C4]/6 | C2/24 |
[A.chords]
C/24 | F/24 | C/12 G7/12 | C/24 | C/24 |
`;

export default {
  score: { main: rag, win: fin },
  band: {
    // 客席の古いピアノ
    piano: { short: { lo: 28, hi: 96, sec: 1.2, tap: 0.14, parts: [[1, 1, 0.8], [2.004, 0.6, 0.55], [3.01, 0.35, 0.35], [4.02, 0.2, 0.25], [5.03, 0.12, 0.18]] }, seat: [-0.1, 0.6, 0.3], centre: 64 },
  },
  plan: {
    // ロビーと客席
    main: { score: 'main', vol: 1.2, form: [
      { s: 'A', lead: [['piano', 0, 0.85]], bass: [['piano', 0, 0.55]] },
      { s: 'B', lead: [['piano', 0, 0.85]], bass: [['piano', 0, 0.55]], grid: [['wood', '..x...x.', 0.2]] },
      { s: 'A', lead: [['piano', 12, 0.55], ['box', 12, 0.3]], bass: [['piano', 0, 0.55]] },
    ] },
    // 無声映画。手回しの拍子木と、高いほうを重ねたピアノ
    silent: { score: 'main', speed: 1.06, vol: 1.2, form: [
      { s: 'B', lead: [['piano', 12, 0.6], ['piano', 0, 0.5]], bass: [['piano', 0, 0.55]], grid: [['wood', 'x,x,x,x,', 0.22]] },
      { s: 'A', lead: [['piano', 0, 0.8]], bass: [['piano', 0, 0.55]], grid: [['wood', 'x,x,x,x,', 0.22]] },
    ] },
    fair: { score: 'main', speed: 1.14, vol: 1.2, form: [
      { s: 'A', lead: [['clarinet', 0, 0.7], ['piano', 12, 0.4]], bass: [['piano', 0, 0.55]], grid: [['wood', 'x.x.x.xx', 0.35], ['triangle', '....x...', 0.3]] },
      { s: 'B', lead: [['piano', 0, 0.8], ['box', 12, 0.35]], bass: [['bassoon', 0, 0.5, 's']], grid: [['wood', 'x.x.xxx.', 0.35]] },
    ] },
    // 青と橙の海。ゆっくり
    sea: { score: 'main', speed: 0.8, vol: 1.2, form: [
      { s: 'A', lead: [['cellos', -24, 0.75]], bass: [['pizz', 0, 0.55]], grid: [['harp', '1.3.5.3.', 0.45]] },
      { s: 'B', lead: [['horn', -12, 0.55], ['celesta', 12, 0.2]], counter: [['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.45]] },
    ] },
    // 色がつくと管弦楽
    color: { score: 'main', vol: 1.05, fresh: true, form: [
      { s: 'B', lead: [['violins', 0, 0.8], ['flute', 12, 0.35]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '12345678', 0.45], ['triangle', 'x...x...', 0.3]] },
      { s: 'A', lead: [['violins', 0, 0.75], ['trumpet', 0, 0.35], ['glock', 12, 0.25]], counter: [['horn', -12, 0.45]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.4], ['timpani', 'o...f...', 0.3]] },
    ] },
    win: { score: 'win', fresh: true, last: true, vol: 0.95, form: [
      { s: 'A', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.4], ['glock', 12, 0.3]], counter: [['horn', -12, 0.5]], bass: [['cellos', 0, 0.7]], grid: [['harp', '1.3.5.3.', 0.45], ['timpani', 'o...f...', 0.4], ['cymbal', 'x.......', 0.2]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'main';
    if (ball.vy < -6) return null;
    if (ball.z < -8 || ball.y > 15.5) return 'color';
    if (ball.z < 10 && ball.x < -12) return 'sea';
    if (ball.x < -12.5) return 'fair';
    return ball.x < -1.5 ? 'silent' : 'main';
  },
  world: { air: ['wind'], space: 0.35 },
  bridge: { run: 'harp', hold: [['violins', 0.15]], roll: 'timpani', swell: 'swell' },
  sounds: {
    check: (s, t) => [1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + i * 0.07, 0.8, 0.6)),
    // 映写機のかたかた
    ride: (s, t) => { for (let i = 0; i < 12; i++) s.burst(t + i * 0.085, 0.03, 0.14, 2400); },
    ding: (s, t) => s.voice('glass', 1760, t, 1, 0.45),
  },
};
