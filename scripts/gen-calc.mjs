// Generates data/calc.json — 150 numeric drill questions (40 Electronics + 110 Mechanical)
// Deterministic (seeded), so re-running gives the same file.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261201);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });

// numeric question: builds 4 unique choices from the correct value + typical mistakes
function num(q, qt, correct, wrongs, e, unit = ['', '']) {
  const seen = new Set([fmt(correct)]);
  const out = [];
  const pad = [correct * 2, correct / 2, correct * 10, correct + 5, correct * 3, correct + 10, correct / 4, correct + 1];
  for (const w of [...wrongs, ...pad]) {
    if (out.length === 3) break;
    if (!Number.isFinite(w) || w <= 0) continue;
    const f = fmt(w);
    if (seen.has(f)) continue;
    seen.add(f);
    out.push(w);
  }
  const vals = shuffle([correct, ...out]);
  const u = (v, s) => (s ? `${fmt(v)} ${s}` : fmt(v));
  return {
    q, qt,
    c: vals.map((v) => u(v, unit[0])),
    ct: vals.map((v) => u(v, unit[1])),
    a: vals.indexOf(correct),
    e,
  };
}
// text question: first choice given is the correct one
function txt(q, qt, en, th, e) {
  const order = shuffle([0, 1, 2, 3]);
  return { q, qt, c: order.map((i) => en[i]), ct: order.map((i) => th[i]), a: order.indexOf(0), e };
}

const A = ['A', 'A'], V = ['V', 'V'], OHM = ['ohms', 'โอห์ม'], W = ['watts', 'วัตต์'], RPM = ['rpm', 'rpm'];
const LB = ['lb', 'ปอนด์'], KG = ['kg', 'กก.'], IN = ['inches', 'นิ้ว'], FT = ['ft', 'ฟุต'], MS = ['m/s', 'm/s'];

// ---------------- Electronics ----------------
const EI = [
  () => {
    const R = pick([2, 3, 4, 5, 6, 8, 10, 12]), I = pick([2, 3, 4, 5, 6, 8, 10]), v = R * I;
    return num(
      `A ${v}-volt source is connected across a ${R}-ohm resistor. How much current flows?`,
      `แหล่งจ่ายไฟ ${v} โวลต์ ต่อคร่อมตัวต้านทาน ${R} โอห์ม จะมีกระแสไหลเท่าไร`,
      I, [v * R, v + R, R / v, v - R],
      `กฎของโอห์ม: I = V ÷ R = ${v} ÷ ${R} = ${I} แอมป์ (ถ้าคูณจะได้ ${fmt(v * R)} ซึ่งผิด — หากระแสต้อง "หาร" ด้วยความต้านทาน)`, A);
  },
  () => {
    const R = pick([3, 4, 5, 6, 8, 10, 15, 20]), I = pick([2, 3, 4, 5, 6]), v = R * I;
    return num(
      `A current of ${I} amps flows through a ${R}-ohm resistor. What is the voltage across the resistor?`,
      `กระแส ${I} แอมป์ ไหลผ่านตัวต้านทาน ${R} โอห์ม แรงดันตกคร่อมตัวต้านทานเท่ากับเท่าไร`,
      v, [R / I, R + I, R - I, I / R],
      `กฎของโอห์ม: V = I × R = ${I} × ${R} = ${v} โวลต์`, V);
  },
  () => {
    const R = pick([2, 3, 4, 6, 8, 12, 20, 24, 30]), I = pick([2, 3, 4, 5, 10]), v = R * I;
    return num(
      `A ${v}-volt circuit draws ${I} amps. What is the resistance of the circuit?`,
      `วงจร ${v} โวลต์ ดึงกระแส ${I} แอมป์ ความต้านทานของวงจรเท่ากับเท่าไร`,
      R, [v * I, v + I, v - I, I / v],
      `กฎของโอห์ม: R = V ÷ I = ${v} ÷ ${I} = ${R} โอห์ม`, OHM);
  },
  () => {
    const v = pick([12, 24, 120, 240]), I = pick([2, 3, 4, 5, 10, 15, 20]), P = v * I;
    return num(
      `An appliance draws ${I} amps from a ${v}-volt supply. How much power does it use?`,
      `เครื่องใช้ไฟฟ้าดึงกระแส ${I} แอมป์ จากไฟ ${v} โวลต์ ใช้กำลังไฟฟ้าเท่าไร`,
      P, [v / I, v + I, P * 10, P / 10],
      `กำลังไฟฟ้า: P = V × I = ${v} × ${I} = ${fmt(P)} วัตต์`, W);
  },
  () => {
    const v = pick([12, 120, 240]), I = pick([2, 4, 5, 8, 10, 12, 15]), P = v * I;
    return num(
      `A ${fmt(P)}-watt device is plugged into a ${v}-volt outlet. How much current does it draw?`,
      `อุปกรณ์ ${fmt(P)} วัตต์ เสียบกับไฟ ${v} โวลต์ จะดึงกระแสเท่าไร`,
      I, [P * v, P - v, v / P, I * 10],
      `จาก P = V × I ดังนั้น I = P ÷ V = ${fmt(P)} ÷ ${v} = ${I} แอมป์`, A);
  },
  () => {
    const r = [pick([2, 4, 5, 10, 20]), pick([3, 6, 8, 15, 30]), pick([5, 10, 12, 25])];
    const n = pick([2, 3]); const rs = r.slice(0, n); const sum = rs.reduce((a, b) => a + b, 0);
    const prod = rs.reduce((a, b) => a * b, 1);
    return num(
      `Resistors of ${rs.join(', ').replace(/, (\d+)$/, ' and $1')} ohms are connected in series. What is the total resistance?`,
      `ตัวต้านทาน ${rs.join(', ')} โอห์ม ต่อกันแบบอนุกรม ความต้านทานรวมเท่ากับเท่าไร`,
      sum, [n === 2 ? prod / sum : sum / n, prod, Math.max(...rs), Math.min(...rs)],
      `ต่ออนุกรม (series) ให้นำความต้านทานมาบวกกันตรง ๆ: ${rs.join(' + ')} = ${sum} โอห์ม ความต้านทานรวมแบบอนุกรมจะมากกว่าตัวที่มากที่สุดเสมอ`, OHM);
  },
  () => {
    const n = pick([2, 3, 4]), each = n * pick([2, 3, 4, 5, 6, 10, 25]);
    const word = { 2: 'Two', 3: 'Three', 4: 'Four' }[n];
    return num(
      `${word} ${each}-ohm resistors are connected in parallel. What is the total resistance?`,
      `ตัวต้านทาน ${each} โอห์ม จำนวน ${n} ตัว ต่อกันแบบขนาน ความต้านทานรวมเท่ากับเท่าไร`,
      each / n, [each * n, each, each + n, each / n / 2],
      `ตัวต้านทานค่าเท่ากันต่อขนาน (parallel): R รวม = R ÷ จำนวนตัว = ${each} ÷ ${n} = ${fmt(each / n)} โอห์ม ต่อขนานแล้วความต้านทานรวมจะ "น้อยลง" เสมอ เพราะกระแสมีทางไหลเพิ่ม (ถ้าบวกกันจะได้ ${each * n} ซึ่งเป็นสูตรของอนุกรม)`, OHM);
  },
  () => {
    const kw = pick([0.5, 1, 1.5, 2, 3]), h = pick([2, 3, 4, 5, 6, 8, 10]);
    return num(
      `An appliance rated at ${fmt(kw * 1000)} watts is left on for ${h} hours. How many kilowatt-hours of energy does it use?`,
      `เครื่องใช้ไฟฟ้าขนาด ${fmt(kw * 1000)} วัตต์ เปิดทิ้งไว้ ${h} ชั่วโมง ใช้พลังงานไฟฟ้ากี่กิโลวัตต์-ชั่วโมง (kWh)`,
      kw * h, [kw * 1000 * h, (kw * 1000) / h, kw + h, kw * h * 10],
      `พลังงาน (kWh) = กิโลวัตต์ × ชั่วโมง ก่อนอื่นแปลง ${fmt(kw * 1000)} วัตต์ = ${kw} kW แล้ว ${kw} × ${h} = ${fmt(kw * h)} kWh (หน่วยที่การไฟฟ้าใช้คิดค่าไฟ)`, ['kWh', 'kWh (หน่วย)']);
  },
];

// ---------------- Mechanical ----------------
const dirs = { cw: ['clockwise', 'ตามเข็มนาฬิกา'], ccw: ['counterclockwise', 'ทวนเข็มนาฬิกา'] };

const MC = [
  () => {
    const t1 = pick([10, 12, 15, 20, 24, 30]), k = pick([2, 3, 4, 5]), t2 = t1 * k, n2 = pick([20, 30, 50, 60, 80, 100, 120]), n1 = n2 * k;
    return num(
      `A driver gear with ${t1} teeth turns at ${fmt(n1)} rpm and meshes with a driven gear that has ${t2} teeth. How fast does the driven gear turn?`,
      `เฟืองขับ ${t1} ฟัน หมุน ${fmt(n1)} rpm ขบกับเฟืองตาม ${t2} ฟัน เฟืองตามหมุนเร็วเท่าไร`,
      n2, [n1 * k, n1, n1 - t2, n2 / 2],
      `ฟัน × รอบ เท่ากันทั้งสองเฟือง: ${t1} × ${fmt(n1)} = ${t2} × N → N = ${fmt(t1 * n1)} ÷ ${t2} = ${fmt(n2)} rpm เฟืองที่ฟันมากกว่าจะหมุนช้ากว่าเสมอ`, RPM);
  },
  () => {
    const t1 = pick([12, 15, 18, 20, 25, 30]), k = pick([2, 3, 4]), n1 = pick([120, 240, 300, 360, 600]), n2 = n1 / k, t2 = t1 * k;
    return num(
      `A ${t1}-tooth gear turning at ${n1} rpm drives a second gear at ${n2} rpm. How many teeth does the second gear have?`,
      `เฟือง ${t1} ฟัน หมุน ${n1} rpm ขับเฟืองตัวที่สองให้หมุน ${n2} rpm เฟืองตัวที่สองมีกี่ฟัน`,
      t2, [t1 / k, t1, t1 + k, t2 * 2],
      `ฟัน × รอบ เท่ากัน: ${t1} × ${n1} = T × ${n2} → T = ${fmt(t1 * n1)} ÷ ${n2} = ${t2} ฟัน เฟืองที่หมุนช้ากว่าต้องมีฟันมากกว่า`, ['teeth', 'ฟัน']);
  },
  () => {
    const n = pick([2, 3]), rs = [pick([2, 3, 4, 5]), pick([2, 3, 4]), pick([2, 5])].slice(0, n);
    const total = rs.reduce((a, b) => a * b, 1), out = pick([5, 10, 12, 15, 20, 25, 30, 50]), inp = out * total;
    const sum = rs.reduce((a, b) => a + b, 0);
    return num(
      `A gear train has ${n === 2 ? 'two' : 'three'} reduction stages with ratios of ${rs.map((r) => r + ':1').join(', ').replace(/, ([^,]+)$/, ' and $1')}. If the input shaft turns at ${fmt(inp)} rpm, what is the output speed?`,
      `ชุดเฟืองทดมี ${n} ขั้น อัตราทด ${rs.map((r) => r + ':1').join(', ')} ถ้าเพลาขาเข้าหมุน ${fmt(inp)} rpm ความเร็วขาออกเท่ากับเท่าไร`,
      out, [inp / sum, inp / rs[0], inp * total, out * 2],
      `อัตราทดหลายขั้นให้ "คูณ" กัน: ${rs.join(' × ')} = ${total}:1 แล้ว ${fmt(inp)} ÷ ${total} = ${fmt(out)} rpm (กับดัก: ถ้าบวกอัตราทดเป็น ${sum} จะได้คำตอบผิด)`, RPM);
  },
  () => {
    const d1 = pick([3, 4, 5, 6, 8]), k = pick([2, 3, 4]), d2 = d1 * k, n2 = pick([100, 150, 200, 300, 400, 450]), n1 = n2 * k;
    return num(
      `A ${d1}-inch pulley turning at ${fmt(n1)} rpm drives a ${d2}-inch pulley with a belt. How fast does the larger pulley turn?`,
      `รอกขนาด ${d1} นิ้ว หมุน ${fmt(n1)} rpm ขับรอกขนาด ${d2} นิ้วด้วยสายพาน รอกตัวใหญ่หมุนเร็วเท่าไร`,
      n2, [n1 * k, n1, n1 - d2, n2 * 2],
      `เส้นผ่านศูนย์กลาง × รอบ เท่ากัน: ${d1} × ${fmt(n1)} = ${d2} × N → N = ${fmt(d1 * n1)} ÷ ${d2} = ${fmt(n2)} rpm รอกใหญ่หมุนช้ากว่ารอกเล็ก`, RPM);
  },
  () => {
    const d2 = pick([4, 5, 6, 8, 10]), F = pick([5, 8, 10, 12, 15, 20]), d1 = pick([2, 3, 4].filter((x) => (F * d2) % x === 0 && x !== d2)) ?? 2, Wt = (F * d2) / d1;
    return num(
      `A ${Wt} lb weight rests ${d1} ft from the fulcrum of a lever. What force applied ${d2} ft from the fulcrum on the other side will balance it?`,
      `น้ำหนัก ${Wt} ปอนด์ วางห่างจุดหมุนของคาน ${d1} ฟุต ต้องออกแรงเท่าไรที่ระยะ ${d2} ฟุตอีกด้านหนึ่งจึงจะสมดุล`,
      F, [Wt * d1, (Wt * d2) / d1, Wt - d2, Wt / d1],
      `โมเมนต์สมดุล: น้ำหนัก × ระยะ = แรง × ระยะ → ${Wt} × ${d1} = F × ${d2} → F = ${Wt * d1} ÷ ${d2} = ${F} ปอนด์ ยิ่งออกแรงไกลจุดหมุน ยิ่งใช้แรงน้อย`, LB);
  },
  () => {
    const d2 = pick([4, 5, 6, 8, 10]), F = pick([4, 6, 8, 9, 10, 12]), d1 = pick([2, 3, 4].filter((x) => (F * d2) % x === 0 && x !== d2)) ?? 2, Wt = (F * d2) / d1, x = pick([3, 4, 5, 6, 7]);
    return num(
      `A ${Wt} kg weight is ${d1} m to the right of a lever's fulcrum, and a ${x} kg weight sits directly on the fulcrum. What force ${d2} m to the left of the fulcrum balances the lever?`,
      `น้ำหนัก ${Wt} กก. อยู่ห่างจุดหมุนของคานไปทางขวา ${d1} ม. และมีน้ำหนัก ${x} กก. วางบนจุดหมุนพอดี ต้องออกแรงเท่าไรที่ระยะ ${d2} ม. ทางซ้ายของจุดหมุนเพื่อให้คานสมดุล`,
      F, [((Wt + x) * d1) / d2, F + x, Wt * d1, (Wt * d1 + x) / d2],
      `น้ำหนัก ${x} กก. อยู่บนจุดหมุน ระยะ = 0 จึงไม่มีโมเมนต์ ตัดทิ้งได้เลย (ตัวหลอก) → ${Wt} × ${d1} = F × ${d2} → F = ${Wt * d1} ÷ ${d2} = ${F} กก.`, KG);
  },
  () => {
    const F = pick([10, 15, 20, 25, 30]), k = pick([2, 3, 4, 5]), Wt = F * k, d1 = pick([1, 2, 3]), d2 = d1 * k;
    return num(
      `A ${Wt} lb load is ${d1} ft from the fulcrum. How far from the fulcrum on the other side must a ${F} lb force be applied to balance it?`,
      `น้ำหนัก ${Wt} ปอนด์ อยู่ห่างจุดหมุน ${d1} ฟุต ต้องออกแรง ${F} ปอนด์ ที่ระยะห่างจุดหมุนเท่าไรอีกด้านหนึ่งจึงจะสมดุล`,
      d2, [d1 / k, d1, Wt / d1 / F, d2 + d1],
      `โมเมนต์สมดุล: ${Wt} × ${d1} = ${F} × d → d = ${Wt * d1} ÷ ${F} = ${d2} ฟุต แรงน้อยกว่า ${k} เท่า จึงต้องอยู่ไกลกว่า ${k} เท่า`, FT);
  },
  () => {
    const u = pick([2, 3, 4, 5, 6, 8, 10]), a = pick([2, 3, 4, 5, 6]), t = pick([3, 4, 5, 6, 8, 10]);
    return num(
      `An object moving at ${u} m/s accelerates at ${a} m/s² for ${t} seconds. What is its final velocity?`,
      `วัตถุเคลื่อนที่ด้วยความเร็ว ${u} m/s แล้วเร่งด้วยความเร่ง ${a} m/s² เป็นเวลา ${t} วินาที ความเร็วสุดท้ายเท่ากับเท่าไร`,
      u + a * t, [a * t, u * a * t, u + a + t, (u + a) * t],
      `v = u + at = ${u} + (${a} × ${t}) = ${u} + ${a * t} = ${u + a * t} m/s (${a * t} m/s เป็นเพียงความเร็วที่เพิ่มขึ้น ต้องบวกความเร็วต้น ${u} ด้วย)`, MS);
  },
  () => {
    const s = pick([30, 40, 45, 50, 55, 60, 65]), t = pick([2, 3, 4, 5, 6]);
    return num(
      `A truck travels at a constant ${s} mph for ${t} hours. How far does it travel?`,
      `รถบรรทุกวิ่งด้วยความเร็วคงที่ ${s} ไมล์ต่อชั่วโมง เป็นเวลา ${t} ชั่วโมง วิ่งได้ระยะทางเท่าไร`,
      s * t, [s / t, s + t, s * t * 2, s * (t - 1)],
      `ระยะทาง = ความเร็ว × เวลา = ${s} × ${t} = ${s * t} ไมล์`, ['miles', 'ไมล์']);
  },
  () => {
    const per = pick([2, 3, 4, 5]), load = pick([100, 200, 250, 300, 400, 500]), psi = load * per, more = pick([200, 400, 500, 600, 800, 1000, 1500]), max = psi + more * per;
    return num(
      `A beam can withstand a maximum of ${fmt(max)} psi. A ${load} lb load creates ${fmt(psi)} psi of stress. How much MORE weight can the beam support?`,
      `คานรับความเค้นได้สูงสุด ${fmt(max)} psi น้ำหนัก ${load} ปอนด์ ทำให้เกิดความเค้น ${fmt(psi)} psi คานรับน้ำหนัก "เพิ่มได้อีก" เท่าไร`,
      more, [more + load, max - psi, max / per / 2, load],
      `① psi ต่อปอนด์ = ${fmt(psi)} ÷ ${load} = ${per} ② psi ที่เหลือ = ${fmt(max)} − ${fmt(psi)} = ${fmt(max - psi)} ③ น้ำหนักที่เพิ่มได้ = ${fmt(max - psi)} ÷ ${per} = ${fmt(more)} ปอนด์ (${fmt(more + load)} คือน้ำหนักรวมทั้งหมด ไม่ใช่ส่วนที่ "เพิ่มได้อีก")`, LB);
  },
  () => {
    const same = pick([15, 20, 25, 30, 40]), small = pick([5, 10, 15]), big = small + pick([5, 10, 15]);
    const axis = pick([0, 1]); // 0: E/W cancel, N/S differ; 1: N/S cancel
    const names = [['north', 'เหนือ'], ['south', 'ใต้'], ['east', 'ตะวันออก'], ['west', 'ตะวันตก']];
    const f = axis === 0 ? { east: same, west: same, north: 0, south: 0 } : { north: same, south: same, east: 0, west: 0 };
    const [winKey, loseKey] = shuffle(axis === 0 ? ['north', 'south'] : ['east', 'west']);
    f[winKey] = big; f[loseKey] = small;
    const th = Object.fromEntries(names);
    const order = ['east', 'west', 'north', 'south'];
    const opp = { north: 'south', south: 'north', east: 'west', west: 'east' };
    const cancel = axis === 0 ? ['east', 'west'] : ['north', 'south'];
    return txt(
      `A ring is pulled by four ropes: ${order.map((k) => `${f[k]} lb ${k}`).join(', ').replace(/, ([^,]+)$/, ' and $1')}. In which direction does the ring move?`,
      `ห่วงถูกดึงด้วยเชือกสี่เส้น: ${order.map((k) => `${f[k]} ปอนด์ไปทาง${th[k]}`).join(', ')} ห่วงจะเคลื่อนที่ไปทางใด`,
      [`Toward the ${winKey}`, `Toward the ${opp[winKey]}`, `Toward the ${cancel[0]}`, 'It does not move'],
      [`ไปทาง${th[winKey]}`, `ไปทาง${th[opp[winKey]]}`, `ไปทาง${th[cancel[0]]}`, 'ไม่เคลื่อนที่'],
      `แรงสวนทางกันให้หักลบกัน: ${th[cancel[0]]}กับ${th[cancel[1]]} ${same} − ${same} = 0 หักล้างกันหมด · ${th[winKey]}กับ${th[loseKey]}: ${big} − ${small} = ${big - small} ปอนด์ ไปทาง${th[winKey]}ซึ่งมีแรงมากกว่า`);
  },
  () => {
    const n = pick([2, 3, 4, 5, 6]), eff = pick([20, 25, 30, 40, 50, 60]), load = n * eff;
    return num(
      `A block and tackle has ${n} rope segments supporting the load. Ignoring friction, how much effort is needed to lift a ${load} lb load?`,
      `ชุดรอกพวงมีเชือกรับน้ำหนัก ${n} เส้น ถ้าไม่คิดแรงเสียดทาน ต้องออกแรงเท่าไรเพื่อยกน้ำหนัก ${load} ปอนด์`,
      eff, [load * n, load, load - n, load / (n + 1)],
      `การได้เปรียบเชิงกล (MA) ของรอก = จำนวนเส้นเชือกที่รับน้ำหนัก = ${n} → แรงที่ใช้ = ${load} ÷ ${n} = ${eff} ปอนด์ (แต่ต้องดึงเชือกยาวขึ้น ${n} เท่า)`, LB);
  },
  () => {
    const t1 = pick([10, 12, 15, 16, 20, 25]), k = pick([2, 3, 4, 5]), t2 = t1 * k;
    return num(
      `A driver gear with ${t1} teeth turns a driven gear with ${t2} teeth. What is the mechanical advantage (torque gain) of this gear set?`,
      `เฟืองขับ ${t1} ฟัน ขับเฟืองตาม ${t2} ฟัน การได้เปรียบเชิงกล (แรงบิดที่เพิ่มขึ้น) ของชุดเฟืองนี้เท่ากับเท่าไร`,
      k, [1 / k, t2 - t1, t2 + t1, k * 2],
      `MA ของเฟือง = ฟันเฟืองตาม ÷ ฟันเฟืองขับ = ${t2} ÷ ${t1} = ${k} เฟืองตามหมุนช้าลง ${k} เท่า แต่แรงบิดเพิ่ม ${k} เท่า`);
  },
  () => {
    const k = pick([2, 3, 4, 5]), drv = pick([2, 3, 4, 5, 6, 8]), driven = drv * k;
    return num(
      `In a belt drive, mechanical advantage is defined as driver diameter ÷ driven diameter. The MA is 1/${k} and the driven pulley is ${driven} inches across. What is the diameter of the driver pulley?`,
      `ในระบบสายพาน กำหนดให้ MA = เส้นผ่านศูนย์กลางล้อขับ ÷ ล้อตาม ถ้า MA = 1/${k} และล้อตามมีขนาด ${driven} นิ้ว ล้อขับมีเส้นผ่านศูนย์กลางเท่าไร`,
      drv, [driven * k, driven, driven - k, drv / 2],
      `1/${k} = ล้อขับ ÷ ${driven} → ล้อขับ = ${driven} ÷ ${k} = ${drv} นิ้ว (ถ้าคูณจะได้ ${driven * k} ซึ่งผิด — MA น้อยกว่า 1 แปลว่าล้อขับเล็กกว่าล้อตาม)`, IN);
  },
  () => {
    const start = pick(['top', 'bottom']), half = pick([true, true, false]), whole = pick([2, 3, 4, 5, 6, 7]);
    const turns = half ? `${whole}.5` : `${whole}`;
    const end = half ? (start === 'top' ? 'bottom' : 'top') : start;
    const TH = { top: 'บนสุด', bottom: 'ล่างสุด' };
    const other = end === 'top' ? 'bottom' : 'top';
    return txt(
      `A crankshaft starts with the piston at the ${start} of its stroke. After the crank turns exactly ${turns} times, where is the piston?`,
      `เพลาข้อเหวี่ยงเริ่มหมุนโดยลูกสูบอยู่ที่ตำแหน่ง${TH[start]}ของช่วงชัก หลังข้อเหวี่ยงหมุนครบ ${turns} รอบพอดี ลูกสูบอยู่ที่ใด`,
      [`At the ${end}`, `At the ${other}`, 'Halfway, moving up', 'Halfway, moving down'],
      [`${TH[end]}`, `${TH[other]}`, 'กึ่งกลาง กำลังเลื่อนขึ้น', 'กึ่งกลาง กำลังเลื่อนลง'],
      half
        ? `ตัดรอบเต็ม ${whole} รอบทิ้ง (ทุกรอบเต็มกลับมาที่เดิม) เหลือ 0.5 รอบ ครึ่งรอบพาลูกสูบจาก${TH[start]}ไป${TH[end]}`
        : `หมุนครบ ${whole} รอบเต็มพอดี ไม่มีเศษ ทุกรอบเต็มลูกสูบกลับมาที่เดิม จึงยังอยู่ที่${TH[end]}`);
  },
  () => {
    const F = pick([20, 25, 40, 50, 60, 80, 100]), d = pick([3, 4, 5, 6, 8, 10, 12]);
    return num(
      `How much work is done when a ${F} lb force pushes a crate ${d} ft across the floor?`,
      `ออกแรง ${F} ปอนด์ ดันลังไปตามพื้นเป็นระยะ ${d} ฟุต ได้งานเท่าไร`,
      F * d, [F / d, F + d, F * d * 2, F - d],
      `งาน (work) = แรง × ระยะทาง = ${F} × ${d} = ${fmt(F * d)} ฟุต-ปอนด์`, ['ft-lb', 'ฟุต-ปอนด์']);
  },
  () => {
    const p = pick([5, 10, 15, 20, 25, 40, 50]), a = pick([2, 4, 5, 8, 10, 20]), F = p * a;
    return num(
      `A force of ${fmt(F)} lb is spread evenly over an area of ${a} square inches. What is the pressure?`,
      `แรง ${fmt(F)} ปอนด์ กระจายสม่ำเสมอบนพื้นที่ ${a} ตารางนิ้ว ความดันเท่ากับเท่าไร`,
      p, [F * a, F - a, F + a, p * 2],
      `ความดัน = แรง ÷ พื้นที่ = ${fmt(F)} ÷ ${a} = ${p} psi (psi = pounds per square inch ปอนด์ต่อตารางนิ้ว) พื้นที่ยิ่งเล็ก ความดันยิ่งสูง`, ['psi', 'psi']);
  },
  () => {
    const h = pick([2, 3, 4, 5]), k = pick([2, 3, 4, 5]), L = h * k, eff = pick([20, 30, 40, 50, 60, 75]), Wt = eff * k;
    return num(
      `A ${Wt} lb barrel is rolled up a ramp that is ${L} ft long and ${h} ft high. Ignoring friction, how much force is needed?`,
      `กลิ้งถังหนัก ${Wt} ปอนด์ ขึ้นทางลาดที่ยาว ${L} ฟุต สูง ${h} ฟุต ถ้าไม่คิดแรงเสียดทาน ต้องออกแรงเท่าไร`,
      eff, [Wt * k, Wt, Wt / h, Wt / L],
      `MA ของพื้นเอียง (inclined plane) = ความยาว ÷ ความสูง = ${L} ÷ ${h} = ${k} → แรงที่ใช้ = ${Wt} ÷ ${k} = ${eff} ปอนด์ ทางลาดยิ่งยาว ยิ่งเบาแรง แต่ต้องเดินไกลขึ้น`, LB);
  },
  () => {
    const a1 = pick([1, 2, 4, 5]), k = pick([3, 4, 5, 10, 20]), a2 = a1 * k, f1 = pick([10, 20, 25, 50, 100]);
    return num(
      `In a hydraulic jack, a ${f1} lb force is applied to a small piston with an area of ${a1} sq in. The large piston has an area of ${a2} sq in. How much force does the large piston produce?`,
      `ในแม่แรงไฮดรอลิก ออกแรง ${f1} ปอนด์ บนลูกสูบเล็กพื้นที่ ${a1} ตารางนิ้ว ลูกสูบใหญ่มีพื้นที่ ${a2} ตารางนิ้ว ลูกสูบใหญ่ให้แรงเท่าไร`,
      f1 * k, [f1 / k, f1, f1 + a2, f1 * a2],
      `กฎของปาสคาล: ความดันเท่ากันทั้งระบบ → ความดัน = ${f1} ÷ ${a1} = ${fmt(f1 / a1)} psi → แรงที่ลูกสูบใหญ่ = ${fmt(f1 / a1)} × ${a2} = ${fmt(f1 * k)} ปอนด์ (พื้นที่ใหญ่กว่า ${k} เท่า แรงก็มากกว่า ${k} เท่า)`, LB);
  },
  () => {
    const n = pick([3, 4, 5, 6, 7, 8]), first = pick(['cw', 'ccw']);
    const same = n % 2 === 1, ans = same ? first : first === 'cw' ? 'ccw' : 'cw', oth = ans === 'cw' ? 'ccw' : 'cw';
    return txt(
      `${n} gears are meshed in a single row. If the first gear turns ${dirs[first][0]}, in which direction does the last (${n}th) gear turn?`,
      `เฟือง ${n} ตัวขบกันเรียงเป็นแถวเดียว ถ้าเฟืองตัวแรกหมุน${dirs[first][1]} เฟืองตัวสุดท้าย (ตัวที่ ${n}) หมุนทิศใด`,
      [dirs[ans][0][0].toUpperCase() + dirs[ans][0].slice(1), dirs[oth][0][0].toUpperCase() + dirs[oth][0].slice(1), 'It does not turn', 'It rocks back and forth'],
      [dirs[ans][1], dirs[oth][1], 'ไม่หมุน', 'โยกไปมา'],
      `เฟืองที่ขบกันจะกลับทิศทุกครั้ง เฟืองลำดับคี่ (1, 3, 5, ...) หมุนทิศเดียวกับตัวแรก ลำดับคู่ (2, 4, 6, ...) หมุนกลับทิศ ตัวที่ ${n} เป็นลำดับ${same ? 'คี่ จึงหมุนทิศเดียวกับตัวแรก' : 'คู่ จึงหมุนกลับทิศกับตัวแรก'} คือ${dirs[ans][1]}`);
  },
  () => {
    const ax = pick([1, 2, 3]), k = pick([3, 4, 5, 6, 8]), wh = ax * k, eff = pick([10, 15, 20, 25, 30]), load = eff * k;
    return num(
      `A wheel and axle has a wheel radius of ${wh} inches and an axle radius of ${ax} inch${ax > 1 ? 'es' : ''}. What force on the wheel's rim will lift a ${load} lb load hanging from the axle?`,
      `ล้อและเพลามีรัศมีล้อ ${wh} นิ้ว และรัศมีเพลา ${ax} นิ้ว ต้องออกแรงที่ขอบล้อเท่าไรจึงจะยกน้ำหนัก ${load} ปอนด์ที่แขวนจากเพลาได้`,
      eff, [load * k, load, load / ax / 2, load - wh],
      `MA ของล้อและเพลา (wheel and axle) = รัศมีล้อ ÷ รัศมีเพลา = ${wh} ÷ ${ax} = ${k} → แรงที่ใช้ = ${load} ÷ ${k} = ${eff} ปอนด์`, LB);
  },
  () => {
    const m = pick([2, 4, 5, 8, 10, 20, 50]), a = pick([2, 3, 4, 5, 6]);
    return num(
      `What net force is needed to accelerate a ${m} kg mass at ${a} m/s²?`,
      `ต้องใช้แรงลัพธ์เท่าไรเพื่อเร่งมวล ${m} กก. ด้วยความเร่ง ${a} m/s²`,
      m * a, [m / a, m + a, m * a * 2, m - a],
      `กฎข้อที่ 2 ของนิวตัน: F = m × a = ${m} × ${a} = ${m * a} นิวตัน`, ['N', 'นิวตัน']);
  },
];

function build(templates, perTemplate, prefix, cat) {
  const out = [], seen = new Set();
  for (const t of templates) {
    let made = 0, guard = 0;
    while (made < perTemplate && guard++ < 500) {
      const x = t();
      x.q = x.q.replace(/\bA (8[\d,]*|11|18)([ -])/g, 'An $1$2');
      if (seen.has(x.q)) continue;
      if (new Set(x.c).size !== 4 || x.a < 0) continue;
      seen.add(x.q);
      out.push({ id: `${prefix}-${String(out.length + 1).padStart(3, '0')}`, cat, ...x });
      made++;
    }
    if (made < perTemplate) throw new Error('template could not produce enough unique variants');
  }
  return out;
}

const all = [...build(EI, 5, 'calc-ei', 'EI'), ...build(MC, 5, 'calc-mc', 'MC')];
writeFileSync(join(root, 'data/calc.json'), JSON.stringify(all, null, 0).replace(/\},\{/g, '},\n{'));
console.log('calc questions:', all.length);
