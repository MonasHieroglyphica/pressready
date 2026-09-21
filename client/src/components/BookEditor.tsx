import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { extensions } from '../editor/extensions';
import { Bold, Italic, List, ListOrdered, Link, ImagePlus, Undo2, Redo2, Eye, Pencil, Table2 } from 'lucide-react';
import { IconButton } from './Primitives';

type BookEditorProps = {
  sectionId: string; title: string; html: string; chapterLabel: string;
  onChange: (html: string) => void; onTitle: (title: string) => void; onAddImage: () => void;
};

export function BookEditor(props: BookEditorProps) {
  return <SectionBookEditor key={props.sectionId} {...props}/>;
}

function SectionBookEditor({ sectionId, title, html, chapterLabel, onChange, onTitle, onAddImage }: BookEditorProps) {
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const titleChangeRef = useRef(onTitle);
  titleChangeRef.current = onTitle;
  const lastTitle = useRef(title);
  const [headingIsTitle, setHeadingIsTitle] = useState(() => {
    const first = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild;
    return first?.tagName === 'H1' && first.textContent.trim() === title.trim();
  });
  const headingIsTitleRef = useRef(headingIsTitle);
  const lastSection = useRef(sectionId);
  const lastEmitted = useRef(html);
  const [reading, setReading] = useState(false);
  const [zoom, setZoom] = useState('100');
  const [linkInput, setLinkInput] = useState<string | null>(null);
  const [, updateToolbar] = useState(0);
  const editor = useEditor({ extensions, content: html, editorProps: { attributes: { class: 'manuscript-body', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Chapter text', spellcheck: 'true' } },
    onUpdate: ({ editor }) => {
      lastEmitted.current = editor.getHTML();
      changeRef.current(lastEmitted.current);
      const first = editor.state.doc.firstChild;
      if (headingIsTitleRef.current) {
        if (first?.type.name === 'heading' && first.attrs.level === 1) {
          // Synchronise text only; the imported heading and its anchors stay in the document.
          if (first.textContent !== lastTitle.current) {
            lastTitle.current = first.textContent;
            titleChangeRef.current(first.textContent);
          }
        } else {
          headingIsTitleRef.current = false;
          setHeadingIsTitle(false);
        }
      } else if (first?.type.name === 'heading' && first.attrs.level === 1 && first.textContent.trim() === lastTitle.current.trim()) {
        headingIsTitleRef.current = true;
        setHeadingIsTitle(true);
      }
    },
    onSelectionUpdate: () => updateToolbar(x => x + 1),
  });
  useEffect(() => {
    let replaced = false;
    if (editor && (lastSection.current !== sectionId || lastEmitted.current !== html)) {
      editor.commands.setContent(html, { emitUpdate: false });
      lastEmitted.current = html;
      lastSection.current = sectionId;
      replaced = true;
    }
    if (editor && (replaced || title !== lastTitle.current)) {
      const first = editor.state.doc.firstChild;
      const matches = first?.type.name === 'heading' && first.attrs.level === 1 && first.textContent.trim() === title.trim();
      headingIsTitleRef.current = matches;
      setHeadingIsTitle(matches);
      lastTitle.current = title;
    }
  }, [editor, html, sectionId, title]);
  useEffect(() => { editor?.setEditable(!reading); }, [editor, reading]);
  return <section className="editor-workspace">
    <div className="editor-toolbar">
      <span className="draft-label">Working draft</span><span className="toolbar-divider"/><span className="chapter-context">{chapterLabel}</span>
      <div className="editing-actions">
        <IconButton label="Bold" active={editor?.isActive('bold')} disabled={reading} onClick={() => editor?.chain().focus().toggleBold().run()}><Bold size={18}/></IconButton>
        <IconButton label="Italic" active={editor?.isActive('italic')} disabled={reading} onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic size={18}/></IconButton>
        <IconButton label="Bulleted list" disabled={reading} onClick={() => editor?.chain().focus().toggleBulletList().run()}><List size={18}/></IconButton>
        <IconButton label="Numbered list" disabled={reading} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered size={18}/></IconButton>
        <IconButton label="Add link" disabled={reading} onClick={() => setLinkInput(editor?.getAttributes('link').href || '')}><Link size={17}/></IconButton>
        <IconButton label="Add table" disabled={reading} onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}><Table2 size={17}/></IconButton>
        <IconButton label="Add image" disabled={reading} onClick={onAddImage}><ImagePlus size={18}/></IconButton>
        <span className="toolbar-divider"/>
        <IconButton label="Undo typing" disabled={!editor?.can().undo() || reading} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={17}/></IconButton>
        <IconButton label="Redo typing" disabled={!editor?.can().redo() || reading} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={17}/></IconButton>
        <IconButton label={reading ? 'Edit draft' : 'Read draft'} onClick={() => setReading(!reading)}>{reading ? <Pencil size={18}/> : <Eye size={18}/>}</IconButton>
      </div>
      <select className="zoom-select" aria-label="Draft zoom" value={zoom} onChange={event => setZoom(event.target.value)}><option>85</option><option value="100">100%</option><option value="115">115%</option></select>
    </div>
    {linkInput !== null && <form className="link-entry" onSubmit={event => { event.preventDefault(); if (/^(https?:\/\/|mailto:|#)/i.test(linkInput)) editor?.chain().focus().setLink({ href: linkInput }).run(); setLinkInput(null); }}><input aria-label="Link address" value={linkInput} onChange={e => setLinkInput(e.target.value)} placeholder="https://"/><button>Add link</button><button type="button" onClick={() => setLinkInput(null)}>Cancel</button></form>}
    <div className="draft-scroll" key={sectionId}>
      <article className={`manuscript ${reading ? 'reading' : ''}`} style={{ '--draft-scale': Number(zoom) / 100 } as React.CSSProperties}>
        <p className="chapter-label">{chapterLabel}</p>
        {!headingIsTitle && <input className="chapter-title" aria-label="Section title" value={title} onChange={event => onTitle(event.target.value)} readOnly={reading}/>}
        <EditorContent editor={editor}/>
      </article>
    </div>
  </section>;
}
