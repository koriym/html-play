// 空からしか読めない手紙の曲。ドビュッシー「帆」(1909、前奏曲集第1巻)を記憶から書いた(記憶・未照合)。水滴の前奏と終わりの和音は自作
const voiles = `
key: C
meter: 24
bpm: 46

[A.lead]
[E5 G#5]/18 [D5 F#5]/3 [C5 E5]/3 | [A#4 D5]/24 | [E5 G#5]/6 [F#5 A#5]/12 [E5 G#5]/6 | [D5 F#5]/6 [C5 E5]/18 |
[G#4 C5]/6 [A#4 D5]/6 [C5 E5]/12 | [D5 F#5]/18 [C5 E5]/6 | [A#4 D5]/6 [G#4 C5]/6 [F#4 A#4]/12 | [E4 G#4]/24 |
[A.bass]
A#2/6 r/18 | A#2/6 r/18 | A#2/6 r/6 A#2/6 r/6 | A#2/6 r/18 |
A#2/6 r/18 | A#2/6 r/6 A#2/6 r/6 | A#2/6 r/18 | A#2/24 |
[A.chords]
Caug/24 | A#aug/24 | Caug/24 | Daug/24 |
Caug/24 | Daug/24 | A#aug/24 | Caug/24 |

[B.lead]
r/6 D4/6 E4/12 | F#4/18 G#4/6 | A#4/24 | G#4/12 F#4/12 |
E4/6 F#4/6 G#4/6 A#4/6 | C5/24 | A#4/12 G#4/6 F#4/6 | E4/24 |
[B.counter]
r/24 | [E5 G#5]/6 [D5 F#5]/6 r/12 | r/24 | [C6 E6]/6 [A#5 D6]/6 r/12 |
r/24 | [E5 G#5]/6 [F#5 A#5]/6 r/12 | r/24 | [C5 E5]/24 |
[B.bass]
A#2/6 r/18 | A#2/6 r/6 A#2/6 r/6 | A#2/6 r/18 | A#2/6 r/6 A#2/6 r/6 |
A#2/6 r/18 | A#2/6 r/6 A#2/6 r/6 | A#2/6 r/18 | A#2/24 |
[B.chords]
Caug/24 | Daug/24 | A#aug/24 | Daug/24 |
Caug/24 | Caug/24 | Daug/24 | Caug/24 |

[C.lead]
Eb4/3 Gb4/3 Ab4/3 Bb4/3 Db5/3 Eb5/3 Gb5/3 Ab5/3 | Bb5/18 Ab5/6 | Gb5/12 Eb5/12 | Db5/6 Eb5/6 Ab5/12 |
Gb4/3 Ab4/3 Bb4/3 Db5/3 Eb5/3 Gb5/3 Ab5/3 Bb5/3 | Db6/18 Bb5/6 | Ab5/12 Gb5/12 | Eb5/24 |
[C.bass]
Eb3/24 | Eb3/24 | Gb3/24 | Gb3/24 |
Eb3/24 | Gb3/24 | Db3/24 | Eb3/24 |
[C.chords]
Ebm7/24 | Ebm7/24 | Gb6/24 | Gb6/24 |
Ebm7/24 | Gb6/24 | Gb6/24 | Ebm7/24 |
`;
// しずく(自作)。全音音階の粒
const drops = `
key: C
meter: 24
bpm: 46

[A.lead]
r/6 E6/3 r/9 C6/3 r/3 | r/12 G#5/3 r/9 | r/3 F#6/3 r/12 D6/3 r/3 | r/9 A#5/3 r/12 |
r/6 G#6/3 r/9 E6/3 r/3 | r/12 C6/3 r/9 | [E5 G#5]/12 [D5 F#5]/12 | [C5 E5]/24 |
[A.bass]
r/24 | A#2/24 | r/24 | A#2/24 |
r/24 | A#2/24 | A#2/24 | A#2/24 |
[A.chords]
Caug/24 | Caug/24 | Daug/24 | A#aug/24 |
Caug/24 | Caug/24 | Daug/24 | Caug/24 |
`;
const win = `
key: C
meter: 24
bpm: 46

[A.lead]
C4/3 E4/3 G4/3 C5/3 E5/3 G5/3 C6/3 E6/3 | [E5 G5 C6]/24 | [F5 A5 D6]/12 [G5 B5 E6]/12 | [E5 G5 C6]/24 | [E5 G5 C6]/24 |
[A.bass]
C3/24 | C3/24 | F3/12 G3/12 | C3/24 | C3/24 |
[A.chords]
C/24 | C/24 | F/12 G/12 | C/24 | C/24 |
`;

let evening = false;
export default {
  score: { drops, well: voiles, plain: voiles, win },
  band: {
    drop: { short: { lo: 60, hi: 108, sec: 1.4, tap: 0.05, parts: [[1, 1, 1], [2, 0.22, 0.35], [3.9, 0.08, 0.12]] }, seat: [0.2, 0.42, 0.65], centre: 84 },
  },
  plan: {
    // 井戸の渦：水の粒の上で、木管が三度で下りる
    drops: { vol: 1.8, form: [
      { s: 'A', lead: [['drop', 0, 0.8]], bass: [['cellos', 0, 0.3]], grid: [['harp', '1.......', 0.3]] },
    ] },
    well: { vol: 1.8, form: [
      { s: 'A', lead: [['flute', 0, 0.55], ['clarinet', 0, 0.35]], bass: [['pizz', 0, 0.55]], grid: [['drop', '1.3.2.3.', 0.28, 12]] },
      { s: 'B', lead: [['clarinet', 0, 0.75]], counter: [['drop', 0, 0.45]], bass: [['pizz', 0, 0.55]], grid: [['harp', '123.123.', 0.3]] },
    ] },
    // 地上：弦と竪琴。黒鍵の五音で空が開く
    plain: { vol: 1.8, speed: 1.12, form: [
      { s: 'C', lead: [['harp', 0, 0.8], ['flute', 0, 0.45]], bass: [['cellos', 0, 0.45]], grid: [['violins', 'x---', 0.25], ['triangle', 'x.......', 0.18]] },
      { s: 'A', lead: [['violins', 0, 0.55], ['oboe', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345678', 0.3], ['wood', '....x...', 0.2]] },
      { s: 'B', lead: [['horn', 0, 0.6], ['flute', 12, 0.3]], counter: [['celesta', 0, 0.4]], bass: [['cellos', 0, 0.5]], grid: [['harp', '1.3.5.3.', 0.35], ['wood', '..x...x.', 0.2]] },
      { s: 'C', lead: [['violins', 0, 0.65], ['glock', 12, 0.3]], bass: [['cellos', 0, 0.5]], grid: [['harp', '12345678', 0.35, 12], ['triangle', 'x...x...', 0.18]] },
    ] },
    // 夕方：同じ節を低く、ゆっくり
    dusk: { score: 'plain', vol: 1.8, speed: 0.95, form: [
      { s: 'B', lead: [['cellos', -12, 0.7]], counter: [['celesta', 0, 0.35]], bass: [['pizz', 0, 0.45]], grid: [['violins', 'x---', 0.22]] },
      { s: 'A', lead: [['horn', -12, 0.55], ['violins', 0, 0.3]], bass: [['cellos', 0, 0.45]], grid: [['harp', '1.2.3.4.', 0.32]] },
      { s: 'C', lead: [['oboe', 0, 0.55]], bass: [['cellos', 0, 0.45]], grid: [['harp', '12345678', 0.28], ['violins', 'x---', 0.22]] },
    ] },
    win: { vol: 0.85, fresh: true, last: true, form: [{ s: 'A', lead: [['violins', 0, 0.7], ['harp', 0, 0.7], ['glock', 12, 0.25]], bass: [['cellos', 0, 0.55]], grid: [['horn', 'x---', 0.3], ['triangle', 'x.......', 0.2]] }] },
  },
  scene(mode, b) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'pause') return null;
    const N = globalThis.NAZCA;
    if (mode !== 'play') { evening = false; return 'drops'; }
    if (b.vy < -6) return null;
    const at = (i) => Math.hypot(b.x - N.CHECKS[i][0], b.z - N.CHECKS[i][2]) < 3 && b.y > 1;
    if (at(4)) evening = true;
    if (b.y < 0.6) { evening = false; return 'well'; }
    if (b.y > 4) { evening = false; return 'drops'; }
    return b.y < 1.4 ? null : evening ? 'dusk' : 'plain';
  },
  world: { air: ['wind'], space: 0.6 },
  bridge: { run: 'harp', hold: [['violins', 0.2]], roll: 'timpani', swell: 'swell' },
};
