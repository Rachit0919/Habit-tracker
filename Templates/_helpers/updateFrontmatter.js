// updateFrontmatter.js
// Usage: await updateFrontmatter(app, file, { total_today: 30, active_timer: false })
async function updateFrontmatter(app, file, updates) {
  const path = file.path;
  const raw = await app.vault.read(file);
  const fmMatch = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) throw new Error("No frontmatter found");
  const fmText = fmMatch[1];
  // parse to map (simple parser)
  const lines = fmText.split('\n').filter(Boolean);
  const map = {};
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (val === '""') val = "";
    if (val === 'true') val = true;
    if (val === 'false') val = false;
    if (!isNaN(Number(val)) && val !== '') val = Number(val);
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    map[key] = val;
  }
  // apply updates
  for (const k of Object.keys(updates)) map[k] = updates[k];

  // recompose frontmatter (keep existing keys order, then new keys)
  const existingKeys = lines.map(l => l.split(':')[0].trim()).filter(Boolean);
  const ordered = Array.from(new Set([...existingKeys, ...Object.keys(updates)]));

  const newFmLines = ordered.map(k => {
    const v = map[k];
    if (v === undefined) return null;
    if (typeof v === 'string') return `${k}: "${v}"`;
    if (typeof v === 'boolean') return `${k}: ${v}`;
    return `${k}: ${v}`;
  }).filter(Boolean);

  const newRaw = raw.replace(/^---\n([\s\S]*?)\n---/, `---\n${newFmLines.join('\n')}\n---`);
  await app.vault.modify(file, newRaw);
}
if (typeof module !== "undefined") module.exports = { updateFrontmatter };
