<%*
// Simple test export
const activities = app.vault.getMarkdownFiles()
    .filter(f => f.path.startsWith('Activities/'));

new Notice(`Found ${activities.length} activity files`);

let totalEntries = 0;

for (const file of activities) {
    const content = await app.vault.read(file);
    const lines = content.split('\n');
    
    for (let line of lines) {
        // Match any line that starts with ✅ and contains time data
        if (line.includes('✅') && line.includes('Duration:') && line.includes('Date:')) {
            totalEntries++;
            new Notice(`Found entry: ${line.substring(0, 50)}...`);
        }
    }
}

new Notice(`Total entries found: ${totalEntries}`);
%>