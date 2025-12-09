<%*
// Stop Timer - self contained (no external JS)
const file = app.workspace.getActiveFile();
if (!file) { new Notice("❌ Open an activity file first!"); return; }

const cache = app.metadataCache.getFileCache(file);
const fm = cache?.frontmatter;
if (!fm) { new Notice("❌ No frontmatter found!"); return; }
if (!fm.active_timer || !fm.current_start) { new Notice("⚠️ No timer running!"); return; }

const start = new Date(fm.current_start);
const end = new Date();
const durationMs = end - start;
const durationMin = Math.max(0, Math.round(durationMs / 60000));
const startStr = start.toLocaleTimeString('en-GB', { hour12:false });
const endStr = end.toLocaleTimeString('en-GB', { hour12:false });
const today = new Date().toISOString().split('T')[0];

// optional note
const note = await tp.system.prompt("Add note (optional):", "", false);
const noteText = note ? ` | Note: ${note}` : "";

// Inline frontmatter updater (same helper as start)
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

// compute streaks
let currentStreak = fm.current_streak || 0;
let highest = fm.highest_streak || 0;
const lastTracked = fm.last_tracked_date || "";

if (!lastTracked) currentStreak = 1;
else {
  const diffDays = Math.floor((new Date(today) - new Date(lastTracked)) / (1000*60*60*24));
  if (diffDays === 0) { /* same day */ }
  else if (diffDays === 1) currentStreak++;
  else currentStreak = 1;
}
if (currentStreak > highest) highest = currentStreak;

// update frontmatter
await updateFrontmatterInline(file, {
  active_timer: false,
  current_start: "",
  total_today: (fm.total_today || 0) + durationMin,
  last_tracked_date: today,
  current_streak: currentStreak,
  highest_streak: highest
});

// Insert completed entry
let content = await app.vault.read(file);
const lines = content.split('\n');
const idx = lines.findIndex(l => l.includes('## Time Entries'));
if (idx === -1) { new Notice("❌ Can't find Time Entries"); return; }
const entry = `✅ **${startStr} → ${endStr}** | Duration: **${durationMin} min** | Date: ${today}${noteText}`;
lines.splice(idx+2, 0, '', entry);
await app.vault.modify(file, lines.join('\n'));

new Notice(`⏹️ Timer stopped — ${durationMin} min. Streak: ${currentStreak} 🔥`);
%>
