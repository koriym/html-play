// 「雲まで積んだ塔」の曲。16 世紀の舞曲 3 つを記憶から写したもの(譜面とは未照合)
export default {
  score: {
    // トゥルディオン(アテニャン刊、1530 年ごろ)
    tourdion: `
key: Dm
meter: 36
bpm8: 176

[A.lead]
A4/12 A4/6 A4/12 G4/6 | F4/12 G4/6 A4/18 | A4/12 Bb4/6 A4/12 G4/6 | F4/12 E4/6 D4/18 |
A4/12 A4/6 A4/12 G4/6 | F4/12 G4/6 A4/18 | A4/12 Bb4/6 A4/12 G4/6 | F4/12 E4/6 D4/18 |
[A.counter]
F4/18 E4/18 | D4/18 C#4/18 | F4/18 E4/18 | D4/18 A3/18 | F4/18 E4/18 | D4/18 C#4/18 | F4/18 E4/18 | D4/18 F#4/18 |
[A.bass]
D3/18 C3/18 | D3/18 A2/18 | D3/18 C3/18 | A2/18 D3/18 | D3/18 C3/18 | D3/18 A2/18 | D3/18 C3/18 | A2/18 D3/18 |
[A.chords]
Dm/18 C/18 | Dm/18 A/18 | Dm/18 C/18 | A/18 Dm/18 | Dm/18 C/18 | Dm/18 A/18 | Dm/18 C/18 | A/18 D/18 |

[B.lead]
D5/12 D5/6 D5/12 C5/6 | Bb4/12 C5/6 D5/18 | C5/12 Bb4/6 A4/12 G4/6 | A4/12 G4/6 A4/18 |
G4/12 A4/6 Bb4/12 A4/6 | G4/12 F4/6 E4/18 | F4/12 G4/6 A4/12 G4/6 | F4/12 E4/6 D4/18 |
[B.counter]
F4/18 A4/18 | D4/18 F4/18 | E4/18 F4/18 | C#4/36 | D4/36 | E4/18 C#4/18 | D4/18 E4/18 | D4/18 F#4/18 |
[B.bass]
D3/18 F3/18 | G3/18 D3/18 | C3/18 F3/18 | A2/36 | G2/36 | C3/18 A2/18 | D3/18 C3/18 | A2/18 D3/18 |
[B.chords]
Dm/18 F/18 | Gm/18 Dm/18 | C/18 F/18 | A/36 | Gm/36 | C/18 A/18 | Dm/18 C/18 | A/18 D/18 |
`,
    // ブランル(アルボー「オルケゾグラフィ」1589 年)
    branle: `
key: G
meter: 48
bpm: 112

[A.lead]
G4/12 G4/12 A4/12 G4/12 | F#4/12 E4/12 D4/24 | E4/12 G4/12 G4/12 F#4/12 | G4/24 G4/24 |
G4/12 G4/12 A4/12 G4/12 | F#4/12 E4/12 D4/24 | E4/12 G4/12 G4/12 F#4/12 | G4/24 G4/24 |
[A.counter]
D4/24 E4/24 | D4/24 A3/24 | C4/24 D4/24 | B3/48 | D4/24 E4/24 | D4/24 A3/24 | C4/24 D4/24 | B3/48 |
[A.bass]
G2/24 C3/24 | D3/24 D3/24 | C3/24 D3/24 | G2/24 D3/24 | G2/24 C3/24 | D3/24 D3/24 | C3/24 D3/24 | G2/48 |
[A.chords]
G/24 C/24 | D/48 | C/24 D/24 | G/48 | G/24 C/24 | D/48 | C/24 D/24 | G/48 |

[B.lead]
D5/6 B4/6 C5/6 D5/6 C5/6 B4/6 A4/6 B4/6 | C5/6 A4/6 B4/6 C5/6 B4/6 A4/6 G4/6 A4/6 | B4/6 G4/6 A4/6 B4/6 A4/6 G4/6 F#4/6 G4/6 | A4/36 D4/12 |
D5/6 B4/6 C5/6 D5/6 C5/6 B4/6 A4/6 B4/6 | C5/6 A4/6 B4/6 C5/6 B4/6 A4/6 G4/6 A4/6 | B4/12 C5/12 D5/12 A4/12 | G4/48 |
[B.bass]
G3/48 | A2/24 F#3/24 | E3/24 D3/24 | D3/48 | G3/48 | A2/24 F#3/24 | G2/24 D3/24 | G2/48 |
[B.chords]
G/48 | Am/24 D/24 | Em/24 D/24 | D/48 | G/48 | Am/24 D/24 | G/24 D/24 | G/48 |
`,
    // 「いとしき人、わが命を握る君」(アルボー、1589 年)のパヴァーヌ
    pavane: `
key: Gm
meter: 48
bpm: 76

[A.lead]
D5/24 D5/12 D5/12 | C5/24 Bb4/12 C5/12 | D5/48 | D5/24 D5/12 Eb5/12 |
F5/24 F5/12 Eb5/12 | D5/48 | D5/24 C5/12 Bb4/12 | A4/24 Bb4/24 |
C5/24 Bb4/12 A4/12 | G4/48 |
[A.counter]
Bb4/48 | A4/24 G4/24 | A4/48 | Bb4/48 | C5/48 | Bb4/48 | Bb4/24 G4/24 | F#4/24 G4/24 | G4/24 F#4/24 | D4/48 |
[A.bass]
G2/24 G3/24 | F3/24 Eb3/24 | D3/48 | G3/48 | F3/48 | Bb2/48 | Bb2/24 C3/24 | D3/24 G2/24 | C3/24 D3/24 | G2/48 |
[A.chords]
Gm/48 | F/24 Eb/24 | D/48 | G/48 | F/48 | Bb/48 | Bb/24 C/24 | D/24 Gm/24 | Cm/24 D/24 | G/48 |
`,
  },
  plan: {
    // 雪の丘。ゆっくり、鈴だけ
    snow: { score: 'tourdion', speed: 0.72, vol: 2.3, form: [
      { s: 'A', loud: 0.8, lead: [['flute', 12, 0.65]], bass: [['pizz', 0, 0.5]], grid: [['sleigh', 'x.....', 0.16]] },
      { s: 'B', loud: 0.85, lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.', 0.35]] },
    ] },
    village: { score: 'tourdion', speed: 0.94, vol: 1.3, form: [
      { s: 'A', lead: [['oboe', 0, 0.7]], counter: [['clarinet', 0, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['tambourine', 'x..x.x', 0.22]] },
      { s: 'B', lead: [['violins', 0, 0.65]], counter: [['clarinet', 0, 0.35]], bass: [['cellos', 0, 0.55]], grid: [['harp', '135531', 0.4], ['drum', 'o..o..', 0.25]] },
    ] },
    // 麦畑。ブランルが明るく
    wheat: { score: 'branle', speed: 0.92, vol: 1.3, form: [
      { s: 'A', lead: [['flute', 12, 0.6]], bass: [['pizz', 0, 0.75]], grid: [['harp', '1353', 0.4]] },
      { s: 'A', lead: [['violins', 0, 0.7]], counter: [['flute', 12, 0.25]], bass: [['cellos', 0, 0.6]], grid: [['harp', '13531353', 0.35], ['tambourine', '..x...x.', 0.2]] },
      { s: 'B', lead: [['oboe', 0, 0.65], ['glock', 12, 0.18]], bass: [['pizz', 0, 0.75]], grid: [['triangle', 'x.......', 0.25]] },
    ] },
    // 村の祭り。速く、笛と太鼓、低い持続音
    feast: { score: 'tourdion', speed: 1.14, form: [
      { s: 'A', lead: [['oboe', 12, 0.55], ['clarinet', 0, 0.45]], bass: [['bassoon', 0, 0.6]], grid: [['drum', 'o..oxx', 0.45], ['tambourine', 'xxxxxx', 0.16]] },
      { s: 'B', lead: [['violins', 0, 0.75], ['flute', 12, 0.35]], counter: [['oboe', 0, 0.3]], bass: [['cellos', 0, 0.65]], grid: [['drum', 'o..o.o', 0.45], ['wood', '..x..x', 0.3]] },
    ] },
    // 港。低く、櫓をこぐ拍
    harbor: { score: 'branle', speed: 0.8, vol: 1.4, form: [
      { s: 'A', loud: 0.85, lead: [['clarinet', -12, 0.75]], bass: [['cellos', 0, 0.65]], grid: [['drum', 'o...x...', 0.28]] },
      { s: 'B', lead: [['horn', -12, 0.55]], bass: [['cellos', 0, 0.65]], grid: [['harp', '1.5.3.5.', 0.45]] },
    ] },
    // 塔。登るほど楽器が増える
    tower: { score: 'branle', form: [
      { s: 'A', lead: [['horn', 0, 0.6]], bass: [['cellos', 0, 0.7]], grid: [['timpani', 'o...o...', 0.3]] },
      { s: 'A', grow: true, lead: [['violins', 0, 0.7], ['oboe', 0, 0.4]], counter: [['horn', -12, 0.35]], bass: [['cellos', 0, 0.75]], grid: [['timpani', 'o...o...', 0.35], ['wood', 'x.x.x.x.', 0.2]] },
      { s: 'B', lead: [['trumpet', 0, 0.55], ['violins', 12, 0.4]], bass: [['cellos', 0, 0.8]], grid: [['harp', '12345432', 0.4], ['timpani', 'o...o.o.', 0.4], ['cymbal', 'x.......|........', 0.25]] },
    ] },
    // 雲の上。声のないハミングのようなパヴァーヌ
    summit: { score: 'pavane', vol: 1.6, form: [
      { s: 'A', loud: 0.75, lead: [['flute', 0, 0.6]], counter: [['choir', 0, 0.25]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.3.5.3.', 0.35]] },
      { s: 'A', lead: [['choir', 0, 0.6]], counter: [['choir', 0, 0.3]], bass: [['cellos', 0, 0.55]], grid: [['drum', 'o...x.x.', 0.2]] },
    ] },
    // ゴール。みんなが同じ歌を歌う
    win: { score: 'pavane', vol: 1.3, fresh: true, last: true, form: [
      { s: 'A', lead: [['choir', 0, 0.85], ['choir', -12, 0.55], ['glock', 12, 0.15]], counter: [['choir', 0, 0.4]], bass: [['choir', 0, 0.4], ['cellos', 0, 0.5]], grid: [['drum', 'o...x.x.', 0.25], ['harp', '12345432', 0.3]] },
    ] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode !== 'play') return 'snow';
    if (ball.vy < -6) return null;
    if (ball.y > 27) return 'summit';
    if (ball.z < -62 && ball.y > 5) return 'tower';
    if (ball.z < -38) return 'harbor';
    if (ball.z < -20) return 'feast';
    if (ball.x < -4.5 && ball.z < 8) return 'wheat';
    if (ball.z < 12) return 'village';
    return 'snow';
  },
  band: {
    choir: {
      long: { lo: 36, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02,
        amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k },
      seat: [0, 0.5, 0.6], centre: 64,
    },
  },
  world: { air: ['wind', 'birds'] },
};
