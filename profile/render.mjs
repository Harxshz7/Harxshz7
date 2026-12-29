import fs from 'node:fs';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const here = p => new URL(p, import.meta.url);
const cfg = JSON.parse(fs.readFileSync(here('config.json')));
const font = fs.readFileSync(here('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'));
const sample = !fs.existsSync(here('data/github.json'));

function sampleData() {
  const start = Date.UTC(2026, 0, 4);
  const weeks = Array.from({ length: 52 }, (_, w) => ({ contributionDays: Array.from({ length: 7 }, (_, d) => {
    const n = (w * 7 + d * 5) % 11, c = n > 6 ? 0 : n;
    return { date: new Date(start + (w * 7 + d) * 864e5).toISOString().slice(0, 10), contributionCount: c,
      contributionLevel: ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'][Math.min(4, Math.ceil(c / 2))] };
  }) }));
  const total = weeks.flatMap(w => w.contributionDays).reduce((a, d) => a + d.contributionCount, 0);
  const lang = (name, color, size) => ({ size, node: { name, color } });
  return { followers: { totalCount: 5 }, pullRequests: { totalCount: 12 }, issues: { totalCount: 4 },
    contributionsCollection: { totalCommitContributions: 300, contributionCalendar: { totalContributions: total, weeks } },
    repositories: { totalCount: 20, nodes: [{ name: '', stargazerCount: 3, languages: { edges: [
      lang('Java', '#b07219', 40), lang('TypeScript', '#3178c6', 30), lang('Python', '#3572A5', 20), lang('CSS', '#663399', 10)] } }] } };
}
const data = sample ? sampleData() : JSON.parse(fs.readFileSync(here('data/github.json')));

const themes = {
  light: { card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', dim: '#7A5E5A', sq: ['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'] },
  dark: { card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', dim: '#A98F8B', sq: ['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'] }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sq = (x, y, s, fill, delay, cls = 'p') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s / 5}" fill="${fill}"${delay == null ? '' : ` class="${cls}" style="animation-delay:${delay.toFixed(2)}s"`}/>`;
const tx = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const group = (delay, body, cls = 'p') => `<g class="${cls}" style="animation-delay:${delay.toFixed(2)}s">${body}</g>`;
const icon = (name, x, y, size, fill) => {
  const alias = { 'React Native': 'React', Java: 'OpenJDK', Email: 'Gmail' }[name] || name;
  const i = Object.values(icons).find(v => v?.title?.toLowerCase() === alias.toLowerCase());
  return i ? `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${i.path}" fill="${fill}"/>`
    : `<g fill="none" stroke="${fill}" stroke-width="3"><rect x="${x + 2}" y="${y + 2}" width="${size - 4}" height="${size - 4}" rx="6"/><path d="M${x + size * .3} ${y + size / 2}h${size * .4}"/></g>`;
};

async function save(file, w, h, t, body, label) {
  const chars = [...new Set(body.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, '') + '&<>"')].join('');
  const b64 = (await subsetFont(font, chars, { targetFormat: 'woff2' })).toString('base64');
  const css = `@font-face{font-family:M;src:url(data:font/woff2;base64,${b64})}text{font-family:M,monospace}
.p,.d,.s{animation:p 12s infinite backwards;transform-box:fill-box;transform-origin:center}
.d{animation-name:d}.s{animation-name:s}
@keyframes p{0%{opacity:0;transform:scale(.3)}4%,92%{opacity:1;transform:scale(1)}97%,100%{opacity:0}}
@keyframes d{0%{opacity:0;transform:translateY(-40px)}6%,92%{opacity:1;transform:none}97%,100%{opacity:0}}
@keyframes s{0%,3%,100%{filter:none;transform:none}1.5%{filter:brightness(1.6);transform:scale(1.35)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
  fs.writeFileSync(here(`cards/${file}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><style>${css}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>${body}</svg>`);
}

// 5x7 pixel font, rows as 5-bit numbers
const glyphs = { A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14], D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14], J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17], Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31] };

async function face(mode) {
  const file = here('photo.jpg');
  if (!fs.existsSync(file)) return Array.from({ length: 1600 }, (_, i) => {
    const x = i % 40, y = Math.floor(i / 40);
    return (y >= 6 && y < 34 && ((x >= 8 && x < 14) || (x >= 26 && x < 32))) || (y >= 17 && y < 23 && x >= 14 && x < 26) ? 4 : 0;
  });
  const { data: px } = await sharp(fs.readFileSync(file)).rotate().resize(40, 40, { fit: 'cover', position: 'attention' }).flatten({ background: '#fff' }).greyscale().normalise().toColourspace('b-w').raw().toBuffer({ resolveWithObject: true });
  const bg = (px[0] + px[39]) / 2;
  return [...px].map(v => Math.abs(v - bg) < 18 ? 0 : 1 + Math.min(6, Math.floor((mode === 'light' ? 255 - v : v) / 256 * 7)));
}

const days = data.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
let run = [], best = [];
for (const d of days) { run = d.contributionCount ? [...run, d] : []; if (run.length > best.length) best = run; }
let i = days.length - 1; if (!days[i].contributionCount) i--;
const cur = []; while (i >= 0 && days[i].contributionCount) cur.unshift(days[i--]);
const repos = data.repositories.nodes;

for (const [mode, t] of Object.entries(themes)) {
  const S = (file, w, h, body, label) => save(`${file}-${mode}`, w, h, t, body, label);
  const note = w => sample ? tx(w - 20, 30, 'Sample data', 14, t.dim, 'text-anchor="end"') : '';
  const title = s => tx(32, 48, s, 24, t.text);

  // header
  const shades = mode === 'light' ? ['#F7C6BF','#F3A79E','#F08A80','#E9504E','#E1141A','#9A0B10','#5A0D12'] : ['#5A0D12','#9A0B10','#E1141A','#FF5A5E','#F08A80','#F7C6BF','#FBF3EC'];
  if (!fs.existsSync(here('photo.jpg'))) shades[3] = t.sq[3];
  let b = (await face(mode)).map((v, n) => sq(30 + (n % 40) * 9, 30 + Math.floor(n / 40) * 9, 8, v ? shades[v - 1] : t.sq[0], (n % 40 + Math.floor(n / 40)) * .03)).join('');
  const name = [...cfg.name.toUpperCase()], cols = name.length * 6 + 1, c = Math.min(22, Math.floor(820 / cols)), left = 420;
  for (let x = 0; x < cols; x++) for (let y = 0; y < 9; y++) {
    b += sq(left + x * c, 60 + y * c, c - 3, t.sq[(x * 7 + y * 3 + x * y) % 5 % 2]);
    const g = glyphs[name[Math.floor((x - 1) / 6)]], col = (x - 1) % 6;
    if (x > 0 && y > 0 && y < 8 && col < 5 && g && (g[y - 1] >> (4 - col)) & 1) {
      b += sq(left + x * c, 60 + y * c, c - 3, t.sq[4], 1 + x * .05) + sq(left + x * c, 60 + y * c, c - 3, t.sq[4], 4 + x * .05, 's');
    }
  }
  b += tx(left, 320, cfg.role, 30, t.text) + tx(left, 362, cfg.location, 22, t.dim);
  await S('header', 1280, 420, b, `${cfg.name}, ${cfg.role}, ${cfg.location}`);

  // about
  b = title('git log --graph') + `<line x1="46" y1="84" x2="46" y2="${84 + (cfg.about.length - 1) * 48}" stroke="${t.sq[2]}" stroke-width="3"/>`;
  b += cfg.about.map(([msg, date], n) => {
    let h = 0; for (const ch of msg) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const y = 84 + n * 48;
    return group(.4 + n * .5, sq(38, y - 8, 16, t.sq[3]) + tx(76, y + 6, h.toString(16).padStart(7, '0').slice(0, 7), 18, t.sq[3]) + tx(180, y + 6, (n ? '' : '(HEAD -> main) ') + msg, 20, t.text) + tx(1248, y + 6, date, 16, t.dim, 'text-anchor="end"'));
  }).join('');
  await S('about', 1280, 110 + cfg.about.length * 48, b, 'About: ' + cfg.about.map(a => a[0]).join('; '));

  // stack
  b = cfg.stack.map((s, n) => {
    const x = 24 + (n % 8) * 155, y = 24 + Math.floor(n / 8) * 155;
    return group(n * .12, `<rect x="${x}" y="${y}" width="147" height="147" rx="14" fill="${t.sq[0]}"/>` + icon(s, x + 48, y + 30, 52, t.sq[3]) + tx(x + 73, y + 122, s === 'HTML5' ? 'HTML' : s, 16, t.text, 'text-anchor="middle"'));
  }).join('');
  await S('stack', 1280, 40 + Math.ceil(cfg.stack.length / 8) * 155, b, 'Stack: ' + cfg.stack.join(', '));

  // stats
  const stats = [['commits*', data.contributionsCollection.totalCommitContributions], ['PRs', data.pullRequests.totalCount], ['issues', data.issues.totalCount], ['stars', repos.reduce((a, r) => a + r.stargazerCount, 0)], ['repos', data.repositories.totalCount]];
  const top = Math.log(1 + Math.max(1, ...stats.map(s => s[1])));
  b = title('Stats') + note(630) + tx(598, 386, '* last 12 months', 13, t.dim, 'text-anchor="end"');
  stats.forEach(([label, v], n) => {
    const x = 55 + n * 112, count = v ? Math.max(1, Math.round(Math.log(1 + v) / top * 9)) : 0;
    for (let k = 0; k < count; k++) b += group(n * .25 + k * .1, sq(x, 322 - k * 26, 24, t.sq[3], null) + sq(x + 28, 322 - k * 26, 24, t.sq[2], null), 'd');
    b += tx(x + 26, 340 - count * 26 - 6, v, 22, t.text, 'text-anchor="middle"') + tx(x + 26, 368, label, 15, t.dim, 'text-anchor="middle"');
  });
  await S('stats', 630, 400, b, stats.map(s => `${s[1]} ${s[0]}`).join(', '));

  // languages: top 5 plus Other, rounded to exactly 100 squares
  const sizes = {};
  for (const r of repos) for (const e of r.languages.edges) (sizes[e.node.name] ??= { size: 0, color: e.node.color || t.dim }).size += e.size;
  let list = Object.entries(sizes).sort((a, z) => z[1].size - a[1].size);
  if (list.length > 6) list = [...list.slice(0, 5), ['Other', { size: list.slice(5).reduce((a, l) => a + l[1].size, 0), color: t.dim }]];
  const sum = list.reduce((a, l) => a + l[1].size, 0);
  const parts = list.map(([n, v]) => ({ n, color: v.color, exact: v.size / sum * 100, k: Math.floor(v.size / sum * 100) }));
  let rest = parts.length ? 100 - parts.reduce((a, p) => a + p.k, 0) : 0;
  [...parts].sort((a, z) => (z.exact - z.k) - (a.exact - a.k)).forEach(p => { if (rest-- > 0) p.k++; });
  const cells = parts.flatMap(p => Array(p.k).fill(p.color));
  b = title('Languages') + note(630) + cells.map((col, n) => sq(32 + (n % 10) * 31, 72 + Math.floor(n / 10) * 31, 27, col, n * .03)).join('');
  b += parts.map((p, n) => sq(370, 80 + n * 36, 18, p.color) + tx(398, 95 + n * 36, `${p.n} ${p.k}%`, 17, t.text)).join('');
  await S('languages', 630, 400, b, 'Languages: ' + parts.map(p => `${p.n} ${p.k}%`).join(', '));

  // streak
  const levels = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];
  b = title('Streak') + note(1280);
  data.contributionsCollection.contributionCalendar.weeks.forEach((w, x) => w.contributionDays.forEach(d => {
    const y = new Date(d.date + 'T00:00:00Z').getUTCDay(), at = best.indexOf(d);
    b += sq(32 + x * 17, 76 + y * 17, 14, t.sq[levels.indexOf(d.contributionLevel)], x * .03);
    if (at >= 0) b += sq(32 + x * 17, 76 + y * 17, 14, t.sq[4], 3 + at * Math.min(.2, 4 / best.length), 's');
  }));
  const range = a => a.length ? `${a[0].date} to ${a.at(-1).date}` : 'none yet';
  [['contributions, past year', data.contributionsCollection.contributionCalendar.totalContributions, ''], ['current streak', `${cur.length} day${cur.length === 1 ? '' : 's'}`, range(cur)], ['longest streak', `${best.length} day${best.length === 1 ? '' : 's'}`, range(best)]].forEach(([label, v, dates], n) => {
    const y = 66 + n * 62;
    b += tx(960, y + 16, v, 26, t.sq[3]) + tx(960, y + 34, label, 14, t.text) + tx(960, y + 50, dates, 12, t.dim);
  });
  await S('streak', 1280, 260, b, `Longest streak ${best.length} days, current ${cur.length} days`);

  await S('projects', 1280, 80, title('Projects') + [0,1,2,3,4].map(n => sq(1130 + n * 24, 30, 20, t.sq[n], n * .2)).join(''), 'Projects');
  for (const [n, p] of cfg.projects.entries()) {
    const lang = repos.find(r => r.name === p.repo)?.primaryLanguage;
    const lines = p.text.match(/.{1,48}(\s|$)/g);
    b = tx(32, 50, p.name, 28, t.text) + lines.map((l, k) => tx(32, 92 + k * 28, l.trim(), 19, t.dim)).join('');
    if (lang) b += sq(32, 177, 16, lang.color || t.dim) + tx(56, 191, lang.name, 16, t.text);
    b += tx(598, 191, p.tags.join(' / '), 16, t.sq[3], 'text-anchor="end"') + [0,1,2,3,4].map(k => sq(490 + k * 22, 32, 18, t.sq[k], k * .2 + n * .2)).join('');
    await S(`project-${n}`, 630, 220, b, `${p.name}: ${p.text}`);
  }
  for (const [label, url] of Object.entries(cfg.links)) if (url)
    await S(`link-${label.toLowerCase()}`, 300, 80, group(.2, (label === 'LinkedIn' ? sq(70, 24, 32, t.sq[3]) + tx(86, 47, 'in', 18, t.card, 'text-anchor="middle"') : icon(label, 70, 24, 32, t.sq[3])) + tx(118, 48, label, 22, t.text)), label);

  b = tx(32, 44, 'git push origin main', 20, t.text) + Array.from({ length: 50 }, (_, n) => sq(32 + n * 24.4, 66, 20, t.sq[3], .5 + n * .1)).join('') + group(5.8, tx(32, 124, 'Everything up-to-date', 20, t.dim));
  await S('footer', 1280, 150, b, 'git push origin main: Everything up-to-date');
}

const pic = (file, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${file}-dark.svg"><img src="profile/cards/${file}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
const link = (url, inner) => `<a href="${esc(url)}">${inner}</a>`;
const projects = cfg.projects.map((p, n) => link(`https://github.com/${cfg.user}/${p.repo}`, pic(`project-${n}`, `${p.name}: ${p.text}`, '49%')));
fs.writeFileSync(here('../README.md'), [
  pic('header', `${cfg.name}, ${cfg.role}, ${cfg.location}`, '100%'),
  pic('about', 'About me', '100%'),
  pic('stack', 'Stack: ' + cfg.stack.join(', '), '100%'),
  pic('stats', 'GitHub stats', '49%') + '\n' + pic('languages', 'Languages', '49%'),
  pic('streak', 'Contribution streak', '100%'),
  pic('projects', 'Projects', '100%'),
  projects.join('\n'),
  Object.entries(cfg.links).filter(l => l[1]).map(([k, u]) => link(u.includes('@') && !u.includes(':') ? 'mailto:' + u : u, pic(`link-${k.toLowerCase()}`, k, '23%'))).join('\n'),
  pic('footer', 'Everything up-to-date', '100%')
].map(s => `<p align="center">\n${s}\n</p>`).join('\n') + '\n');
