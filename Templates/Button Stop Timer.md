<%*
const file = app.workspace.getActiveFile();
if (!file) {
    new Notice("❌ Open an activity file first!");
    return "error";
}

// Run the stop timer template
const stopTemplate = app.vault.getAbstractFileByPath("Templates/Stop Timer.md");
if (stopTemplate) {
    await tp.file.include("[[Stop Timer]]");
}
%>