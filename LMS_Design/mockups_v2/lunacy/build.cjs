// Builds 185x374 mobile mockup SVGs (maroon theme) to paste into Lunacy.
const fs = require('fs');
const path = require('path');

const P = { // Lucide paths
  home: '<path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
  net: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  cap: '<path d="M22 10v6"/><path d="M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
};

const C = {
  maroon: '#781313', maroonSoft: '#F8E8E8', text: '#1F1A1A', muted: '#7A7070', line: '#EFE7E7',
  amber: '#E59A0A', amberSoft: '#FDF2DC', green: '#12A46B', greenSoft: '#E1F6EC',
  blue: '#0B8FE0', blueSoft: '#E2F2FC', violet: '#8B4BE8', violetSoft: '#F0E8FD',
  pink: '#E63D8A', pinkSoft: '#FDE7F1', red: '#E5383B', redSoft: '#FDE6E6', bg: '#FBF8F8',
};
const F = 'font-family="Inter, Segoe UI, sans-serif"';

const ic = (name, x, y, size, color, w = 2) =>
  `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[name]}</g>`;
const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const txt = (x, y, s, fill, weight, str, anchor = 'start') =>
  `<text x="${x}" y="${y}" ${F} font-size="${s}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${str}</text>`;
const tile = (x, y, s, bg, name, color, r = 5) => rect(x, y, s, s, r, bg) + ic(name, x + s * 0.2, y + s * 0.2, s * 0.6, color);
const bar = (x, y, w, pct, color) => rect(x, y, w, 3, 1.5, '#F0E9E9') + rect(x, y, Math.max(3, w * pct / 100), 3, 1.5, color);
const chip = (x, y, w, bg, color, icon, label) =>
  rect(x, y, w, 11, 5.5, bg) + ic(icon, x + 3.5, y + 2.5, 6, color, 2.6) + txt(x + 11.5, y + 7.8, 5.6, color, 700, label);

function header(title, sub) {
  return txt(10, 22, 11, C.text, 800, title) + txt(10, 32, 6.2, C.muted, 500, sub) +
    rect(150, 11, 24, 24, 8, C.maroonSoft) + ic('bell', 156, 17, 12, C.maroon) +
    `<circle cx="170" cy="14" r="3.2" fill="${C.red}" stroke="#fff" stroke-width="1.2"/>`;
}

function nav(active) {
  const items = [['home', 'Home'], ['book', 'Courses'], ['clip', 'Tasks'], ['chart', 'Grades']];
  let s = rect(0, 348, 185, 26, 0, '#FFFFFF') + rect(0, 348, 185, 0.8, 0, C.line);
  items.forEach(([i, l], k) => {
    const cx = 23 + k * 46;
    const on = k === active;
    if (on) s += rect(cx - 17, 350.5, 34, 21, 7, C.maroonSoft);
    s += ic(i, cx - 5, 352.5, 10, on ? C.maroon : '#A89E9E', on ? 2.4 : 2);
    s += txt(cx, 369, 5, on ? C.maroon : '#A89E9E', on ? 800 : 600, l, 'middle');
  });
  return s;
}

function tip(y, text1, text2) {
  return rect(9, y, 167, 30, 8, C.amberSoft, `stroke="#F3D58A" stroke-width="0.6" stroke-dasharray="2 1.5"`) +
    tile(14, y + 6, 18, '#FFFFFF', 'bulb', C.amber, 5) +
    txt(37, y + 13, 6.2, '#6B4A00', 800, text1) + txt(37, y + 22, 5.6, '#8A6A1A', 500, text2);
}

const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" width="185" height="374" viewBox="0 0 185 374">${rect(0, 0, 185, 374, 0, C.bg)}${body}</svg>`;

// ---------- Dashboard ----------
function dashboard() {
  let s = header('Welcome back, Tanzeel', 'Let’s keep learning today!');
  // stat cards (2x2)
  const stats = [
    [9, 42, C.maroon, '#FFFFFF', 'book', '12', 'Courses', true],
    [96, 42, C.green, '#FFFFFF', 'award', '3.68', 'GPA', true],
    [9, 102, C.amberSoft, C.amber, 'clip', '3', 'Due this week', false],
    [96, 102, C.blueSoft, C.blue, 'user', '92%', 'Attendance', false],
  ];
  stats.forEach(([x, y, bg, fg, i, n, l, solid]) => {
    s += rect(x, y, 80, 54, 9, bg);
    s += rect(x + 8, y + 8, 18, 18, 6, solid ? 'rgba(255,255,255,0.22)' : '#FFFFFF') + ic(i, x + 12, y + 12, 10, solid ? '#FFFFFF' : fg);
    s += txt(x + 8, y + 41, 12, solid ? '#FFFFFF' : C.text, 800, n);
    s += txt(x + 8, y + 49, 5.6, solid ? 'rgba(255,255,255,0.85)' : C.muted, 600, l);
  });
  // continue learning
  s += txt(10, 172, 7.5, C.text, 800, 'Continue learning') + txt(175, 172, 5.6, C.maroon, 700, 'See all', 'end');
  s += rect(9, 177, 167, 40, 9, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
  s += tile(15, 183, 26, C.maroon, 'code', '#FFFFFF', 8);
  s += txt(47, 192, 6.8, C.text, 800, 'Web Development') + txt(47, 200, 5.2, C.muted, 500, 'Next: Lecture 8 · 72% done');
  s += bar(47, 205, 92, 72, C.maroon);
  s += `<circle cx="158" cy="197" r="9" fill="${C.maroon}"/>` + ic('play', 154.5, 193.5, 7, '#FFFFFF', 2.6);
  // upcoming
  s += txt(10, 233, 7.5, C.text, 800, 'Upcoming deadlines');
  const dl = [[239, 'DEC', '2', C.red, C.redSoft, 'HTML &amp; CSS Page', 'Web Dev', 'alert', '2 days'],
              [268, 'DEC', '5', C.amber, C.amberSoft, 'ER Diagram', 'Databases', 'clock', '5 days']];
  dl.forEach(([y, m, d, c, cs, t, sub, i, lbl]) => {
    s += rect(9, y, 167, 25, 7, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
    s += rect(13, y + 3, 19, 19, 5, cs) + txt(22.5, y + 9.5, 4.2, c, 800, m, 'middle') + txt(22.5, y + 18, 7.5, c, 800, d, 'middle');
    s += txt(37, y + 11, 6.2, C.text, 700, t) + txt(37, y + 19, 5, C.muted, 500, sub);
    s += chip(131, y + 7, 40, cs, c, i, lbl);
  });
  s += tip(304, 'New to LearnHub?', 'Tap the ? button for a 2-min tour');
  return wrap(s + nav(0));
}

// ---------- Courses ----------
function courses() {
  let s = header('My Courses', '12 courses · tap one to start learning');
  s += rect(9, 41, 167, 18, 7, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`) + ic('search', 15, 46, 8, C.maroon) + txt(27, 52.5, 5.8, '#A89E9E', 500, 'Search courses…');
  // filter chips
  s += rect(9, 65, 26, 13, 6.5, C.maroon) + txt(22, 73.5, 5.6, '#FFFFFF', 700, 'All', 'middle');
  s += rect(39, 65, 46, 13, 6.5, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`) + txt(62, 73.5, 5.6, C.muted, 600, 'In progress', 'middle');
  s += rect(89, 65, 36, 13, 6.5, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`) + txt(107, 73.5, 5.6, C.muted, 600, 'Finished', 'middle');
  const list = [
    ['Web Development', 'Dr. Sara Ahmed', 'code', C.maroon, C.maroonSoft, 72],
    ['Database Systems', 'Prof. Usman Ali', 'db', C.blue, C.blueSoft, 45],
    ['UI/UX Design', 'Ms. Hina Raza', 'palette', C.pink, C.pinkSoft, 88],
    ['Data Structures', 'Dr. Bilal Shah', 'net', C.green, C.greenSoft, 30],
    ['Software Engineering', 'Dr. Ayesha Noor', 'wrench', C.amber, C.amberSoft, 60],
  ];
  list.forEach(([t, tch, i, c, cs, p], k) => {
    const y = 85 + k * 52;
    s += rect(9, y, 167, 46, 9, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
    s += rect(9, y, 4, 46, 2, c);
    s += tile(18, y + 8, 28, c, i, '#FFFFFF', 8);
    s += txt(52, y + 15, 6.8, C.text, 800, t) + txt(52, y + 23, 5.2, C.muted, 500, tch);
    s += bar(52, y + 31, 88, p, c) + txt(52, y + 41, 5, C.muted, 600, 'Progress') + txt(140, y + 41, 5.2, c, 800, p + '%', 'end');
    s += `<circle cx="160" cy="${y + 23}" r="8" fill="${cs}"/>` + ic('chev', 156, y + 19, 8, c, 2.6);
  });
  return wrap(s + nav(1));
}

// ---------- Assignments ----------
function assignments() {
  let s = header('Assignments', 'Submit your work before the due date');
  const sum = [[9, C.redSoft, C.red, 'alert', '3', 'To do'], [65, C.violetSoft, C.violet, 'send', '1', 'Submitted'], [121, C.greenSoft, C.green, 'award', '2', 'Graded']];
  sum.forEach(([x, cs, c, i, n, l]) => {
    s += rect(x, 41, 55, 32, 8, cs) + rect(x + 5, 47, 20, 20, 6, '#FFFFFF') + ic(i, x + 9, 51, 12, c);
    s += txt(x + 30, 57, 10, c, 800, n) + txt(x + 30, 65.5, 5, C.text, 600, l);
  });
  // how to submit
  s += txt(10, 86, 6, C.muted, 800, 'HOW TO SUBMIT — 3 EASY STEPS');
  const steps = [[9, '1', 'Open', 'eye', C.maroon], [66, '2', 'Upload', 'upload', C.amber], [123, '3', 'Submit', 'send', C.green]];
  steps.forEach(([x, n, l, i, c], k) => {
    s += rect(x, 91, 53, 22, 7, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
    s += `<circle cx="${x + 11}" cy="102" r="6.5" fill="${c}"/>` + txt(x + 11, 104.3, 6.2, '#FFFFFF', 800, n, 'middle');
    s += ic(i, x + 21, 97.5, 9, c) + txt(x + 32, 104.5, 5.8, C.text, 700, l);
  });
  const rows = [
    ['HTML &amp; CSS Page', 'Web Dev · Dec 2', 'code', C.maroon, C.redSoft, C.red, 'alert', 'Due in 2 days', 'Submit', true],
    ['ER Diagram', 'Databases · Dec 5', 'db', C.blue, C.amberSoft, C.amber, 'clock', 'Due in 5 days', 'Submit', true],
    ['Mobile Wireframe', 'UI/UX · Dec 9', 'palette', C.pink, C.blueSoft, C.blue, 'clip', 'To do', 'Start', true],
    ['Linked List', 'Data Str. · Nov 25', 'net', C.green, C.violetSoft, C.violet, 'send', 'Submitted', 'View', false],
    ['Requirements Doc', 'Software · Nov 20', 'wrench', C.amber, C.greenSoft, C.green, 'award', 'Graded 92%', 'View', false],
  ];
  rows.forEach(([t, sub, i, c, cs2, c2, si, sl, btn, primary], k) => {
    const y = 121 + k * 45;
    s += rect(9, y, 167, 40, 9, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
    s += tile(15, y + 7, 26, c, i, '#FFFFFF', 8);
    s += txt(47, y + 14, 6.6, C.text, 800, t) + txt(47, y + 22, 5, C.muted, 500, sub);
    s += chip(47, y + 25.5, sl.length * 3.1 + 15, cs2, c2, si, sl);
    s += rect(137, y + 12, 33, 16, 6, primary ? C.maroon : '#FFFFFF', primary ? '' : `stroke="${C.line}" stroke-width="0.8"`);
    s += txt(153.5, y + 22.2, 5.8, primary ? '#FFFFFF' : C.text, 700, btn, 'middle');
  });
  return wrap(s + nav(2));
}

// ---------- Grades ----------
function grades() {
  let s = header('My Grades', 'Fall Semester 2026');
  // GPA card
  s += `<defs><linearGradient id="gm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#781313"/><stop offset="1" stop-color="#B0302A"/></linearGradient></defs>`;
  s += rect(9, 41, 167, 60, 11, 'url(#gm)');
  s += rect(17, 50, 22, 22, 7, 'rgba(255,255,255,0.2)') + ic('cap', 21, 54, 14, '#FFFFFF');
  s += txt(17, 89, 6, 'rgba(255,255,255,0.85)', 600, 'Current GPA') + txt(45, 69, 18, '#FFFFFF', 800, '3.68');
  s += rect(86, 78, 46, 12, 6, 'rgba(255,255,255,0.2)') + ic('check', 90, 81, 6.5, '#FFFFFF', 2.6) + txt(98.5, 86, 5.4, '#FFFFFF', 700, 'Good standing');
  const R = 17, circ = 2 * Math.PI * R;
  s += `<circle cx="154" cy="71" r="${R}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="5"/>`;
  s += `<circle cx="154" cy="71" r="${R}" fill="none" stroke="#FFD36B" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(circ * 3.68 / 4).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 154 71)"/>`;
  s += txt(154, 70, 6.5, '#FFFFFF', 800, 'A-', 'middle') + txt(154, 77, 4.2, 'rgba(255,255,255,0.8)', 600, 'Average', 'middle');
  // table header
  s += rect(9, 109, 167, 17, 6, C.maroonSoft);
  s += txt(16, 120, 5.6, C.maroon, 800, 'SUBJECT') + txt(118, 120, 5.6, C.maroon, 800, 'SCORE', 'middle') + txt(163, 120, 5.6, C.maroon, 800, 'GRADE', 'middle');
  const rows = [
    ['Web Development', 'code', C.maroon, 88, 'A-'], ['Database Systems', 'db', C.blue, 78, 'B'],
    ['UI/UX Design', 'palette', C.pink, 94, 'A'], ['Data Structures', 'net', C.green, 71, 'C+'],
    ['Software Eng.', 'wrench', C.amber, 90, 'A-'],
  ];
  const gc = g => g[0] === 'A' ? [C.green, C.greenSoft] : g[0] === 'B' ? [C.blue, C.blueSoft] : [C.amber, C.amberSoft];
  rows.forEach(([t, i, c, p, g], k) => {
    const y = 130 + k * 33;
    const [g1, g2] = gc(g);
    s += rect(9, y, 167, 29, 8, '#FFFFFF', `stroke="${C.line}" stroke-width="0.8"`);
    s += tile(14, y + 5, 19, c, i, '#FFFFFF', 6);
    s += txt(38, y + 17.5, 6.2, C.text, 700, t);
    s += txt(104, y + 13, 6.2, C.text, 800, p + '%') + bar(104, y + 17, 26, p, g1);
    s += rect(150, y + 6, 23, 17, 6, g2) + txt(161.5, y + 17.6, 7, g1, 800, g, 'middle');
  });
  // legend tip
  s += rect(9, 299, 167, 41, 8, C.amberSoft, `stroke="#F3D58A" stroke-width="0.6" stroke-dasharray="2 1.5"`);
  s += ic('bulb', 15, 304, 9, C.amber) + txt(27, 311, 6, '#6B4A00', 800, 'What do grades mean?');
  const leg = [[15, 'A', '90%+ Great', C.green, C.greenSoft], [68, 'B', '80%+ Good', C.blue, C.blueSoft], [121, 'C', '70%+ Okay', C.amber, '#FFFFFF']];
  leg.forEach(([x, g, l, c, cs]) => {
    s += rect(x, 318, 11, 11, 3.5, cs) + txt(x + 5.5, 326, 6.2, c, 800, g, 'middle') + txt(x + 14, 326, 5.2, '#6B4A00', 600, l);
  });
  return wrap(s + nav(3));
}

const out = path.join(__dirname);
for (const [n, f] of Object.entries({ dashboard, courses, assignments, grades })) {
  fs.writeFileSync(path.join(out, `${n}.svg`), f());
}
console.log('ok');
