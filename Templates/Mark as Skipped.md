<%*
const file = app.workspace.getActiveFile();
if (!file) {
    new Notice("❌ No active file!");
    return;
}

let content = await app.vault.read(file);
const cache = app.metadataCache.getFileCache(file);
const fm = cache?.frontmatter;

if (!fm) {
    new Notice("❌ No frontmatter found!");
    return;
}

if (fm.type !== "checkbox") {
    new Notice("⚠️ This is not a checkbox activity!");
    return;
}

const today = new Date().toISOString().split('T')[0];
const lastTracked = fm.last_tracked_date || "";

// Check if already tracked today
if (lastTracked === today) {
    new Notice("⚠️ Already tracked today!");
    return;
}

// Keep streak (skipped doesn't break streak)
const currentStreak = fm.current_streak || 0;

// Update last tracked date
content = content.replace(
    `last_tracked_date: "${lastTracked}"`,
    `last_tracked_date: "${today}"`
);

// Add entry
const entryText = `⏭️ **Skipped** | Date: ${today}`;
const lines = content.split('\n');
const historyIdx = lines.findIndex(l => l.includes('## 📅 Tracking History'));

if (historyIdx !== -1) {
    lines.splice(historyIdx + 2, 0, '', entryText);
    content = lines.join('\n');
}

await app.vault.modify(file, content);
new Notice(`⏭️ Marked as skipped. Streak maintained: ${currentStreak} 🔥`);
%>