import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { useEffect } from "react";
import "../../styles/rich-text.css";

const COLORS = [
  { label: "Dark brown", value: "#2a2100" },
  { label: "Gold", value: "#b38600" },
  { label: "Black", value: "#000000" },
  { label: "Red", value: "#c0392b" },
  { label: "Green", value: "#1e7e34" },
  { label: "Blue", value: "#1565c0" },
];

// One-line formatted heading: size, bold, italic, colour and alignment
export default function RichHeadingEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "",
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      // A heading is one line, so Enter does nothing
      handleKeyDown: (_view, event) => event.key === "Enter",
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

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
      <div className="d-flex flex-wrap align-items-center gap-1 p-2 border-bottom bg-light">
        {button("Large", () => editor.chain().focus().toggleHeading({ level: 1 }).run(), editor.isActive("heading", { level: 1 }))}
        {button("Medium", () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }))}
        {button("Small", () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive("heading", { level: 3 }))}
        {button("Normal", () => editor.chain().focus().setParagraph().run(), editor.isActive("paragraph"))}

        <span className="mx-1 text-muted">|</span>

        {button("Bold", () => editor.chain().focus().toggleBold().run(), editor.isActive("bold"))}
        {button("Italic", () => editor.chain().focus().toggleItalic().run(), editor.isActive("italic"))}

        <span className="mx-1 text-muted">|</span>

        {button("Left", () => editor.chain().focus().setTextAlign("left").run(), editor.isActive({ textAlign: "left" }))}
        {button("Centre", () => editor.chain().focus().setTextAlign("center").run(), editor.isActive({ textAlign: "center" }))}
        {button("Right", () => editor.chain().focus().setTextAlign("right").run(), editor.isActive({ textAlign: "right" }))}

        <span className="mx-1 text-muted">|</span>

        <select
          className="form-select form-select-sm"
          style={{ width: 150 }}
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) editor.chain().focus().setColor(e.target.value).run();
            else editor.chain().focus().unsetColor().run();
          }}
        >
          <option value="">Colour: default</option>
          {COLORS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
        >
          Clear format
        </button>
      </div>
      <EditorContent editor={editor} className="rich-editor p-3" />
    </div>
  );
}