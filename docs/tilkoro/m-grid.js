// 幾何学の谷の曲。バッハの鍵盤曲を、時刻に合わせてチェンバロ、古いシンセ、オルガンへと移す。
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const midi = (n) => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const name = (p) => NAMES[p % 12] + (Math.floor(p / 12) - 1);
const move = (text, k) => text.replace(/([A-G][#b]?\d)/g, (n) => name(midi(n) + k));
const bars = (list) => list.join(' | ') + ' |';
const each = (text, len) => text.split(' ').map((n) => `${n}/${len}`).join(' ');
const score = (head, parts) => head + Object.entries(parts).map(([k, v]) => `\n[${k}]\n${bars(v)}\n`).join('');

// ---- 平均律第1巻 前奏曲ハ長調（はじめの画面） ----
const C_PRELUDE = ['C4 E4 G4 C5 E5 C', 'C4 D4 A4 D5 F5 Dm7/C', 'B3 D4 G4 D5 F5 G7/B', 'C4 E4 G4 C5 E5 C', 'C4 E4 A4 E5 A5 Am/C', 'C4 D4 F#4 A4 D5 D7/C', 'B3 D4 G4 D5 G5 G/B', 'B3 C4 E4 G4 C5 Cmaj7/B',
  'A3 C4 E4 G4 C5 Am7', 'D3 A3 D4 F#4 C5 D7', 'G3 B3 D4 G4 B4 G', 'G3 Bb3 E4 G4 C#5 Edim/G', 'F3 A3 D4 A4 D5 Dm/F', 'F3 Ab3 D4 F4 B4 Ddim/F', 'E3 G3 C4 G4 C5 C/E', 'E3 F3 A3 C4 F4 Fmaj7/E',
  'D3 F3 A3 C4 F4 Dm7', 'G2 D3 G3 B3 F4 G7', 'C3 E3 G3 C4 E4 C'].map((s) => s.split(' '));
const prelude = (part) => {
  const lead = [], bass = [], chords = [];
  for (const [a, b, c, d, e, ch] of part) {
    const half = `r/6 ${each(`${c} ${d} ${e} ${c} ${d} ${e}`, 3)}`;
    lead.push(`${half} ${half}`);
    bass.push(`${a}/3 ${b}/21 ${a}/3 ${b}/21`);
    chords.push(`${ch}/48`);
  }
  return { lead, bass, chords };
};
const P1 = prelude(C_PRELUDE.slice(0, 8)), P2 = prelude(C_PRELUDE.slice(8));

// ---- インヴェンション1番（夜明けの高台） ----
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const deg = (d) => name(60 + 12 * Math.floor(d / 7) + MAJOR[((d % 7) + 7) % 7]);
const run = (list) => list.map((d) => `${deg(d)}/3`).join(' ');
const up = (d) => run([d, d + 1, d + 2, d + 3, d + 1, d + 2, d]);
const down = (d) => run([d, d - 1, d - 2, d - 3, d - 1, d - 2, d]);
const skip = (a, b, c, d) => each([a, b, c, d].map(deg).join(' '), 6);
const INV1 = {
  A: {
    lead: [`r/3 ${up(0)} ${skip(4, 7, 6, 7)}`, `${run([8, 4, 5, 6, 7, 5, 6, 4])} ${skip(8, 11, 10, 11)}`],
    bass: [`r/24 r/3 ${move(up(0), -12)}`, `G3/12 G2/12 r/3 ${move(up(4), -12)}`],
    chords: ['C/48', 'G/48'],
  },
  B: {
    lead: [`r/3 ${down(12)} ${skip(9, 10, 11, 9)}`, `r/3 ${down(10)} ${skip(7, 8, 9, 7)}`, `r/3 ${down(8)} ${skip(5, 6, 7, 5)}`, `r/3 ${up(3)} ${skip(9, 8, 8, 7)}`],
    bass: [`${each('A2 C3 E3 C3', 12)}`, `${each('F2 A2 C3 A2', 12)}`, `${each('D3 F3 A2 D3', 12)}`, `F2/12 G2/12 r/3 ${move(up(0), -24)}`],
    chords: ['Am/48', 'F/48', 'Dm/48', 'G7/24 C/24'],
  },
};
const INV1G = { lead: INV1.A.lead.map((b) => move(b, 7)), bass: INV1.A.bass.map((b) => move(b, -5)), chords: ['G/48', 'D/48'] };

// ---- インヴェンション4番（円柱の森） ----
const INV4 = {
  A: {
    lead: [each('D4 E4 F4 G4 A4 Bb4', 3), each('C#4 Bb4 A4 G4 F4 E4', 3), each('F4 A4 D5', 6), each('G4 C#5 E5', 6), each('D5 E5 F5 G5 A5 Bb5', 3), each('C#5 Bb5 A5 G5 F5 E5', 3), each('F5 D5 A4', 6), each('A4 E5 C#5', 6)],
    bass: ['r/18', 'r/18', each('D3 E3 F3 G3 A3 Bb3', 3), each('C#3 Bb3 A3 G3 F3 E3', 3), each('F3 A3 D4', 6), each('A2 E3 A3', 6), each('D3 F3 D3', 6), 'A2/18'],
    chords: ['Dm/18', 'A7/18', 'Dm/18', 'A7/18', 'Dm/18', 'A7/18', 'Dm/18', 'A/18'],
  },
  B: {
    lead: [each('A4 Bb4 C5 D5 E5 F5', 3), each('G4 F5 E5 D5 C5 Bb4', 3), each('A4 C5 F5', 6), each('D5 G5 Bb4', 6), each('G4 A4 Bb4 C5 D5 E5', 3), each('F4 E5 D5 C5 Bb4 A4', 3), each('Bb4 D5 G4', 6), each('A4 C#5 D5', 6)],
    bass: [each('F3 A3 F3', 6), each('C3 E3 C3', 6), each('F3 G3 A3 Bb3 C4 A3', 3), each('Bb3 A3 G3 F3 E3 D3', 3), each('E3 C3 E3', 6), each('D3 F3 D3', 6), each('G2 A2 Bb2 C3 D3 E3', 3), 'A2/12 D3/6'],
    chords: ['F/18', 'C7/18', 'F/18', 'Gm/18', 'C7/18', 'Dm/18', 'Gm/18', 'A7/12 Dm/6'],
  },
};

// ---- インヴェンション8番（階段の滝） ----
const FALL = each('E5 D5 C5 D5 C5 Bb4 A4 Bb4 A4 G4 F4 E4', 3);
const INV8 = {
  A: {
    lead: [each('F4 A4 F4 C5 F4 F5', 6), FALL, each('F4 C5 A4 F5 C5 A5', 6), move(FALL, 5), each('G5 E5 C5 E5 G5 Bb5', 6), each('A5 G5 F5 E5 D5 C5 Bb4 A4 G4 A4 Bb4 G4', 3)],
    bass: ['r/36', each('F3 A3 F3 C4 F3 F4', 6), move(FALL, -12), each('F3 C3 A2 F3 A3 F3', 6), each('C3 G3 E3 C3 E3 C3', 6), each('F3 A2 Bb2 D3 C3 E3', 6)],
    chords: ['F/36', 'C7/36', 'F/36', 'Bb/36', 'C7/36', 'F/18 C7/18'],
  },
  B: {
    lead: [each('C5 E5 C5 G5 C5 C6', 6), move(FALL, 7), each('D5 F5 D5 A5 D5 D6', 6), each('C6 Bb5 A5 Bb5 A5 G5 F5 G5 F5 E5 D5 C5', 3), each('Bb4 D5 F5 E5 D5 C5', 6), 'A4/6 C5/6 F5/24'],
    bass: [each('C3 G3 C3 E3 G3 E3', 6), each('C3 E3 G3 C4 G3 E3', 6), each('Bb2 F3 D3 F3 Bb3 F3', 6), each('A2 E3 C3 F3 A3 F3', 6), each('G2 D3 Bb2 C3 G3 C3', 6), 'F3/12 C3/12 F2/12'],
    chords: ['C/36', 'C7/36', 'Bb/36', 'F/36', 'Gm7/18 C7/18', 'F/36'],
  },
};

// ---- インヴェンション13番（だまし絵の門） ----
const HEAD = `r/3 ${each('E4 A4 C5 B4 E4 B4 D5', 3)} ${each('C5 E5 G#4 E5', 6)}`;
const TAIL = `${each('A4 E4 A4 C5 B4 E4 B4 D5', 3)} C5/6 A4/6 r/12`;
const INV13 = {
  A: {
    lead: [HEAD, TAIL, move(HEAD, 3), move(TAIL, 3)],
    bass: ['A2/6 A3/18 G#3/12 E3/12', `A3/12 A2/12 r/3 ${each('E3 A3 C4 B3 E3 B3 D4', 3)}`, 'C3/6 C4/18 B3/12 G3/12', `C4/6 C3/6 r/12 ${each('C3 E3 G3 B3', 6)}`],
    chords: ['Am/24 E7/24', 'Am/24 E7/12 Am/12', 'C/24 G7/24', 'C/24 G7/12 C/12'],
  },
  B: {
    lead: [each('E5 C5 A4 C5 E5 A5 E5 C5 D5 B4 G4 B4 D5 G5 D5 B4', 3), each('C5 A4 F4 A4 C5 F5 C5 A4 B4 G#4 E4 G#4 B4 E5 D5 B4', 3), each('C5 B4 A4 C5 B4 A4 G#4 B4 A4 E5 C5 A4 D5 C5 B4 G#4', 3), 'A4/48'],
    bass: ['A2/12 C3/12 G2/12 B2/12', 'F2/12 A2/12 E2/12 G#2/12', 'A2/12 D3/12 E3/12 E2/12', `r/3 ${each('E3 A3 C4 E4 C4 A3 E3', 3)} A2/24`],
    chords: ['Am/24 G/24', 'F/24 E7/24', 'Am/12 Dm/12 E7/24', 'Am/48'],
  },
};

// ---- 前奏曲ハ短調（球の湖） ----
const wave = ([top, a, b, low]) => each(`${top} ${a} ${b} ${a} ${low} ${a} ${b} ${a}`, 3);
const LAKE = (list) => ({
  lead: list.map((s) => { const w = wave(s.split(',')[0].split(' ')); return `${w} ${w}`; }),
  bass: list.map((s) => { const w = wave(s.split(',')[1].split(' ')); return `${w} ${w}`; }),
  chords: list.map((s) => `${s.split(',')[2]}/48`),
  counter: list.map((s) => `${s.split(',')[0].split(' ')[0]}/48`),
});
const L1 = LAKE(['C5 Eb4 D4 C4,C3 C4 B3 G3,Cm', 'Ab4 F4 E4 C4,C3 Ab3 G3 F3,Fm/C', 'B4 F4 Eb4 D4,C3 Ab3 G3 F3,Ddim/C', 'C5 G4 F4 Eb4,C3 G3 F3 Eb3,Cm']);
const L2 = LAKE(['Eb5 Ab4 G4 Eb4,C3 C4 B3 Ab3,Ab/C', 'D5 F#4 E4 D4,C3 A3 G3 F#3,D7/C', 'D5 G4 F#4 D4,B2 G3 F#3 D3,G/B', 'C5 Eb4 D4 C4,A2 F#3 E3 D3,Cdim/A']);

// ---- 小フーガ ト短調（光の格子の夜） ----
const SUBJECT = ['G4/12 D5/12 Bb4/18 A4/6', 'G4/6 Bb4/6 A4/6 G4/6 F#4/6 A4/6 D4/12', 'G4/6 D4/6 A4/6 D4/6 Bb4/6 A4/3 G4/3 A4/6 D4/6', 'G4/6 D4/3 G4/3 A4/6 D4/3 A4/3 Bb4/6 A4/3 G4/3 A4/3 D4/3 G4/6'];
const G_CHORDS = ['Gm/24 Eb/24', 'Gm/24 D/24', 'Gm/12 D/12 Gm/12 D/12', 'Gm/12 D7/12 Gm/24'];
const COUNTER = [each('Bb4 A4 G4 F4 G4 A4 Bb4 C5', 6), each('D5 C5 Bb4 A4 D5 C5 Bb4 A4', 6), each('Bb4 D5 C5 A4 D5 F#4 G4 A4', 6), each('Bb4 G4 C5 A4 D5 C5 Bb4 A4', 6)];
const FUGUE = {
  A: { lead: SUBJECT, bass: ['G2/48', 'G2/24 D3/24', 'G2/12 D3/12 G3/12 D3/12', 'G2/12 D3/12 G2/24'], chords: G_CHORDS },
  B: { lead: COUNTER, bass: SUBJECT.map((b) => move(b, -24)), chords: G_CHORDS },
  C: { lead: SUBJECT.map((b) => move(b, 7)), bass: COUNTER.map((b) => move(b, -17)), chords: ['Dm/24 Bb/24', 'Dm/24 A/24', 'Dm/12 A/12 Dm/12 A/12', 'Dm/12 A7/12 Dm/24'] },
};

const sections = (head, list) => {
  const parts = {};
  for (const [s, v] of Object.entries(list)) for (const [voice, b] of Object.entries(v)) parts[`${s}.${voice}`] = b;
  return score(head, parts);
};
const head = (key, meter, bpm) => `\nkey: ${key}\nmeter: ${meter}\nbpm: ${bpm}\n`;

const zoneOf = (x, z) => (z >= 33 ? 5 : x >= 27 && z >= 19.5 ? 4 : x >= 18 && z >= 20 ? 3 : x >= 11 && z >= 9 ? (z >= 22 ? 3 : 2) : z >= 10 ? 1 : 0);
const PLACES = ['dawn', 'forest', 'cascade', 'gate', 'lake', 'night'];

export default {
  score: {
    main: sections(head('C', 48, 66), { A: P1, B: P2 }),
    dawn: sections(head('C', 48, 84), { A: INV1.A, B: INV1.B, G: INV1G }),
    forest: sections(head('Dm', 18, 'x').replace('bpm: x', 'bpm8: 132'), INV4),
    cascade: sections(head('F', 36, 116), INV8),
    gate: sections(head('Am', 48, 92), INV13),
    lake: sections(head('Cm', 48, 72), { A: L1, B: L2 }),
    night: sections(head('Gm', 48, 92), FUGUE),
    win: `\nkey: C\nmeter: 48\nbpm: 100\n\n[A.lead]\n${each('C4 E4 G4 C5 E5 G4 C5 E5 F4 A4 D5 F5 G4 B4 D5 G5', 3)} | [E5 G5 C6]/48 |\n[A.bass]\nC3/24 F3/12 G2/12 | C2/48 |\n[A.chords]\nC/24 Dm/12 G7/12 | C/48 |\n`,
    timeup: `\nkey: Cm\nmeter: 48\nbpm: 70\n\n[A.lead]\nC5/12 B4/12 Bb4/12 A4/12 | Ab4/12 G4/36 | [C4 Eb4 G4]/48 |\n[A.bass]\nC3/24 F#2/24 | F2/12 G2/36 | C2/48 |\n[A.chords]\nCm/48 | Fm/12 G/36 | Cm/48 |\n`,
  },
  plan: {
    // はじめの画面。一度目はチェレスタ、二度目はハープと弦
    main: {
      vol: 1.15,
      form: [
        { s: 'A', lead: [['celesta', 12, 0.6]], bass: [['harp', 0, 0.7]] },
        { s: 'B', lead: [['celesta', 12, 0.55]], bass: [['harp', 0, 0.7]], grid: [['pad', 'o-------', 0.25]] },
        { s: 'A', lead: [['harp', 0, 0.85], ['glass', 12, 0.2]], bass: [['cellos', -12, 0.45]], grid: [['pad', '1-------', 0.3, 12]] },
      ],
    },
    dawn: {
      vol: 1.8,
      form: [
        { s: 'A', lead: [['harpsichord', 0, 0.9]], bass: [['harpsichord', 0, 0.8]] },
        { s: 'B', lead: [['harpsichord', 0, 0.9]], bass: [['harpsichord', 0, 0.8]] },
        { s: 'G', lead: [['flute', 0, 0.8]], bass: [['harpsichord', 0, 0.8]], grid: [['triangle', '....,...', 0.4]] },
        { s: 'A', lead: [['harpsichord', 0, 0.8], ['flute', 12, 0.25]], bass: [['pizz', 0, 0.8]], grid: [['violins', 'o---f---', 0.25, 12]] },
        { s: 'B', lead: [['oboe', 0, 0.6]], bass: [['pizz', 0, 0.8], ['cellos', 0, 0.3]], grid: [['harpsichord', '.x.x.x.x', 0.3]] },
      ],
    },
    forest: {
      vol: 1.7,
      form: [
        { s: 'A', lead: [['harpsichord', 0, 0.9]], bass: [['harpsichord', 0, 0.8]] },
        { s: 'B', lead: [['harpsichord', 0, 0.85], ['glock', 12, 0.2]], bass: [['harpsichord', 0, 0.8]], grid: [['triangle', 'x.....', 0.35]] },
        { s: 'A', lead: [['clarinet', 0, 0.7], ['celesta', 12, 0.35]], bass: [['bassoon', 0, 0.6]], grid: [['harp', '1.3.5.', 0.3, 12]] },
        { s: 'B', lead: [['flute', 0, 0.8]], bass: [['pizz', 0, 0.8]], grid: [['box', '..x.x.', 0.3, 12]] },
      ],
    },
    cascade: {
      vol: 1.35,
      form: [
        { s: 'A', lead: [['flute', 0, 0.8], ['glass', 0, 0.3]], bass: [['harpsichord', 0, 0.85]], grid: [['harp', '123454321.3.', 0.25, 12]] },
        { s: 'B', lead: [['harpsichord', 0, 0.9]], bass: [['pizz', 0, 0.8]], grid: [['glock', 'x...........', 0.25, 12]] },
        { s: 'A', lead: [['harpsichord', 0, 0.85], ['celesta', 12, 0.3]], bass: [['cellos', 0, 0.55, 's']], grid: [['violins', 'o---5---f---', 0.2, 12], ['hat', ',.,.,.,.,.,.', 0.3]] },
        { s: 'B', lead: [['oboe', 0, 0.55], ['glass', 0, 0.3]], bass: [['harpsichord', 0, 0.85]], grid: [['harp', '1.3.5.3.1.3.', 0.35]] },
        { s: 'A', lead: [['violins', 0, 0.45], ['harpsichord', 0, 0.6]], bass: [['pizz', 0, 0.8]], grid: [['harp', '543212345...', 0.25, 12]] },
      ],
    },
    // ここから古いシンセ
    gate: {
      vol: 1.8,
      form: [
        { s: 'A', lead: [['synth', 0, 0.55]], bass: [['synthbass', 0, 0.7]], grid: [['hat', ',.,.x.,.', 0.35]] },
        { s: 'B', lead: [['synth', 0, 0.55]], bass: [['synthbass', 0, 0.7]], grid: [['kick', 'x...x...', 0.5], ['hat', ',,x,,,x,', 0.3], ['pad', 'x-------', 0.2]] },
        { s: 'A', lead: [['harpsichord', 0, 0.8], ['synth', 12, 0.2]], bass: [['synthbass', 0, 0.7]], grid: [['kick', 'x.......', 0.5], ['pad', 'o---f---', 0.25, 12]] },
        { s: 'B', lead: [['glass', 0, 0.7], ['synth', -12, 0.35]], bass: [['cellos', 0, 0.6, 's'], ['synthbass', 0, 0.35]], grid: [['kick', 'x..x..x.', 0.4], ['tambourine', '..x...x.', 0.25]] },
      ],
    },
    lake: {
      vol: 1.1,
      form: [
        { s: 'A', lead: [['glass', 0, 0.6]], bass: [['harp', 0, 0.55]], grid: [['pad', '1-------', 0.35, 12]] },
        { s: 'B', lead: [['glass', 0, 0.6]], bass: [['harp', 0, 0.55]], counter: [['choir', 0, 0.35]], grid: [['pad', 'o-------', 0.3]] },
        { s: 'A', lead: [['celesta', 0, 0.65]], bass: [['synthbass', 0, 0.4]], counter: [['choir', 0, 0.45]], grid: [['triangle', 'x.......', 0.35]] },
        { s: 'B', lead: [['synth', 0, 0.3], ['glass', 12, 0.3]], bass: [['harp', 0, 0.55]], counter: [['violins', -12, 0.35]], grid: [['pad', 'o-------', 0.3]] },
      ],
    },
    // オルガンと電子の打楽器。くり返すたびに声部が増える
    night: {
      vol: 2.3,
      form: [
        { s: 'A', lead: [['organ', 0, 0.6]], bass: [['organ', 0, 0.45]], grid: [['box', '1.3.5.3.', 0.25, 0]] },
        { s: 'B', lead: [['synth', 0, 0.35]], bass: [['organ', 0, 0.6], ['synthbass', 0, 0.4]], grid: [['kick', 'x...x...', 0.5], ['hat', ',,x,,,x,', 0.3]] },
        { s: 'C', lead: [['organ', 0, 0.55], ['synth', 0, 0.2]], bass: [['synthbass', 0, 0.6]], grid: [['kick', 'x...x...', 0.55], ['snare', '..x...x.', 0.2], ['pad', 'o-------', 0.25]] },
        { s: 'B', lead: [['glass', 12, 0.45], ['organ', 0, 0.35]], bass: [['organ', 0, 0.55]], grid: [['choir', 'x-------', 0.3], ['timpani', 'o.......', 0.3]] },
      ],
    },
    win: { fresh: true, last: true, vol: 2.2, form: [{ s: 'A', lead: [['organ', 0, 0.6], ['glock', 12, 0.45]], bass: [['organ', 0, 0.5]], grid: [['choir', 'x-------', 0.35], ['cymbal', 'x.......', 0.3]] }] },
    timeup: { fresh: true, last: true, vol: 2, form: [{ s: 'A', lead: [['synth', 0, 0.4]], bass: [['synthbass', 0, 0.5]], grid: [['pad', 'x-------', 0.25]] }] },
  },
  scene(mode, ball) {
    if (mode === 'clear' || mode === 'won') return 'win';
    if (mode === 'over') return 'timeup';
    if (mode !== 'play') return mode === 'pause' ? null : 'main';
    return ball.vy < -6 ? null : PLACES[zoneOf(ball.x, ball.z)];
  },
  band: {
    harpsichord: { short: { lo: 36, hi: 96, sec: 1.4, tap: 0.08, parts: [[1, 1, 1.2], [2, 0.8, 1], [3, 0.6, 0.8], [4, 0.5, 0.6], [5, 0.4, 0.45], [6, 0.3, 0.35], [8, 0.2, 0.25]] }, seat: [0.1, 0.42, 0.3], centre: 62 },
    glass: { short: { lo: 48, hi: 108, sec: 2.4, tap: 0.04, parts: [[1, 1, 2], [2.76, 0.25, 0.8], [5.4, 0.08, 0.35]] }, seat: [-0.25, 0.4, 0.55], centre: 76 },
    synth: { long: { lo: 40, hi: 96, sec: 2.5, voices: 2, spread: 10, vib: 6, attack: 0.008, amp: (k, f) => (k % 2 ? 1 / k : 0) / (1 + (f / 2600) ** 2) }, seat: [0.15, 0.32, 0.35], centre: 69 },
    organ: { long: { lo: 36, hi: 90, sec: 4, voices: 3, spread: 6, vib: 2, attack: 0.03, amp: (k) => [0, 1, 0.7, 0.25, 0.5, 0.06, 0.2, 0, 0.3][k] || 0 }, seat: [0, 0.36, 0.55], centre: 62 },
    pad: { long: { lo: 40, hi: 84, sec: 4, voices: 6, spread: 20, vib: 3, attack: 0.5, amp: (k, f) => 1 / k / (1 + (f / 1800) ** 2) }, seat: [0, 0.4, 0.55], centre: 62 },
    choir: { long: { lo: 48, hi: 81, sec: 3.5, voices: 8, spread: 16, vib: 12, attack: 0.18, hiss: 0.02, amp: (k, f) => (Math.exp(-((Math.log2(f / 700) / 0.6) ** 2)) + 0.5 * Math.exp(-((Math.log2(f / 1150) / 0.4) ** 2)) + 0.15) / k }, seat: [0, 0.45, 0.6], centre: 64 },
    synthbass: { long: { lo: 28, hi: 62, sec: 2, voices: 2, spread: 7, vib: 0, attack: 0.01, amp: (k, f) => 1 / k / (1 + (f / 500) ** 2) }, seat: [0, 0.5, 0.1], centre: 43, low: 33 },
    kick: { drum: { sec: 0.35, noise: [0.08, 0.02, 0, 0.15], parts: [[0.12, 1, 0.28], [0.22, 0.3, 0.1]] }, seat: [0, 0.5, 0.15] },
    hat: { drum: { sec: 0.12, noise: [0.7, 0.06, 0.85, 1], parts: [] }, seat: [0.3, 0.13, 0.2] },
  },
  // 立体の世界の効果音。当たると、ガラスや積み木のような澄んだ音がする
  sounds: {
    hit: (s, t, v) => { const a = Math.min(v / 10, 1); s.tone(520, t, 0.09, a * 0.3, 'triangle', 390); s.tone(1560, t, 0.05, a * 0.12, 'sine'); },
    clack: (s, t, v) => { const a = Math.min(v / 10, 1); s.voice('glass', 1175, t, 0.4, a * 0.5); s.tone(300, t, 0.06, a * 0.25, 'square', 240); },
    hop: (s, t) => s.tone(330, t, 0.22, 0.22, 'square', 990),
    check: (s, t) => [784, 988, 1175, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.07, 1, 0.7)),
    goal: (s, t) => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => s.voice('glass', f, t + i * 0.08, 1.6, 0.8)); s.tone(131, t, 1.2, 0.25, 'sine', 262); },
    enemyout: (s, t) => [1175, 880, 659, 440].forEach((f, i) => s.tone(f, t + i * 0.09, 0.16, 0.16, 'square')),
    fall: (s, t) => { s.tone(880, t, 0.8, 0.22, 'triangle', 110); s.burst(t + 0.1, 0.5, 0.1, 500); },
  },
  world: { air: ['wind'], space: 0.45 },
  bridge: { run: 'harp', hold: [['pad', 0.25]], roll: 'timpani', swell: 'swell' },
};
