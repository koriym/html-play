// 玉が来るぞ！の曲（自作の行進曲）。大きくなるほど楽器が増える。
const beep = (s, t, notes, dur, vol, type = 'triangle') => notes.forEach(([f, to], i) => s.tone(f, t + i * dur, dur * 1.1, vol, type, to));

export default {
  score: {
    main: `
key: C
meter: 48
bpm: 112

[A.lead]
G4/6 r/6 C5/6 r/6 E5/9 F5/3 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/12 G4/12 | F4/6 r/6 B4/6 r/6 D5/9 E5/3 F5/12 | E5/6 F5/6 E5/6 D5/6 C5/18 r/6 |
G4/6 r/6 C5/6 r/6 E5/9 F5/3 G5/12 | C6/12 B5/6 A5/6 G5/12 E5/12 | F5/6 A5/6 G5/6 F5/6 E5/6 G5/6 D5/12 | C5/12 G5/12 C5/12 r/12 |
[A.counter]
E4/24 G4/24 | A4/24 B4/24 | D4/24 G4/24 | G4/24 E4/24 | E4/24 G4/24 | A4/24 C5/24 | A4/24 G4/12 F4/12 | E4/36 r/12 |
[A.bass]
C3/12 r/12 G2/12 r/12 | F2/12 r/12 G2/12 r/12 | G2/12 r/12 D3/12 r/12 | C3/12 r/12 G2/12 r/12 |
C3/12 r/12 G2/12 r/12 | A2/12 r/12 C3/12 r/12 | F2/12 r/12 C3/12 G2/12 | C3/12 G2/12 C2/12 r/12 |
[A.chords]
C/48 | F/24 G/24 | G7/48 | C/48 | C/48 | Am/24 C/24 | F/24 C/12 G7/12 | C/48 |

[B.lead]
E5/6 E5/6 r/6 E5/6 F5/12 E5/12 | D5/6 D5/6 r/6 D5/6 E5/12 D5/12 | C5/6 D5/6 E5/6 F5/6 G5/12 A5/12 | G5/36 r/12 |
A5/6 A5/6 r/6 A5/6 C6/12 A5/12 | G5/6 G5/6 r/6 G5/6 C6/12 G5/12 | F5/6 E5/6 D5/6 C5/6 B4/6 C5/6 D5/6 B4/6 | C5/24 r/12 G4/12 |
[B.counter]
C5/24 A4/24 | B4/24 G4/24 | E4/24 A4/24 | E4/12 G4/12 C5/24 | C5/24 F5/24 | E5/24 C5/24 | A4/24 G4/24 | E4/24 r/24 |
[B.bass]
C3/12 r/12 G2/12 r/12 | G2/12 r/12 D3/12 r/12 | C3/12 r/12 F2/12 r/12 | C3/12 r/12 G2/12 A2/6 B2/6 |
F2/12 r/12 C3/12 r/12 | C3/12 r/12 G2/12 r/12 | D3/12 r/12 G2/12 r/12 | C3/12 G2/12 C3/12 r/12 |
[B.chords]
C/48 | G/48 | C/24 F/24 | C/48 | F/48 | C/48 | Dm7/24 G7/24 | C/48 |

[C.lead]
C5/24 F5/24 | A5/36 G5/12 | F5/24 D5/24 | C5/48 | D5/24 G5/24 | A#5/36 A5/12 | G5/24 E5/24 | F5/36 r/12 |
[C.counter]
A4/12 C5/12 A4/12 C5/12 | C5/12 F5/12 C5/12 F5/12 | A#4/12 D5/12 A#4/12 D5/12 | A4/12 C5/12 F5/24 | A#4/12 D5/12 A#4/12 D5/12 | D5/12 G5/12 D5/12 G5/12 | C5/12 E5/12 G4/12 C5/12 | A4/36 r/12 |
[C.bass]
F2/24 C3/24 | F2/24 A2/24 | A#2/24 F2/24 | F2/24 C3/24 | G2/24 D3/24 | G2/24 A#2/24 | C3/24 G2/24 | F2/36 r/12 |
[C.chords]
F/48 | F/48 | A#/48 | F/48 | Gm/48 | Gm/48 | C7/48 | F/48 |
`,
    win: `
key: C
meter: 48
bpm: 100

[A.lead]
G4/6 r/6 C5/6 r/6 E5/9 F5/3 G5/12 | A5/6 G5/6 F5/6 E5/6 D5/12 G4/12 | F5/6 A5/6 G5/6 F5/6 E5/6 G5/6 D5/12 | C5/12 E5/12 G5/12 C6/12 |
[A.counter]
E4/24 G4/24 | A4/24 B4/24 | A4/24 G4/12 F4/12 | E4/24 G4/24 |
[A.bass]
C3/24 G2/24 | F2/24 G2/24 | F2/24 G2/24 | C3/12 G2/12 C2/24 |
[A.chords]
C/48 | F/24 G/24 | F/24 C/12 G7/12 | C/48 |

[B.lead]
[E5 G5 C6]/48 | [E5 G5 C6]/24 r/24 |
[B.bass]
C2/48 | C2/24 r/24 |
[B.chords]
C/48 | C/48 |
`,
  },
  band: {
    xylophone: { short: { lo: 60, hi: 108, sec: 0.6, tap: 0.15, parts: [[1, 1, 0.45], [3, 0.35, 0.15], [6.2, 0.12, 0.06]] }, seat: [0.25, 0.42, 0.3], centre: 79 },
    tuba: { long: { lo: 28, hi: 62, sec: 2, voices: 2, spread: 5, vib: 2, attack: 0.035, amp: (k, f) => 1 / k ** 1.1 / (1 + (f / 420) ** 2) }, seat: [-0.2, 0.62, 0.25], centre: 43, low: 33 },
    clap: { drum: { sec: 0.18, noise: [0.9, 0.07, 0.45, 0.62], parts: [] }, seat: [0.2, 0.42, 0.35] },
    kick: { drum: { sec: 0.35, noise: [0.08, 0.02, 0, 0.15], parts: [[0.12, 1, 0.28], [0.22, 0.3, 0.1]] }, seat: [0, 0.55, 0.15] },
  },
  plan: {
    // 台所: 手拍子・チューバ・木琴だけ
    kitchen: { score: 'main', vol: 1, loop: 1, form: [
      { s: 'A', bars: 2, lead: [['xylophone', 0, 0.9]], grid: [['clap', '..x...x.', 0.7]] },
      { s: 'A', from: 2, lead: [['xylophone', 0, 0.9]], bass: [['tuba', 0, 0.8]], grid: [['clap', '..x...x.', 0.7]] },
      { s: 'B', lead: [['xylophone', 0, 0.9]], bass: [['tuba', 0, 0.85]], grid: [['clap', '..x...xx', 0.7], ['wood', 'x...x...', 0.4]] },
    ] },
    // 農場: クラリネットとピチカート、太鼓が入る
    farm: { score: 'main', form: [
      { s: 'A', lead: [['clarinet', 0, 0.85], ['xylophone', 12, 0.4]], bass: [['tuba', 0, 0.85]], grid: [['clap', '..x...x.', 0.6], ['kick', 'x...x...', 0.7], ['pizz', '.x.x.x.x', 0.45]] },
      { s: 'B', lead: [['oboe', 0, 0.75]], counter: [['clarinet', 0, 0.55]], bass: [['tuba', 0, 0.85]], grid: [['kick', 'x...x...', 0.7], ['wood', '..x...xx', 0.5], ['pizz', '.x.x.x.x', 0.45]] },
    ] },
    // 村: ラッパと小太鼓
    village: { score: 'main', speed: 1.02, form: [
      { s: 'B', lead: [['trumpet', 0, 0.75], ['flute', 12, 0.35]], counter: [['clarinet', 0, 0.55]], bass: [['tuba', 0, 0.9]], grid: [['snare', ',.x,,.x,', 0.45], ['kick', 'x...x...', 0.75], ['horn', '..x...x.', 0.35]] },
      { s: 'A', lead: [['flute', 12, 0.55], ['trumpet', 0, 0.55]], counter: [['horn', 0, 0.45]], bass: [['tuba', 0, 0.9]], grid: [['snare', ',.x,,.x,', 0.45], ['tambourine', '..x...x.', 0.4], ['glock', '1...3...', 0.3, 12]] },
    ] },
    // 町: 弦と金管、シンバル
    town: { score: 'main', speed: 1.05, form: [
      { s: 'A', lead: [['trumpet', 0, 0.85], ['violins', 0, 0.5]], counter: [['horn', 0, 0.55]], bass: [['tuba', 0, 0.95], ['trombone', 0, 0.45]], grid: [['snare', 'x,x,x,xx', 0.45], ['kick', 'x...x...', 0.85], ['cymbal', 'x.......|........', 0.4], ['trombone', '.x.x.x.x', 0.28]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['flute', 12, 0.4]], counter: [['trumpet', 0, 0.45]], bass: [['tuba', 0, 0.95], ['cellos', 0, 0.45]], grid: [['snare', 'x,x,x,xx', 0.45], ['kick', 'x...x...', 0.85], ['horn', '..x...x.', 0.4]] },
    ] },
    // 山と湖: ティンパニと、大きく歌うホルン
    mountain: { score: 'main', speed: 0.96, form: [
      { s: 'C', lead: [['horn', -12, 0.9], ['cellos', -24, 0.45]], counter: [['violins', 0, 0.35]], bass: [['tuba', 0, 0.9]], grid: [['timpani', 'o...f...', 0.6], ['harp', '12341234', 0.35], ['cymbal', 'x.......|........|........|........', 0.35]] },
      { s: 'B', lead: [['violins', 0, 0.85], ['trumpet', 0, 0.45]], counter: [['horn', 0, 0.5]], bass: [['cellos', 0, 0.7], ['tuba', 0, 0.8]], grid: [['timpani', 'o...o.f.', 0.55], ['snare', '..x...x.', 0.4]] },
    ] },
    // くじらに打ち上げられる
    fly: { score: 'main', speed: 0.9, form: [{ s: 'C', bars: 4, lead: [['flute', 12, 0.55], ['violins', 0, 0.6]], grid: [['harp', '12345678', 0.5], ['triangle', 'x.......', 0.4]] }] },
    // 宇宙: 全員そろった大楽団
    space: { score: 'main', form: [
      { s: 'C', lead: [['violins', 0, 0.8], ['trumpet', 0, 0.6], ['glock', 12, 0.3]], counter: [['horn', 0, 0.5], ['celesta', 12, 0.3]], bass: [['tuba', 0, 0.9], ['cellos', 0, 0.5]], grid: [['timpani', 'o...f...', 0.5], ['snare', ',.x,,.x,', 0.35], ['cymbal', 'x.......|........', 0.35], ['sleigh', '..x...x.', 0.25]] },
      { s: 'A', lead: [['trumpet', 0, 0.75], ['violins', 0, 0.5], ['xylophone', 12, 0.35]], counter: [['horn', 0, 0.5]], bass: [['tuba', 0, 0.95], ['trombone', 0, 0.4]], grid: [['snare', 'x,x,x,xx', 0.4], ['kick', 'x...x...', 0.8], ['clap', '..x...x.', 0.5], ['cymbal', 'x.......|........', 0.35]] },
    ] },
    // 子ども部屋: オルゴールから、もう一度みんなで
    win: { fresh: true, last: true, form: [
      { s: 'A', lead: [['box', 12, 0.85]], grid: [['celesta', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['xylophone', 0, 0.8], ['trumpet', 0, 0.55], ['violins', 0, 0.45]], counter: [['horn', 0, 0.45]], bass: [['tuba', 0, 0.9]], grid: [['clap', '..x...x.', 0.6], ['kick', 'x...x...', 0.6], ['snare', ',.x,,.x,', 0.3]] },
      { s: 'B', lead: [['violins', 0, 0.7], ['trumpet', -12, 0.5], ['glock', 12, 0.4]], bass: [['tuba', 0, 0.9]], grid: [['timpani', 'o.......', 0.5], ['cymbal', 'x.......|........', 0.4]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play' && mode !== 'pause') return 'kitchen';
    if (ball.vy < -6) return null;
    const { x, y, z } = ball;
    if (y > 9.5) return 'fly';
    if (y > 5 && x < -18) return 'space';
    if (z < 8.2 && x < 12) return 'mountain';
    if (x < 10.2 && z < 30) return 'town';
    if (z < 32.3 && x < 32) return 'village';
    return x < 36.2 ? 'farm' : 'kitchen';
  },
  sounds: {
    'crumble:tiny': (s, t, v) => { s.burst(t, 0.05, 0.12, 5000); s.tone(900 + v * 200, t, 0.06, 0.07, 'sine', 500); },
    'crumble:soft': (s, t, v) => { s.tone(260 + v * 60, t, 0.12, 0.16, 'sine', 90); s.burst(t, 0.07, 0.14, 1800); },
    'crumble:wood': (s, t) => { s.tone(330, t, 0.08, 0.13, 'triangle', 150); s.burst(t, 0.1, 0.18, 2600); },
    'crumble:puff': (s, t) => s.burst(t, 0.18, 0.16, 900),
    'crumble:fall': (s, t) => { s.tone(220, t, 0.4, 0.14, 'triangle', 60); s.burst(t + 0.25, 0.3, 0.28, 700); },
    'sniff:ant': (s, t) => beep(s, t, [[1900, 2200], [2100, 2500], [2000, 2400]], 0.045, 0.04),
    'sniff:hen': (s, t) => beep(s, t, [[700, 1000], [650, 950], [900, 1500]], 0.07, 0.05, 'square'),
    'sniff:cow': (s, t) => { s.tone(170, t, 0.25, 0.12, 'sawtooth', 190); s.tone(190, t + 0.22, 0.4, 0.11, 'sawtooth', 130); },
    'sniff:horse': (s, t) => beep(s, t, [[900, 1300], [1200, 800], [1000, 700], [850, 500]], 0.08, 0.055, 'sawtooth'),
    'sniff:sheep': (s, t) => beep(s, t, [[420, 400], [440, 415], [430, 400], [420, 370]], 0.08, 0.07, 'sawtooth'),
    'sniff:man': (s, t) => beep(s, t, [[420, 560], [560, 880]], 0.11, 0.09),
    'sniff:ufo': (s, t) => beep(s, t, [[800, 1400], [1400, 800], [800, 1600]], 0.09, 0.05, 'sine'),
    'sniff:boat': (s, t) => s.tone(146, t, 0.35, 0.09, 'sawtooth', 146),
    'ding:up': (s, t) => { [262, 330, 392, 523, 659, 784].forEach((f, i) => s.voice('pluck', f, t + i * 0.06, 0.6, 0.5)); s.tone(90, t, 0.7, 0.2, 'sine', 360); },
    'ding:room': (s, t) => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => s.voice('box', f, t + 0.5 + i * 0.11, 1.4, 0.55)),
    'spring:bridge': (s, t) => { s.tone(110, t, 0.5, 0.3, 'triangle', 520); s.burst(t, 0.2, 0.2, 1200); },
    'spring:whale': (s, t) => { s.burst(t, 0.9, 0.35, 2600); s.tone(70, t, 0.9, 0.25, 'sine', 260); s.voice('flute', 784, t + 0.15, 0.8, 0.6); },
  },
  world: { air: ['birds'], space: 0.3 },
};
