<%*
// Robust reset: updates total_today = 0 for activity files (safe parser + writer)

const allMd = app.vault.getMarkdownFiles();

function parseFrontmatterFromRaw(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!m || !m[1]) return null;
  const lines = m[1].split('\n');
  const map = {};
  const order = [];
  for (let line of lines) {
    if (!line.trim()) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const k = line.slice(0, idx).trim();
    let v = line.slice(idx+1).trim();
    if (v === '""') v = "";
    else if (v === 'true') v = true;
    else if (v === 'false') v = false;
    else if (v !== "" && !isNaN(Number(v))) v = Number(v);
    else if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1,-1);
    map[k] = v;
    order.push(k);
  }
  return { map, order, rawFm: m[1] };
}

async function writeFrontmatter(file, map, order, raw) {
  const uniqueOrder = Array.from(new Set([...order, ...Object.keys(map)]));
  const fmLines = uniqueOrder.map(k => {
    const v = map[k];
    if (v === undefined) return null;
    if (typeof v === 'string') return `${k}: "${v}"`;
    if (typeof v === 'boolean') return `${k}: ${v}`;
    return `${k}: ${v}`;
  }).filter(Boolean);
  const newRaw = raw.replace(/^---\n([\s\S]*?)\n---/, `---\n${fmLines.join('\n')}\n---`);
  await app.vault.modify(file, newRaw);
}

const candidates = [];

// include Activities/ files
for (const f of allMd) if (f.path.startsWith('Activities/')) candidates.push(f);

// include any file that has 'type' frontmatter (but avoid duplicates)
for (const f of allMd) {
  if (candidates.find(c=>c.path === f.path)) continue;
  try {
    const raw = await app.vault.read(f);
    const parsed = parseFrontmatterFromRaw(raw);
    if (parsed && parsed.map && parsed.map.type !== undefined) candidates.push(f);
  } catch(e) { console.error("read error", f.path, e); }
}

if (candidates.length === 0) {
  new Notice("⚠️ No candidate activity files found.");
  return;
}

let changed = 0;
const failed = [];

for (const f of candidates) {
  try {
    const raw = await app.vault.read(f);
    const parsed = parseFrontmatterFromRaw(raw);
    if (!parsed) {
      // skip files without frontmatter
      continue;
    }
    const { map, order } = parsed;
    // If total_today is already 0 (or "0"), skip
    if (map.total_today === 0 || map.total_today === "0") {
      continue;
    }
    // set or create key
    map.total_today = 0;
    await writeFrontmatter(f, map, order, raw);
    changed++;
  } catch(e) {
    failed.push(f.path);
    console.error("Reset failed for", f.path, e);
  }
}

if (failed.length === 0) {
  new Notice(`✅ Reset total_today to 0 in ${changed} file(s).`);
} else {
  new Notice(`⚠️ Reset done for ${changed} files, failed for ${failed.length}. Check console.`);
  console.log("Reset failed files:", failed);
}
%>
