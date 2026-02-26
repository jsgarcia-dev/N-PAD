import { Extension } from "@tiptap/core";

export const IndentExtension = Extension.create({
  name: "indent",
  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (
          this.editor.isActive("listItem") ||
          this.editor.isActive("taskItem")
        ) {
          return (
            this.editor.commands.sinkListItem("listItem") ||
            this.editor.commands.sinkListItem("taskItem")
          );
        }
        return this.editor.commands.insertContent("    ");
      },
      "Shift-Tab": () => {
        if (
          this.editor.isActive("listItem") ||
          this.editor.isActive("taskItem")
        ) {
          return (
            this.editor.commands.liftListItem("listItem") ||
            this.editor.commands.liftListItem("taskItem")
          );
        }
        return false;
      },
    };
  },
});
