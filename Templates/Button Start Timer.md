<%*
const file = app.workspace.getActiveFile();
if (!file) {
    new Notice("❌ Open an activity file first!");
    return "error";
}

// Run the start timer template
const startTemplate = app.vault.getAbstractFileByPath("Templates/Start Timer.md");
if (startTemplate) {
    await tp.file.include("[[Start Timer]]");
}
%>