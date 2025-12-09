<%*
// Start Timer - self contained (no external JS)
const file = app.workspace.getActiveFile();
if (!file) { new Notice("❌ Open an activity file first!"); return; }

const cache = app.metadataCache.getFileCache(file);
const fm = cache?.frontmatter;
if (!fm) { new Notice("❌ No frontmatter found!"); return; }
if (fm.active_timer === true) { new Notice("⚠️ Timer already running!"); return; }

const now = new Date();
const iso = now.toISOString();
const timeStr = now.toLocaleTimeString('en-GB', { hour12:false });

// Minimal safe frontmatter updater (in-template)
async function updateFrontmatterInline(file, updates) {
  const raw = await app.vault.read(file);
  const fmMatch = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) throw new Error("No frontmatter");
  const fmText = fmMatch[1];
  const lines = fmText.split('\n').filter(Boolean);
  const map = {};
  for (const line of lines) {
    const i = line.indexOf(':');
    if (i === -1) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i+1).trim();
    if (v === '""') v = "";
    if (v === 'true') v = true;
    if (v === 'false') v = false;
    if (v !== "" && !isNaN(Number(v))) v = Number(v);
    if (typeof v === 'string' && v.startsWith('"') && v.endsWith('"')) v = v.slice(1,-1);
    map[k] = v;
  }
  for (const k of Object.keys(updates)) map[k] = updates[k];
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

await updateFrontmatterInline(file, { active_timer: true, current_start: iso });

// Insert Started line under Time Entries
let content = await app.vault.read(file);
const lines = content.split('\n');
const idx = lines.findIndex(l => l.includes('## Time Entries'));
if (idx === -1) { new Notice("❌ Can't find Time Entries"); return; }
lines.splice(idx+2, 0, '', `⏱️ **Started:** ${timeStr}`);
await app.vault.modify(file, lines.join('\n'));

new Notice("▶️ Timer started!");
%>
