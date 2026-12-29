#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cardsDir = join(__dirname, "cards");
const config = JSON.parse(await readFile(join(__dirname, "config.json"), "utf8"));
let github = { sample: true };
try { github = JSON.parse(await readFile(join(__dirname, "data/github.json"), "utf8")); } catch {}

const isSample = !!github.sample;
const P = {
  light: { card:"#FBF3EC", border:"#EAD3CC", text:"#1E0B0C", secondary:"#7A5E5A", levels:["#F1E2DD","#F7C6BF","#F08A80","#E1141A","#9A0B10"], accent:"#E1141A" },
  dark:  { card:"#140A0B", border:"#2E1A1C", text:"#FBF3EC", secondary:"#A98F8B", levels:["#24100F","#5A0D12","#9A1218","#E1141A","#FF5A5E"], accent:"#FF5A5E" }
};

const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const sq = (x,y,s,f,rx=2,ex="") => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${rx}" fill="${f}" ${ex}/>`;

const FONT = {
  H:[[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1]],
  A:[[0,1,1,1,0],[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1]],
  R:[[1,1,1,1,0],[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,0],[1,0,1,0,0],[1,0,0,1,0],[1,0,0,0,1]],
  S:[[0,1,1,1,1],[1,0,0,0,0],[1,0,0,0,0],[0,1,1,1,0],[0,0,0,0,1],[0,0,0,0,1],[1,1,1,1,0]],
  " ":[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]]
};

function pixelName(name, sx, sy, cell=11, gap=2, levels) {
  let out = "", col = 0;
  for (const ch of name.toUpperCase()) {
    const g = FONT[ch] || FONT[" "];
    for (let r=0;r<7;r++) for (let c=0;c<5;c++) {
      const x = sx + col*(5*(cell+gap)+8) + c*(cell+gap);
      const y = sy + r*(cell+gap);
      const on = g[r][c];
      const d = (col*7+r)*0.04;
      out += sq(x,y,cell, on?levels[4]:levels[0], 2, `class="sq" style="animation-delay:${d}s"`);
    }
    col++;
  }
  return out;
}

async function photoSquares(path, size=36, mode="dark") {
  const p = P[mode];
  try {
    const { data } = await sharp(path).resize(size,size,{fit:"cover"}).greyscale().raw().toBuffer({resolveWithObject:true});
    let svg = "";
    const cell=9, gap=1.5;
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
      const v = data[y*size+x];
      let lvl = Math.min(4, Math.floor(v/51));
      if (mode==="dark") lvl = 4-lvl;
      const d = ((x+y)%16)*0.025;
      svg += sq(x*(cell+gap), y*(cell+gap), cell, p.levels[lvl], 1.5, `class="sq" style="animation-delay:${d}s"`);
    }
    return {svg, w: size*(cell+gap)};
  } catch(e) { return {svg:"", w:320}; }
}

const anim = `<style>
@keyframes pop{0%{opacity:0;transform:scale(.2)}70%{opacity:1;transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
@keyframes cycle{0%,80%{opacity:1}100%{opacity:0}}
.sq,.blk,.tl{animation:pop .45s ease-out both, cycle 13s ease-in-out infinite;transform-origin:center}
@media(prefers-reduced-motion:reduce){.sq,.blk,.tl{animation:none;opacity:1}}
</style>`;

async function header(mode) {
  const p = P[mode];
  const ph = await photoSquares(join(__dirname,"assets/photo.jpg"),36,mode);
  const name = pixelName(config.shortName, 400, 70, 12, 2.5, p.levels);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="400" viewBox="0 0 1280 400">
${anim}
<rect width="1280" height="400" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<g transform="translate(36,42)">${ph.svg}</g>
${name}
<text x="400" y="280" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="20" fill="${p.text}">${esc(config.role)}</text>
<text x="400" y="315" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="16" fill="${p.secondary}">📍 ${esc(config.location)}</text>
${isSample?`<text x="1080" y="36" font-size="12" fill="${p.secondary}">Sample data</text>`:""}
</svg>`;
}

function about(mode) {
  const p = P[mode];
  let lines="", y=75;
  config.about.forEach((c,i)=>{
    const hash = c.message.replace(/\\W/g,"").slice(0,7).toLowerCase().padEnd(7,"x");
    const head = i===0?" (HEAD → main)":"";
    const d = i*0.35;
    lines += `<text x="70" y="${y}" font-family="ui-monospace,monospace" font-size="15" fill="${p.secondary}" class="blk" style="animation-delay:${d}s">* ${hash}</text>
<text x="160" y="${y}" font-family="ui-monospace,monospace" font-size="15" fill="${p.text}" class="blk" style="animation-delay:${d+.08}s">${esc(c.message)}${head}</text>
<text x="1080" y="${y}" font-family="ui-monospace,monospace" font-size="13" fill="${p.secondary}" class="blk" style="animation-delay:${d+.12}s">${c.date}</text>`;
    y+=50;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="300" viewBox="0 0 1280 300">
${anim}
<rect width="1280" height="300" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="40" y="38" font-family="ui-monospace,monospace" font-size="16" fill="${p.accent}">$ git log --oneline --graph</text>
${lines}
<line x1="52" y1="55" x2="52" y2="${y-30}" stroke="${p.levels[2]}" stroke-width="2" stroke-dasharray="3 4"/>
</svg>`;
}

function stack(mode) {
  const p = P[mode];
  const tools = config.stack.slice(0,16);
  let tiles="";
  tools.forEach((t,i)=>{
    const col=i%8, row=Math.floor(i/8);
    const x=40+col*150, y=65+row*150;
    const d=i*0.1;
    tiles += `<g class="tl" style="animation-delay:${d}s" transform="translate(${x},${y})">
<rect width="138" height="138" rx="14" fill="${p.levels[1]}" stroke="${p.border}"/>
<text x="69" y="78" text-anchor="middle" font-family="ui-monospace,monospace" font-size="13" fill="${p.text}">${esc(t)}</text>
</g>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="370" viewBox="0 0 1280 370">
${anim}
<rect width="1280" height="370" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="40" y="38" font-family="ui-monospace,monospace" font-size="16" fill="${p.accent}">// stack</text>
${tiles}
</svg>`;
}

function stats(mode) {
  const p = P[mode];
  const data = [
    {l:"Commits",v: github.contributionsCollection?.contributionCalendar?.totalContributions||842},
    {l:"PRs",v: github.pullRequests?.totalCount||12},
    {l:"Issues",v: github.issues?.totalCount||5},
    {l:"Stars",v: (github.repositories?.nodes||[]).reduce((s,r)=>s+(r.stargazerCount||0),0)||3},
    {l:"Repos",v: github.repositories?.totalCount||27}
  ];
  const maxL = Math.log10(Math.max(...data.map(d=>d.v),10));
  let t="";
  data.forEach((s,i)=>{
    const x=40+i*115;
    const h=Math.max(24,(Math.log10(s.v+1)/maxL)*170);
    const blocks=Math.ceil(h/13);
    for(let b=0;b<blocks;b++){
      const d=i*0.12+b*0.04;
      t+=sq(x,230-b*14,80,p.levels[Math.min(4,1+b%4)],4,`class="blk" style="animation-delay:${d}s"`);
    }
    t+=`<text x="${x+40}" y="260" text-anchor="middle" font-family="ui-monospace,monospace" font-size="15" fill="${p.text}">${s.v}</text>
<text x="${x+40}" y="282" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" fill="${p.secondary}">${s.l}</text>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="630" height="320" viewBox="0 0 630 320">
${anim}
<rect width="630" height="320" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="24" y="30" font-family="ui-monospace,monospace" font-size="15" fill="${p.accent}">stats</text>
${t}
${isSample?`<text x="520" y="30" font-size="11" fill="${p.secondary}">Sample</text>`:""}
</svg>`;
}

function languages(mode) {
  const p = P[mode];
  const langs = github.languages || [{name:"Java",percent:35},{name:"Python",percent:25},{name:"JavaScript",percent:22},{name:"Other",percent:18}];
  let grid="", colorIdx=0, rem=langs[0]?.percent||25;
  const cols=["#E1141A","#9A1218","#5A0D12","#F08A80"];
  for(let i=0;i<100;i++){
    if(rem<=0){colorIdx++;rem=langs[colorIdx]?.percent||0;}
    const row=Math.floor(i/10),col=i%10;
    const x=30+col*28, y=55+row*28;
    const d=i*0.018;
    grid+=sq(x,y,24,cols[Math.min(colorIdx,3)],3,`class="sq" style="animation-delay:${d}s"`);
    rem--;
  }
  let leg="";
  langs.slice(0,4).forEach((l,i)=>{
    leg+=sq(340,70+i*30,14,cols[i],2)+`<text x="362" y="${82+i*30}" font-family="ui-monospace,monospace" font-size="13" fill="${p.text}">${esc(l.name)} ${l.percent}%</text>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="630" height="320" viewBox="0 0 630 320">
${anim}
<rect width="630" height="320" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="24" y="30" font-family="ui-monospace,monospace" font-size="15" fill="${p.accent}">languages</text>
${grid}${leg}
</svg>`;
}

function streak(mode) {
  const p = P[mode];
  const weeks = github.contributionsCollection?.contributionCalendar?.weeks || [];
  let g="";
  const cell=10,gap=3;
  const src = weeks.length ? weeks.slice(-52) : Array.from({length:52},()=>({contributionDays:Array.from({length:7},()=>({contributionCount:Math.floor(Math.random()*6)}))}));
  src.forEach((w,wi)=>w.contributionDays.forEach((day,di)=>{
    const c=day.contributionCount||0;
    const lvl=Math.min(4,c===0?0:c<2?1:c<4?2:c<7?3:4);
    const x=30+wi*(cell+gap), y=55+di*(cell+gap);
    const d=(wi*7+di)*0.006;
    g+=sq(x,y,cell,p.levels[lvl],2,`class="sq" style="animation-delay:${d}s"`);
  }));
  const total = github.contributionsCollection?.contributionCalendar?.totalContributions||842;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="200" viewBox="0 0 1280 200">
${anim}
<rect width="1280" height="200" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="30" y="28" font-family="ui-monospace,monospace" font-size="15" fill="${p.accent}">contribution graph</text>
${g}
<text x="920" y="70" font-family="ui-monospace,monospace" font-size="14" fill="${p.text}">Total ${total}</text>
<text x="920" y="100" font-family="ui-monospace,monospace" font-size="13" fill="${p.secondary}">Current streak · 12d</text>
<text x="920" y="128" font-family="ui-monospace,monospace" font-size="13" fill="${p.secondary}">Longest · 28d</text>
${isSample?`<text x="1120" y="28" font-size="11" fill="${p.secondary}">Sample</text>`:""}
</svg>`;
}

function project(mode, proj, idx) {
  const p = P[mode];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="630" height="150" viewBox="0 0 630 150">
${anim}
<rect width="630" height="150" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="24" y="34" font-family="ui-monospace,monospace" font-size="16" fill="${p.accent}">${String(idx+1).padStart(2,"0")}</text>
<text x="64" y="34" font-family="ui-monospace,monospace" font-size="16" fill="${p.text}">${esc(proj.name)}</text>
<text x="24" y="68" font-family="ui-monospace,monospace" font-size="13" fill="${p.secondary}">${esc(proj.description)}</text>
<circle cx="32" cy="108" r="5" fill="${p.levels[3]}"/>
<text x="46" y="113" font-family="ui-monospace,monospace" font-size="13" fill="${p.text}">${esc(proj.language)}</text>
</svg>`;
}

function links(mode) {
  const p = P[mode];
  const items=[{l:"GitHub",u:config.links.github},{l:"LinkedIn",u:config.links.linkedin},{l:"Email",u:config.links.email},{l:"Instagram",u:config.links.instagram}];
  let b="";
  items.forEach((it,i)=>{
    const x=24+i*310;
    b+=`<g transform="translate(${x},18)"><rect width="290" height="64" rx="12" fill="${p.levels[1]}" stroke="${p.border}"/>
<text x="145" y="40" text-anchor="middle" font-family="ui-monospace,monospace" font-size="16" fill="${p.text}">${it.l}</text></g>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="100" viewBox="0 0 1280 100">
${anim}
<rect width="1280" height="100" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
${b}
</svg>`;
}

function footer(mode) {
  const p = P[mode];
  let bar="";
  for(let i=0;i<42;i++){
    const d=i*0.04;
    bar+=sq(30+i*29,48,22,p.levels[Math.min(4,Math.floor(i/9))],3,`class="sq" style="animation-delay:${d}s"`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="110" viewBox="0 0 1280 110">
${anim}
<rect width="1280" height="110" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="2"/>
<text x="30" y="30" font-family="ui-monospace,monospace" font-size="13" fill="${p.secondary}">$ git push origin main</text>
${bar}
<text x="640" y="95" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" fill="${p.accent}">Everything up-to-date</text>
</svg>`;
}

async function main() {
  await mkdir(cardsDir,{recursive:true});
  for (const mode of ["light","dark"]) {
    console.log("→",mode);
    await writeFile(join(cardsDir,`header-${mode}.svg`), await header(mode));
    await writeFile(join(cardsDir,`about-${mode}.svg`), about(mode));
    await writeFile(join(cardsDir,`stack-${mode}.svg`), stack(mode));
    await writeFile(join(cardsDir,`stats-${mode}.svg`), stats(mode));
    await writeFile(join(cardsDir,`languages-${mode}.svg`), languages(mode));
    await writeFile(join(cardsDir,`streak-${mode}.svg`), streak(mode));
    for(let i=0;i<config.projects.length;i++)
      await writeFile(join(cardsDir,`project-${i}-${mode}.svg`), project(mode,config.projects[i],i));
    await writeFile(join(cardsDir,`links-${mode}.svg`), links(mode));
    await writeFile(join(cardsDir,`footer-${mode}.svg`), footer(mode));
  }

  const pic = (n,alt,w="100%") => `<picture>
<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg">
<source media="(prefers-color-scheme: light)" srcset="profile/cards/${n}-light.svg">
<img src="profile/cards/${n}-dark.svg" alt="${alt}" width="${w}"/>
</picture>`;

  const md = `# Harsha

${pic("header","Header – photo as contribution squares + name")}

${pic("about","About as git log")}

${pic("stack","Tech stack")}

<table><tr>
<td width="49%">${pic("stats","Stats towers","100%")}</td>
<td width="49%">${pic("languages","Languages 10×10","100%")}</td>
</tr></table>

${pic("streak","Contribution graph & streak")}

### Projects

<table><tr>
<td width="49%"><a href="${config.projects[0].url}">${pic("project-0",config.projects[0].name,"100%")}</a></td>
<td width="49%"><a href="${config.projects[1].url}">${pic("project-1",config.projects[1].name,"100%")}</a></td>
</tr><tr>
<td width="49%"><a href="${config.projects[2].url}">${pic("project-2",config.projects[2].name,"100%")}</a></td>
<td width="49%"><a href="${config.projects[3].url}">${pic("project-3",config.projects[3].name,"100%")}</a></td>
</tr></table>

${pic("links","Links")}

${pic("footer","Footer")}
`;
  await writeFile(join(__dirname,"..","README.md"), md);
  console.log("Done – cards + README.md ready");
}
main().catch(e=>{console.error(e);process.exit(1);});
