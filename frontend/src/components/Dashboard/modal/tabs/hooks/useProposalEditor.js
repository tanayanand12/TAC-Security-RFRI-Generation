import { useRef, useState, useEffect } from "react";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Heading from "@tiptap/extension-heading";
import { Node } from "@tiptap/core";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";

const ProposalCover = Node.create({
  name: "proposalCover",
  group: "block",
  content: "block*",
  parseHTML() {
    return [
      { tag: "proposal-cover" },
      {
        tag: "div",
        getAttrs: element => {
          const cls = (element.getAttribute?.("class") || "").toLowerCase();
          if (cls.includes("cover-page") || cls.includes("proposal-cover")) return {};
          return false;
        }
      }
    ];
  },
  renderHTML() { return ["proposal-cover", 0]; },
});

const CustomHeading = Heading.extend({
  addAttributes() {
    return {
      level: { default: 1 },
      class: {
        default: null,
        parseHTML: element => element.getAttribute("class"),
        renderHTML: attributes => attributes.class ? { class: attributes.class } : {},
      },
      id: {
        default: null,
        parseHTML: element => element.getAttribute("id"),
        renderHTML: attributes => attributes.id ? { id: attributes.id } : {},
      },
    };
  },
}).configure({ levels: [1, 2, 3, 4] });

export default function useProposalEditor({ content }) {
  const [hasEdits, setHasEdits] = useState(false);
  const isSettingContent = useRef(false);
  const savedContentRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: false }),
      CustomHeading,
      ProposalCover,
      Table.configure({
        resizable: true,
        HTMLAttributes: { class: "criteria-table" }
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: "",
    editorProps: {
      attributes: {
        class: "proposal-style focus:outline-none min-h-[600px] p-8 max-w-none",
      },
    },
    onCreate: ({ editor }) => {
      if (content) {
        isSettingContent.current = true;
        editor.commands.setContent(content);
        setTimeout(() => {
          isSettingContent.current = false;
        }, 200);
      }
    },
    onUpdate: () => {
      if (!isSettingContent.current && editor) {
        const currentContent = editor.getHTML();
        const hasChanges = currentContent !== savedContentRef.current;
        setHasEdits(hasChanges);
      }
    },
  });

  useEffect(() => {
    if (editor && content && !isSettingContent.current) {
      isSettingContent.current = true;
      editor.commands.setContent(content);
      setTimeout(() => {
        isSettingContent.current = false;
        savedContentRef.current = content;
        setHasEdits(false);
      }, 200);
    }
  }, [editor, content]);

  return { editor, hasEdits, setHasEdits, isSettingContent };
}
