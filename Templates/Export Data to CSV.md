<%*
const activities = app.vault.getMarkdownFiles()
    .filter(f => f.path.startsWith('Activities/'));

if (activities.length === 0) {
    new Notice("❌ No activities found!");
    return;
}

// CSV Header
let csv = "Activity,Category,Date,Start Time,End Time,Duration (min),Notes\n";
let totalEntries = 0;

// Process each activity
for (const file of activities) {
    const content = await app.vault.read(file);
    const cache = app.metadataCache.getFileCache(file);
    const fm = cache?.frontmatter;
    
    // Skip files without proper frontmatter
    if (!fm || !fm.name) continue;
    
    const activityName = fm.name || file.basename;
    const category = fm.category || "general";
    
    // Parse time entries from content
    const lines = content.split('\n');
    
    for (let line of lines) {
        // More flexible matching - works with or without ** markers
        // Pattern: ✅ (optional **)HH:MM:SS → HH:MM:SS(optional **) | Duration: (optional **)X min(optional **) | Date: YYYY-MM-DD
        
        // Try to extract the components manually
        if (line.includes('✅') && line.includes('Duration:') && line.includes('Date:')) {
            // Extract start time
            const startMatch = line.match(/(\d{2}:\d{2}:\d{2})\s*→/);
            // Extract end time
            const endMatch = line.match(/→\s*\*{0,2}(\d{2}:\d{2}:\d{2})/);
            // Extract duration
            const durationMatch = line.match(/Duration:\s*\*{0,2}(\d+)\s*min/);
            // Extract date
            const dateMatch = line.match(/Date:\s*(\d{4}-\d{2}-\d{2})/);
            // Extract optional note
            const noteMatch = line.match(/Note:\s*(.+?)$/);
            
            if (startMatch && endMatch && durationMatch && dateMatch) {
                const startTime = startMatch[1];
                const endTime = endMatch[1];
                const duration = durationMatch[1];
                const date = dateMatch[1];
                const note = noteMatch ? noteMatch[1].trim() : "";
                
                // Escape commas and quotes in fields
                const escapedActivity = `"${activityName.replace(/"/g, '""')}"`;
                const escapedCategory = `"${category.replace(/"/g, '""')}"`;
                const escapedNote = note ? `"${note.replace(/"/g, '""')}"` : "";
                
                csv += `${escapedActivity},${escapedCategory},${date},${startTime},${endTime},${duration},${escapedNote}\n`;
                totalEntries++;
            }
        }
    }
}

if (totalEntries === 0) {
    new Notice("⚠️ No time entries found to export!");
    return;
}

// Generate filename with timestamp
const now = new Date();
const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
const filename = `Habit-Tracker-Export-${timestamp}.csv`;

// Create the CSV file in the vault root
try {
    await app.vault.create(filename, csv);
    new Notice(`✅ Exported ${totalEntries} entries to ${filename}`);
} catch (error) {
    new Notice(`❌ Export failed: ${error.message}`);
}
%>