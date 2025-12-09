



```dataviewjs
// ---- SVG Visuals: Calendar, Sparklines, Clickable Pie (DataviewJS) ----
// Renders into container elements that exist in your dashboard HTML:
// - #va-calendar-svg  -> the heatmap calendar SVG
// - #va-spark-current-svg  -> current streak sparkline SVG
// - #va-spark-highest-svg  -> highest streak sparkline SVG
// - #va-pie-svg            -> pie chart SVG
// - #va-pie-legend         -> clickable legend
//
// Make sure these container divs exist in the HTML of your dashboard (I can provide small HTML wrappers).
(async () => {
const today = new Date();
const todayISO = today.toISOString().slice(0,10);

// --- 1) Load pages and raw content (cache once) ---
const pages = dv.pages('"Activities"').where(p=>p.type !== undefined).values;
const rawCache = {};
for (const p of pages) rawCache[p.file.path] = await dv.io.load(p.file.path);

// --- Helpers ---
function stripStars(s){ return s ? s.replace(/\*/g,'') : ''; }
function parseDurationFromLine(line){
  const cleaned = stripStars(line);
  const m = cleaned.match(/Duration:\s*(\d+)\s*min/i);
  return m ? Number(m[1]) : null;
}
function parseDateFromLine(line){
  const m = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

// Sum minutes from lines with Date >= fromISO
function sumSince(raw, fromISO){
  let sum = 0;
  const lines = raw.split('\n');
  for (const L of lines){
    const min = parseDurationFromLine(L);
    const d = parseDateFromLine(L);
    if (min !== null && d && d >= fromISO) sum += min;
  }
  return sum;
}

// returns last N days array of ISO dates
function lastNDates(n){
  const a = [];
  for (let i=n-1;i>=0;i--){
    const d = new Date();
    d.setDate(today.getDate()-i);
    a.push(d.toISOString().slice(0,10));
  }
  return a;
}

// Open file helper (works in DataviewJS / Obsidian)
async function openFileByPath(path){
  try{
    const file = app.vault.getAbstractFileByPath(path);
    if (file) await app.workspace.getLeaf().openFile(file);
  }catch(e){ console.error("openFile fail", e) }
}

// --- 2) Build activity dataset ---
const weekStart = new Date(); weekStart.setDate(today.getDate()-6); const weekISO = weekStart.toISOString().slice(0,10);
const monthStart = new Date(); monthStart.setDate(today.getDate()-29); const monthISO = monthStart.toISOString().slice(0,10);

const activities = pages.map(p=>{
  const raw = rawCache[p.file.path] || '';
  return {
    name: p.name || p.file.name,
    path: p.file.path,
    link: p.file.link,
    category: p.category || 'General',
    totalToday: sumSince(raw, todayISO),
    totalWeek: sumSince(raw, weekISO),
    totalMonth: sumSince(raw, monthISO),
    current_streak: p.current_streak || 0,
    highest_streak: p.highest_streak || 0,
    raw
  };
});

// --- 3) Calendar heatmap (30 days) SVG ---
const days = lastNDates(30);
const heatMap = {}; days.forEach(d=>heatMap[d]=0);
for (const a of activities){
  const lines = (a.raw||'').split('\n');
  for (const l of lines){
    const d = parseDateFromLine(l);
    if (d && heatMap[d] !== undefined) heatMap[d] += 1;
  }
}

// Build SVG calendar (5 rows of 7 cols; we will left-align earliest day)
const cell = 18; const gap = 6; const cols = 7;
const rows = Math.ceil(days.length/cols);
const svgWidth = cols*cell + (cols-1)*gap;
const svgHeight = rows*cell + (rows-1)*gap;
let calSVG = `<svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">`;

// color scale using CSS variables (fallbacks)
function colorForCount(c){
  if (c===0) return getComputedStyle(document.documentElement).getPropertyValue('--va-c0').trim() || 'rgba(255,255,255,0.02)';
  if (c<=1) return getComputedStyle(document.documentElement).getPropertyValue('--va-c1').trim() || '#34d399';
  if (c<=3) return getComputedStyle(document.documentElement).getPropertyValue('--va-c2').trim() || '#fef08a';
  if (c<=6) return getComputedStyle(document.documentElement).getPropertyValue('--va-c3').trim() || '#fb923c';
  return getComputedStyle(document.documentElement).getPropertyValue('--va-c4').trim() || '#ef4444';
}

for (let i=0;i<days.length;i++){
  const r = Math.floor(i/cols), c = i%cols;
  const x = c*(cell+gap), y = r*(cell+gap);
  const d = days[i]; const count = heatMap[d] || 0;
  const fill = colorForCount(count);
  calSVG += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" ry="4" fill="${fill}" stroke="rgba(255,255,255,0.03)" data-day="${d}" data-count="${count}"></rect>`;
}
calSVG += `</svg>`;

// write calendar into placeholder (create container if missing)
let calContainer = document.querySelector('#va-calendar-svg');
if (!calContainer){ calContainer = document.createElement('div'); calContainer.id='va-calendar-svg'; dv.container.appendChild(calContainer); }
calContainer.innerHTML = calSVG;
// Add tooltip + click: clicking a day opens a list of activities for that day
calContainer.querySelectorAll('rect[data-day]').forEach(rect=>{
  rect.addEventListener('click', ()=> {
    const day = rect.getAttribute('data-day');
    // open a simple temporary note listing files for that day OR open first activity that has that date
    const matches = activities.filter(a => (a.raw||'').includes(day));
    if (matches.length>0) openFileByPath(matches[0].path);
    else new Notice(`No entries on ${day}`);
  });
  rect.addEventListener('mouseenter', ()=> rect.style.opacity = 0.85);
  rect.addEventListener('mouseleave', ()=> rect.style.opacity = 1);
});

// --- 4) SVG Sparklines (current & highest) ---
function buildSparklineSVG(values, w=280, h=48, stroke='#34d399'){
  const max = Math.max(...values,1);
  const pad = 6;
  const innerW = w - pad*2;
  const innerH = h - pad*2;
  if (values.length===0) values = [0];
  const step = innerW / (values.length - 1 || 1);
  let path = '';
  for (let i=0;i<values.length;i++){
    const x = pad + i*step;
    const y = pad + (1 - (values[i]/max))*innerH;
    path += (i===0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <path d="${path}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>`;
}

// prepare spark data: use activities current_streak arrays
const currentSeries = activities.map(a=>a.current_streak || 0);
const highestSeries = activities.map(a=>a.highest_streak || 0);

let sparkCurrentContainer = document.querySelector('#va-spark-current-svg');
if (!sparkCurrentContainer){ sparkCurrentContainer = document.createElement('div'); sparkCurrentContainer.id='va-spark-current-svg'; dv.container.appendChild(sparkCurrentContainer); }
sparkCurrentContainer.innerHTML = buildSparklineSVG(currentSeries, 280, 48, getComputedStyle(document.documentElement).getPropertyValue('--va-spark-current').trim() || '#34d399');

let sparkHighestContainer = document.querySelector('#va-spark-highest-svg');
if (!sparkHighestContainer){ sparkHighestContainer = document.createElement('div'); sparkHighestContainer.id='va-spark-highest-svg'; dv.container.appendChild(sparkHighestContainer); }
sparkHighestContainer.innerHTML = buildSparklineSVG(highestSeries, 280, 48, getComputedStyle(document.documentElement).getPropertyValue('--va-spark-highest').trim() || '#7c3aed');

// --- 5) SVG Pie chart with clickable slices (and legend) ---
const byCat = {};
activities.forEach(a => byCat[a.category] = (byCat[a.category] || 0) + (a.totalWeek || 0));
const labels = Object.keys(byCat);
const values = labels.map(l => byCat[l]);
const total = values.reduce((s,v)=>s+v,0) || 1;

// Build pie SVG
const pieSize = 260;
const radius = pieSize/2 - 4;
let pieSVG = `<svg width="${pieSize}" height="${pieSize}" viewBox="0 0 ${pieSize} ${pieSize}" xmlns="http://www.w3.org/2000/svg">`;
let startAngle = -Math.PI/2;
const colours = ['var(--va-p1,#7c3aed)','var(--va-p2,#06b6d4)','var(--va-p3,#34d399)','var(--va-p4,#f97316)','var(--va-p5,#f59e0b)','var(--va-p6,#ef4444)'];
for (let i=0;i<labels.length;i++){
  const v = values[i];
  const angle = (v/total) * Math.PI*2;
  const endAngle = startAngle + angle;
  const x1 = pieSize/2 + radius*Math.cos(startAngle);
  const y1 = pieSize/2 + radius*Math.sin(startAngle);
  const x2 = pieSize/2 + radius*Math.cos(endAngle);
  const y2 = pieSize/2 + radius*Math.sin(endAngle);
  const large = angle > Math.PI ? 1 : 0;
  const path = `M ${pieSize/2} ${pieSize/2} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
  const col = colours[i % colours.length];
  // attach data attrs for interaction: category label
  pieSVG += `<path d="${path}" fill="${col}" stroke="rgba(255,255,255,0.02)" data-cat="${labels[i].replace(/"/g,'')}" data-idx="${i}" style="cursor:pointer"></path>`;
  startAngle = endAngle;
}
pieSVG += `</svg>`;

// Insert into DOM
let pieContainer = document.querySelector('#va-pie-svg');
if (!pieContainer){ pieContainer = document.createElement('div'); pieContainer.id='va-pie-svg'; dv.container.appendChild(pieContainer); }
pieContainer.innerHTML = pieSVG;

// Click handlers: open the first activity in that category
pieContainer.querySelectorAll('path[data-cat]').forEach(p=>{
  p.addEventListener('click', async (e)=>{
    const cat = p.getAttribute('data-cat');
    const matches = activities.filter(a=>a.category === cat);
    if (matches.length>0) await openFileByPath(matches[0].path);
    else new Notice("No activity for " + cat);
  });
  p.addEventListener('mouseenter', ()=> p.style.opacity=0.85);
  p.addEventListener('mouseleave', ()=> p.style.opacity=1);
});

// Build clickable legend
let legendContainer = document.querySelector('#va-pie-legend');
if (!legendContainer){ legendContainer = document.createElement('div'); legendContainer.id='va-pie-legend'; dv.container.appendChild(legendContainer); }
let lgHtml = '';
for (let i=0;i<labels.length;i++){
  const lab = labels[i];
  const val = values[i];
  const col = colours[i % colours.length];
  lgHtml += `<div class="va-legend-row" data-cat="${lab}" style="cursor:pointer;display:flex;align-items:center;gap:8px;padding:6px 0">
    <span class="va-legend-dot" style="width:12px;height:12px;border-radius:6px;background:${getComputedStyle(document.documentElement).getPropertyValue(col.replace('var(','').split(',')[0]) || col};display:inline-block"></span>
    <div style="flex:1">${lab}</div>
    <div style="color:var(--va-legend-val,#94a3b8)">${val} m</div>
  </div>`;
}
legendContainer.innerHTML = lgHtml;
legendContainer.querySelectorAll('.va-legend-row').forEach(el=>{
  el.addEventListener('click', async ()=> {
    const cat = el.getAttribute('data-cat');
    const match = activities.find(a=>a.category === cat);
    if (match) await openFileByPath(match.path);
  });
});

// --- done ---
})();

```




