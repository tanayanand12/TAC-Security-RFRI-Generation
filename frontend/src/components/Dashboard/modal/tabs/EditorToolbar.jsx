import { Heading1, Heading2, Bold as BoldIcon, Italic as ItalicIcon, List as ListIcon, ListOrdered as ListOrderedIcon } from "lucide-react";

export default function EditorToolbar({ editor, hasEdits }) {
  return (
    <div className="border-b border-gray-300 bg-gray-50 p-2 flex items-center gap-2 flex-wrap">
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.can().chain().focus().toggleBold().run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("bold") ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Bold"
      >
        <BoldIcon className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.can().chain().focus().toggleItalic().run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("italic") ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Italic"
      >
        <ItalicIcon className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("heading", { level: 1 }) ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Heading 1"
      >
        <Heading1 className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("heading", { level: 2 }) ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Heading 2"
      >
        <Heading2 className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("bulletList") ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Bullet List"
      >
        <ListIcon className="w-4 h-4" />
      </button>
      <button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`p-2 rounded text-sm font-medium shadow transition-colors ${
          editor.isActive("orderedList") ? "bg-blue-500 text-white" : "bg-white text-gray-700 hover:bg-gray-100"
        }`}
        aria-label="Ordered List"
      >
        <ListOrderedIcon className="w-4 h-4" />
      </button>
      {hasEdits && (
        <div className="ml-auto px-3 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">
          Unsaved changes
        </div>
      )}
    </div>
  );
}
