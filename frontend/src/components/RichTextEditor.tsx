import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import FontFamily from "@tiptap/extension-font-family";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";

type Props = { value: string; onChange: (html: string) => void; minHeight?: number };
type IconName = "bold" | "italic" | "underline" | "strike" | "link" | "bullet" | "ordered" | "left" | "center" | "right" | "justify" | "table" | "rowAdd" | "colAdd" | "rowDel" | "colDel" | "merge" | "split" | "header" | "undo" | "redo" | "clear";

const paths: Record<IconName, string> = {
  bold: "M7 5h6a4 4 0 0 1 0 8H7z M7 13h7a4 4 0 0 1 0 8H7z",
  italic: "M14 4 8 20 M7 4h10 M7 20h10",
  underline: "M6 4v7a6 6 0 0 0 12 0V4 M4 21h16",
  strike: "M4 12h16 M8 5a5 5 0 0 1 8 2 M16 19a5 5 0 0 1-8-2",
  link: "M10 13a5 5 0 0 0 7.07 0l3-3A5 5 0 0 0 13 2.93l-1.72 1.72 M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.72-1.72",
  bullet: "M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01",
  ordered: "M10 6h10 M10 12h10 M10 18h10 M4 5h1v4 M3 9h3 M3 14a2 2 0 1 1 4 0c0 1-4 3-4 3h4 M4 19h3",
  left: "M4 6h16 M4 10h10 M4 14h16 M4 18h10",
  center: "M4 6h16 M7 10h10 M4 14h16 M7 18h10",
  right: "M4 6h16 M10 10h10 M4 14h16 M10 18h10",
  justify: "M4 6h16 M4 10h16 M4 14h16 M4 18h16",
  table: "M3 4h18v16H3z M3 10h18 M9 4v16 M15 4v16",
  rowAdd: "M4 4h16v5H4z M4 14h16 M12 11v7 M9 14h6",
  colAdd: "M4 4h5v16H4z M14 4v16 M11 12h7 M14.5 9v6",
  rowDel: "M4 4h16v5H4z M4 14h16 M9 14h6",
  colDel: "M4 4h5v16H4z M14 4v16 M12 9h5",
  merge: "M4 4h16v16H4z M4 10h16 M10 4v16 M12 16h5",
  split: "M4 4h16v16H4z M4 10h16 M10 4v16 M12 16h5 M15 13l2 3-2 3",
  header: "M4 5h16v5H4z M4 13h16v6H4z M8 13v6 M16 13v6",
  undo: "M9 14 4 9l5-5 M4 9h9a7 7 0 0 1 0 14h-2",
  redo: "m15 14 5-5-5-5 M20 9h-9a7 7 0 0 0 0 14h2",
  clear: "M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3",
};

function Glyph({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

const FontSize = Extension.create({
  name: "fontSize",
  addGlobalAttributes() {
    return [{ types: ["textStyle"], attributes: {
      fontSize: {
        default: null,
        parseHTML: (element) => (element as HTMLElement).style.fontSize || null,
        renderHTML: (attributes) => attributes.fontSize ? { style: `font-size:${attributes.fontSize}` } : {},
      },
    }}];
  },
});

const extensions = [
  FontSize,
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, link: false }),
  Underline,
  Link.configure({ openOnClick: false, autolink: true, protocols: ["http", "https", "mailto", "tel"], HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  FontFamily,
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  Table.configure({ resizable: true, HTMLAttributes: { class: "rbd-editor-table" } }),
  TableRow,
  TableHeader,
  TableCell,
];

const safeUrl = (value: string) => {
  const url = value.trim();
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(url) ? url : "";
};

export function RichTextEditor({ value, onChange, minHeight = 150 }: Props) {
  const [, refreshSelection] = useState(0);
  const editor = useEditor({
    extensions,
    content: value || "<p></p>",
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
    onSelectionUpdate: () => refreshSelection((v) => v + 1),
    editorProps: { attributes: { class: "rbd-richtext focus:outline-none", style: `min-height:${minHeight}px`, "aria-label": "Area penulisan konten" } },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) editor.commands.setContent(value || "<p></p>", { emitUpdate: false });
  }, [editor, value]);

  if (!editor) return <div className="rounded-2xl border border-[#e9e1d9] bg-white p-4" role="status" aria-label="Memuat editor teks"><div className="mb-3 flex gap-2"><span className="h-8 w-20 animate-pulse rounded-lg bg-[#f2eee9]" /><span className="h-8 w-16 animate-pulse rounded-lg bg-[#f2eee9]" /><span className="h-8 w-24 animate-pulse rounded-lg bg-[#f2eee9]" /></div><div className="h-36 animate-pulse rounded-xl bg-[#faf8f5]" /></div>;

  const tool = (name: IconName, label: string, action: () => void, active = false, disabled = false) => (
    <button key={name} type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={action}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b47a5d]/40 disabled:pointer-events-none disabled:opacity-30 ${active ? "border-[#b47a5d] bg-[#f4e8df] text-[#824a35] shadow-inner" : "border-transparent bg-white text-[#62564f] hover:border-[#e7d8cc] hover:bg-[#faf6f2] hover:text-[#824a35]"}`}>
      <Glyph name={name} />
    </button>
  );

  const group = "flex shrink-0 items-center gap-0.5 border-r border-[#e9e1d9] pr-2 last:border-r-0 last:pr-0";
  const selectClass = "h-9 rounded-xl border border-[#e9e1d9] bg-white px-2.5 text-xs font-medium text-[#51443d] outline-none transition focus:border-[#b47a5d] focus:ring-2 focus:ring-[#b47a5d]/15 hover:border-[#cdb9aa]";
  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const entered = window.prompt("Masukkan URL tautan. Kosongkan untuk menghapus tautan.", previous || "https://");
    if (entered === null) return;
    if (!entered.trim()) { editor.chain().focus().extendMarkRange("link").unsetLink().run(); return; }
    const href = safeUrl(entered);
    if (!href) { window.alert("URL tidak valid. Gunakan http://, https://, mailto:, tel:, / atau #."); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };

  return (
    <section className="rbd-editor-shell overflow-hidden rounded-2xl border border-[#e8ded5] bg-white shadow-[0_5px_22px_rgba(73,54,46,0.055)]" aria-label="Editor teks halaman">
      <div className="border-b border-[#eee7e0] bg-gradient-to-r from-[#fcfaf7] to-[#f8f4ef] px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Jenis font" title="Jenis font" className={`${selectClass} max-w-[138px]`} defaultValue="" onChange={(e) => { if (e.target.value) editor.chain().focus().setFontFamily(e.target.value).run(); e.target.value = ""; }}>
            <option value="">Jenis font</option><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Tahoma">Tahoma</option><option value="Verdana">Verdana</option><option value="'Times New Roman'">Times New Roman</option>
          </select>
          <select aria-label="Ukuran font" title="Ukuran font" className={`${selectClass} w-[94px]`} defaultValue="" onChange={(e) => { if (e.target.value) editor.chain().focus().setMark("textStyle", { fontSize: e.target.value }).run(); e.target.value = ""; }}>
            <option value="">Ukuran</option>{["10px","11px","12px","14px","16px","18px","20px","24px","28px","32px","36px"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Gaya paragraf" title="Gaya paragraf" className={`${selectClass} max-w-[142px]`} defaultValue="paragraph" onChange={(e) => { const v = e.target.value; if (v === "paragraph") editor.chain().focus().setParagraph().run(); else editor.chain().focus().toggleHeading({ level: Number(v) as 1|2|3|4 }).run(); }}>
            <option value="paragraph">Paragraf</option><option value="1">Heading 1</option><option value="2">Heading 2</option><option value="3">Heading 3</option><option value="4">Heading 4</option>
          </select>
          <span className="ml-auto hidden text-[10px] font-semibold uppercase tracking-[.16em] text-[#a28e80] xl:inline">Rich text editor</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#eee7e0] bg-white px-3 py-2">
        <div className={group}>
          {tool("bold","Tebal (Ctrl+B)",()=>editor.chain().focus().toggleBold().run(),editor.isActive("bold"))}
          {tool("italic","Miring (Ctrl+I)",()=>editor.chain().focus().toggleItalic().run(),editor.isActive("italic"))}
          {tool("underline","Garis bawah",()=>editor.chain().focus().toggleUnderline().run(),editor.isActive("underline"))}
          {tool("strike","Coret",()=>editor.chain().focus().toggleStrike().run(),editor.isActive("strike"))}
        </div>
        <div className={`${group} pl-1.5`}>
          <label className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl font-bold text-[#62564f] hover:bg-[#faf6f2]" title="Warna teks">A<span className="absolute bottom-1.5 h-[3px] w-4 rounded-full bg-[#96513b]" /><input aria-label="Warna teks" type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={(e)=>editor.chain().focus().setColor(e.target.value).run()} /></label>
          <label className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl hover:bg-[#faf6f2]" title="Warna sorot"><span className="rounded px-1.5 py-0.5 text-sm font-bold" style={{background:"#fff176"}}>A</span><input aria-label="Warna sorot" type="color" defaultValue="#fff176" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={(e)=>editor.chain().focus().setHighlight({color:e.target.value}).run()} /></label>
          {tool("link","Sisipkan atau ubah tautan",setLink,editor.isActive("link"))}
        </div>
        <div className={`${group} pl-1.5`}>
          {tool("bullet","Daftar berpoin",()=>editor.chain().focus().toggleBulletList().run(),editor.isActive("bulletList"))}
          {tool("ordered","Daftar bernomor",()=>editor.chain().focus().toggleOrderedList().run(),editor.isActive("orderedList"))}
        </div>
        <div className={`${group} pl-1.5`}>
          {tool("left","Rata kiri",()=>editor.chain().focus().setTextAlign("left").run(),editor.isActive({textAlign:"left"}))}
          {tool("center","Rata tengah",()=>editor.chain().focus().setTextAlign("center").run(),editor.isActive({textAlign:"center"}))}
          {tool("right","Rata kanan",()=>editor.chain().focus().setTextAlign("right").run(),editor.isActive({textAlign:"right"}))}
          {tool("justify","Rata kiri-kanan",()=>editor.chain().focus().setTextAlign("justify").run(),editor.isActive({textAlign:"justify"}))}
        </div>
        <div className={`${group} pl-1.5`}>
          {tool("table","Sisipkan tabel 3 × 3",()=>editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run())}
          {tool("rowAdd","Tambah baris",()=>editor.chain().focus().addRowAfter().run(),false,!editor.can().addRowAfter())}
          {tool("colAdd","Tambah kolom",()=>editor.chain().focus().addColumnAfter().run(),false,!editor.can().addColumnAfter())}
          {tool("rowDel","Hapus baris",()=>editor.chain().focus().deleteRow().run(),false,!editor.can().deleteRow())}
          {tool("colDel","Hapus kolom",()=>editor.chain().focus().deleteColumn().run(),false,!editor.can().deleteColumn())}
          {tool("merge","Gabungkan sel",()=>editor.chain().focus().mergeCells().run(),false,!editor.can().mergeCells())}
          {tool("split","Pisahkan sel",()=>editor.chain().focus().splitCell().run(),false,!editor.can().splitCell())}
          {tool("header","Ubah baris menjadi header",()=>editor.chain().focus().toggleHeaderRow().run(),false,!editor.can().toggleHeaderRow())}
        </div>
        <div className="flex shrink-0 items-center gap-0.5 pl-1.5">
          {tool("undo","Urungkan",()=>editor.chain().focus().undo().run(),false,!editor.can().undo())}
          {tool("redo","Ulangi",()=>editor.chain().focus().redo().run(),false,!editor.can().redo())}
          {tool("clear","Hapus format",()=>editor.chain().focus().clearNodes().unsetAllMarks().run())}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-[#f0eae4] bg-[#fffdfa] px-4 py-2">
        <p className="text-[11px] leading-relaxed text-[#8b7b70]">Pilih teks untuk memformat. Untuk mengubah lebar kolom tabel, seret batas antarkolom.</p>
        <span className="hidden shrink-0 rounded-full bg-[#f4eee8] px-2.5 py-1 text-[10px] font-semibold text-[#947663] sm:inline">Tiptap</span>
      </div>
      <div className="rbd-editor-canvas bg-white p-3 sm:p-4"><EditorContent editor={editor} /></div>

      <style>{`
        .rbd-editor-shell .rbd-richtext{min-height:${minHeight}px;padding:14px 16px;color:#403a36;font-size:14px;line-height:1.8;overflow-wrap:anywhere;outline:none}
        .rbd-editor-shell .rbd-richtext>*+*{margin-top:.75em}
        .rbd-editor-shell .rbd-richtext p{margin:.55rem 0}
        .rbd-editor-shell .rbd-richtext h1{margin:1.1em 0 .45em;color:#49362e;font-size:2rem;line-height:1.2;font-weight:750}
        .rbd-editor-shell .rbd-richtext h2{margin:1em 0 .4em;color:#49362e;font-size:1.6rem;line-height:1.3;font-weight:700}
        .rbd-editor-shell .rbd-richtext h3{margin:.9em 0 .35em;color:#594237;font-size:1.3rem;line-height:1.35;font-weight:700}
        .rbd-editor-shell .rbd-richtext h4{margin:.8em 0 .3em;color:#594237;font-size:1.1rem;font-weight:700}
        .rbd-editor-shell .rbd-richtext ul{list-style:disc;padding-left:1.6rem}
        .rbd-editor-shell .rbd-richtext ol{list-style:decimal;padding-left:1.6rem}
        .rbd-editor-shell .rbd-richtext li{padding-left:.2rem}
        .rbd-editor-shell .rbd-richtext blockquote{margin:1rem 0;border-left:3px solid #b47a5d;padding:.35rem 1rem;color:#70584b;background:#faf7f2}
        .rbd-editor-shell .rbd-richtext a{color:#96513b;text-decoration:underline;text-underline-offset:3px}
        .rbd-editor-shell .rbd-richtext mark{border-radius:3px;padding:0 .12em}
        .rbd-editor-shell .rbd-richtext table{width:100%;border-collapse:collapse;table-layout:fixed;overflow:hidden}
        .rbd-editor-shell .rbd-richtext th,.rbd-editor-shell .rbd-richtext td{position:relative;min-width:72px;border:1px solid #ded3c9;padding:9px 10px;vertical-align:top}
        .rbd-editor-shell .rbd-richtext th{background:#f8f1ea;color:#594237;font-weight:700}
        .rbd-editor-shell .rbd-richtext .column-resize-handle{position:absolute;top:0;right:-2px;bottom:-1px;z-index:20;width:4px;background:#b47a5d;pointer-events:none}
        .rbd-editor-shell .rbd-richtext.resize-cursor{cursor:col-resize}
        .rbd-editor-shell .rbd-richtext .selectedCell:after{position:absolute;inset:0;z-index:2;background:#e8c8b8;opacity:.38;content:"";pointer-events:none}
        .rbd-editor-shell .ProseMirror-focused{outline:none}
        .rbd-editor-shell .rbd-editor-canvas:focus-within{box-shadow:inset 0 0 0 1px rgba(180,122,93,.18)}
        @media(max-width:640px){.rbd-editor-shell .rbd-richtext{padding:11px 9px;font-size:13px}.rbd-editor-shell .rbd-richtext table{min-width:460px}.rbd-editor-shell .rbd-editor-canvas{overflow-x:auto}}
      `}</style>
    </section>
  );
}
