import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";
import "../../styles/rich-text.css";

export default function RichTextEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } })],
    content: value || "",
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  // Load a different value into the editor when the form opens for another item
  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if ((value || "") !== current) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  if (!editor) return null;

  const button = (label, action, active = false) => (
    <button
      type="button"
      className={`btn btn-sm ${active ? "btn-dark" : "btn-outline-dark"}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={action}
    >
      {label}
    </button>
  );

  return (
    <div className="border rounded bg-white">
      <div className="d-flex flex-wrap gap-1 p-2 border-bottom bg-light">
        {button("Bold", () => editor.chain().focus().toggleBold().run(), editor.isActive("bold"))}
        {button("Italic", () => editor.chain().focus().toggleItalic().run(), editor.isActive("italic"))}
        {button("Heading", () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }))}
        {button("Small heading", () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive("heading", { level: 3 }))}
        {button("Bullet list", () => editor.chain().focus().toggleBulletList().run(), editor.isActive("bulletList"))}
        {button("Numbered list", () => editor.chain().focus().toggleOrderedList().run(), editor.isActive("orderedList"))}
        {button("Quote", () => editor.chain().focus().toggleBlockquote().run(), editor.isActive("blockquote"))}
        {button("Clear format", () => editor.chain().focus().clearNodes().unsetAllMarks().run())}
        {button("Undo", () => editor.chain().focus().undo().run())}
        {button("Redo", () => editor.chain().focus().redo().run())}
      </div>
      <EditorContent editor={editor} className="rich-editor p-3" />
    </div>
  );
}