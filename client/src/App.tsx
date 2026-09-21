import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowDown, ArrowUp, BookOpen, CheckCircle2, ChevronRight, Clock3, FileText, LoaderCircle, MoreVertical, Paperclip, Plus, Search, Undo2, Download, X } from 'lucide-react';
import type { Project, Section } from './domain/types';
import { api, send } from './api';
import { useBook } from './useBook';
import { Guide } from './components/Guide';
import { BookEditor } from './components/BookEditor';
import { Editions } from './components/Editions';
import { IconButton, Modal } from './components/Primitives';
import { createSample } from './sample';

type Summary = { id: string; title: string; author: string; revision: number; updatedAt: string };
type Version = { revision: number; title: string; createdAt: string; label: string };

export default function App() {
  const { book, current, replace, change, flush, undo, canUndo, saveStatus, saveError } = useBook();
  const [books, setBooks] = useState<Summary[]>([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [tab, setTab] = useState('contents');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<'' | 'editions' | 'section' | 'history' | 'details'>('');
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionKind, setSectionKind] = useState<Section['kind']>('chapter');
  const [versions, setVersions] = useState<Version[]>([]);
  const [restoreRevision, setRestoreRevision] = useState<number | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [intent, setIntent] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const [serverReady, setServerReady] = useState(false);

  async function refreshLibrary() {
    const data = await api<{ books: Summary[] }>('/books');
    setBooks(data.books);
  }
  useEffect(() => {
    void api('/health').then(async () => {
      setServerReady(true); await refreshLibrary();
      const lastId = sessionStorage.getItem('pressready-book');
      if (lastId) { const saved = await api<Project>(`/books/${lastId}`); replace(saved); setSelectedId(saved.sections[0]?.id || ''); }
    }).catch(() => { setError('PressReady cannot reach the local library. Start the PressReady server, then reload this page.'); });
  }, [replace]);
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer); } }, [toast]);
  const section = book?.sections.find(s => s.id === selectedId) || book?.sections[0];
  const currentIndex = book?.sections.filter(s => s.kind === 'chapter').findIndex(s => s.id === section?.id) ?? -1;
  const chapterLabel = section?.kind === 'chapter' ? `Chapter ${currentIndex + 1} of ${book?.sections.filter(s => s.kind === 'chapter').length}` : section?.title || 'Your manuscript';

  async function action(label: string, fn: () => Promise<void>) {
    setBusy(label); setError('');
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }
  async function openBook(id: string) {
    await action('Opening book...', async () => { await flush(); const saved = await api<Project>(`/books/${id}`); replace(saved); setSelectedId(saved.sections[0]?.id || ''); sessionStorage.setItem('pressready-book', id); });
  }
  async function library() {
    await action('Saving book...', async () => { await flush(); replace(null); sessionStorage.removeItem('pressready-book'); await refreshLibrary(); });
  }
  async function upload(files: FileList | File[], imageOnly = false) {
    const selectedFiles = Array.from(files);
    if (!selectedFiles.length) return;
    const targetSection = imageOnly ? section?.id : undefined;
    await action('Reading your files...', async () => {
      let saved = await flush();
      if (!saved) saved = await api<Project>('/books', send({ title: 'Untitled book' }));
      const form = new FormData();
      selectedFiles.forEach(file => form.append('files', file));
      form.append('revision', String(saved.revision));
      const imported = await api<Project>(`/books/${saved.id}/import`, { method: 'POST', body: form });
      const oldIds = new Set(saved.sections.map(s => s.id));
      const added = imported.sections.filter(s => !oldIds.has(s.id));
      replace(imported); sessionStorage.setItem('pressready-book', imported.id);
      if (targetSection) {
        const imageSections = added.filter(s => /<img\b/i.test(s.html));
        if (imageSections.length) {
          const placedIds = new Set(imageSections.map(s => s.id));
          change({ ...imported,
            sources: imported.sources.map(source => ({ ...source, sectionIds: [...new Set(source.sectionIds.map(id => placedIds.has(id) ? targetSection : id))] })),
            sections: imported.sections.filter(s => !placedIds.has(s.id)).map(s => s.id === targetSection ? { ...s, html: s.html + imageSections.map(i => i.html).join('') } : s),
          });
          setSelectedId(targetSection);
        }
      } else setSelectedId(added[0]?.id || imported.sections[0]?.id || '');
      if (intent.trim()) change(p => ({ ...p, messages: [...p.messages, { role: 'user', text: intent.trim() }], answers: { ...p.answers, publishingIntent: intent.trim() } }));
      setIntent(''); setToast(`${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} added. Originals are preserved.`);
    });
  }
  async function sample() {
    await action('Opening sample book...', async () => { const saved = await createSample(); replace(saved); setSelectedId(saved.sections.find(s => s.title === 'Public spaces')?.id || saved.sections[0]?.id || ''); sessionStorage.setItem('pressready-book', saved.id); });
  }
  function moveSection(id: string, direction: number) {
    if (!book) return;
    const next = [...book.sections]; const index = next.findIndex(s => s.id === id);
    if (index + direction < 0 || index + direction >= next.length) return;
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    change({ ...book, sections: next }); setToast('Section order updated.');
  }
  async function history() {
    setShowMenu(false);
    await action('Loading history...', async () => { const saved = await flush(); const data = await api<{ versions: Version[] }>(`/books/${saved!.id}/history`); setVersions(data.versions); setModal('history'); });
  }
  function recovery() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(current.current, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'pressready-recovery.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="app-shell">
    <input ref={uploadRef} type="file" hidden multiple accept=".docx,.txt,.pdf,.png,.jpg,.jpeg,.webp" onChange={event => { if (event.target.files) void upload(event.target.files); event.target.value = ''; }}/>
    <input ref={imageRef} type="file" hidden multiple accept=".png,.jpg,.jpeg,.webp" onChange={event => { if (event.target.files) void upload(event.target.files, true); event.target.value = ''; }}/>
    <header className="app-header">
      <a className="brand" href="#" onClick={event => { event.preventDefault(); void library(); }}><BookOpen size={28} strokeWidth={1.6}/><span>PressReady</span></a>
      {book && <><span className="header-divider"/><button className="book-breadcrumb" onClick={() => void library()}><ArrowLeft size={19}/><span>{book.title || 'Untitled book'}</span></button></>}
      <div className="header-actions">{book && <><span className={`save-state ${saveError ? 'unsaved' : ''}`} aria-live="polite">{saveStatus === 'All changes saved' ? <CheckCircle2 size={17}/> : <LoaderCircle size={17} className={saveError ? '' : 'spin'}/>}<span>{saveStatus}</span></span><IconButton label="Undo last change" disabled={!canUndo} onClick={undo}><Undo2 size={20}/></IconButton><div className="menu-anchor"><IconButton label="Book menu" onClick={() => setShowMenu(!showMenu)}><MoreVertical size={20}/></IconButton>{showMenu && <div className="popover-menu"><button onClick={() => { setModal('details'); setShowMenu(false); }}>Book details</button><button onClick={() => void history()}>Version history</button><button onClick={() => { recovery(); setShowMenu(false); }}>Download recovery copy</button></div>}</div><button className="secondary" onClick={() => setModal('editions')}>Choose editions</button></>}{!book && <span className="muted">Your publishing workspace</span>}</div>
    </header>
    {(error || saveError) && <div className="error-banner global-error" role="alert"><span>{saveError || error}</span>{saveError && <><button onClick={() => void flush().catch(() => {})}>Retry saving</button><button onClick={recovery}>Recovery copy</button></>}<IconButton label="Dismiss message" onClick={() => setError('')}><X size={17}/></IconButton></div>}
    {busy && <div className="activity-banner" role="status"><LoaderCircle size={17} className="spin"/>{busy}</div>}
    {!book ? <main className="library-page">
      <section className="upload-intake" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (!busy) void upload(event.dataTransfer.files); }}>
        <BookOpen size={42} strokeWidth={1.3}/><h1>Start with your manuscript.</h1><p>Bring your documents and illustrations together.</p>
        <button className="primary large" disabled={!serverReady || !!busy} onClick={() => uploadRef.current?.click()}><Plus size={20}/>Add your files</button>
        <span className="file-hint">Word, text, PDF and images</span>
        <label className="intake-intent">Anything you already have in mind?<textarea rows={2} value={intent} onChange={e => setIntent(e.target.value)} placeholder="For example, a collection of essays, or a KDP paperback and hardback."/></label>
        <button className="text-button" disabled={!serverReady || !!busy} onClick={() => void sample()}>Explore a sample book<ChevronRight size={16}/></button>
      </section>
      <section className="library-list"><div className="section-heading"><h2>Your books</h2><label className="search-input"><Search size={17}/><input aria-label="Search books" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search books"/></label></div>
        {books.filter(item => `${item.title} ${item.author}`.toLowerCase().includes(search.toLowerCase())).map(item => <button className="library-book" key={item.id} onClick={() => void openBook(item.id)}><span className="book-spine"><BookOpen size={26}/></span><span><strong>{item.title || 'Untitled book'}</strong><small>{item.author || 'Author not added'} · Revision {item.revision}</small></span><span className="book-date">{new Date(item.updatedAt).toLocaleDateString('en-AU')}</span><ChevronRight size={18}/></button>)}
        {!books.length && <p className="empty-library">Your saved books will appear here.</p>}
      </section>
    </main> : <main className="book-workspace">
      <aside className="contents-panel"><div className="contents-tabs"><button className={tab === 'contents' ? 'selected' : ''} onClick={() => setTab('contents')}>Contents</button><button className={tab === 'files' ? 'selected' : ''} onClick={() => setTab('files')}>Files</button><IconButton label="Add section" onClick={() => { setSectionTitle(''); setModal('section'); }}><Plus size={20}/></IconButton></div>
        <div className="contents-scroll">{tab === 'contents' ? <>{book.sections.map((item, index) => <div className={`contents-row ${item.id === section?.id ? 'selected' : ''}`} key={item.id}><button onClick={() => setSelectedId(item.id)}><span className="section-number">{item.kind === 'chapter' ? book.sections.slice(0, index + 1).filter(s => s.kind === 'chapter').length : ''}</span><span>{item.title || 'Untitled section'}</span></button><div className="section-order"><IconButton label={`Move ${item.title} up`} disabled={index === 0} onClick={() => moveSection(item.id, -1)}><ArrowUp size={13}/></IconButton><IconButton label={`Move ${item.title} down`} disabled={index === book.sections.length - 1} onClick={() => moveSection(item.id, 1)}><ArrowDown size={13}/></IconButton></div></div>)}{!book.sections.length && <p className="muted sidebar-empty">Add a document to begin.</p>}</> : book.sources.map(source => <div className="source-file" key={source.id}><FileText size={19}/><div><strong>{source.name}</strong><small>{Math.max(1, Math.round(source.bytes / 1024))} KB · Original preserved</small>{source.warnings?.map((warning, i) => <p className="source-warning" key={i}>{warning}</p>)}<a href={`/api/books/${book.id}/sources/${source.id}`}><Download size={13}/>Download original</a></div></div>)}</div>
        <footer className="contents-footer"><small>{book.sources.length} source files · {book.sections.length} sections</small><button className="text-button" disabled={!!busy} onClick={() => uploadRef.current?.click()}><Paperclip size={19}/>Add files</button></footer>
      </aside>
      {section ? <BookEditor key={section.id} sectionId={section.id} title={section.title} html={section.html} chapterLabel={chapterLabel} onChange={html => change(p => ({ ...p, sections: p.sections.map(s => s.id === section.id ? { ...s, html } : s) }))} onTitle={title => change(p => ({ ...p, sections: p.sections.map(s => s.id === section.id ? { ...s, title } : s) }))} onAddImage={() => imageRef.current?.click()}/> : <section className="empty-draft"><BookOpen size={45}/><h2>Your working draft</h2><button className="primary" onClick={() => uploadRef.current?.click()}>Add manuscript files</button></section>}
      <Guide key={book.id} book={book} sectionId={section?.id || ''} onChange={change} onFocus={setSelectedId} onFiles={() => uploadRef.current?.click()}/>
    </main>}
    {toast && <div className="change-toast" role="status"><CheckCircle2 size={20}/><span>{toast}</span>{canUndo && <button className="text-button" onClick={() => { undo(); setToast('Change undone.'); }}><Undo2 size={17}/>Undo</button>}</div>}
    {modal === 'editions' && book && <Editions book={book} onChange={change} flush={flush} onClose={() => setModal('')}/>}
    {modal === 'section' && book && <Modal title="Add a book section" onClose={() => setModal('')}><form className="modal-form" onSubmit={event => { event.preventDefault(); const id = crypto.randomUUID(); change({ ...book, sections: [...book.sections, { id, title: sectionTitle.trim(), kind: sectionKind, html: '<p></p>' }] }); setSelectedId(id); setModal(''); setToast('Section added.'); }}><label>Section type<select value={sectionKind} onChange={e => setSectionKind(e.target.value as Section['kind'])}><option value="chapter">Chapter</option><option value="front">Opening page</option><option value="back">Closing page</option><option value="appendix">Appendix or addendum</option><option value="glossary">Glossary</option><option value="index">Index</option><option value="notes">Notes</option></select></label><label>Title<input autoFocus required value={sectionTitle} onChange={e => setSectionTitle(e.target.value)}/></label><button className="primary">Add section</button></form></Modal>}
    {modal === 'details' && book && <Modal title="Book details" onClose={() => setModal('')}><div className="modal-form"><label>Title<input value={book.title} onChange={e => change({ ...book, title: e.target.value })}/></label><label>Author<input value={book.author} onChange={e => change({ ...book, author: e.target.value })}/></label><label>Language<select value={book.language} onChange={e => change({ ...book, language: e.target.value })}><option value="en-AU">English (Australia)</option><option value="en-GB">English (UK)</option><option value="en-US">English (US)</option><option value="en">English</option></select></label><button className="primary" onClick={() => setModal('')}>Done</button></div></Modal>}
    {modal === 'history' && book && <Modal title="Version history" onClose={() => { setModal(''); setRestoreRevision(null); }}><div className="versions-list"><p className="muted">Restoring creates a new revision. Your current version remains in history.</p>{versions.map(version => <div className="version-row" key={version.revision}><Clock3 size={18}/><span><strong>Revision {version.revision}</strong><small>{version.label || version.title} · {new Date(version.createdAt).toLocaleString('en-AU')}</small></span>{version.revision !== book.revision && <button className="secondary" onClick={() => setRestoreRevision(version.revision)}>Restore</button>}</div>)}{restoreRevision !== null && <div className="restore-confirm"><p>Restore revision {restoreRevision}?</p><button className="primary" onClick={() => void action('Restoring revision...', async () => { const saved = await flush(); const restored = await api<Project>(`/books/${book.id}/restore`, send({ revision: saved!.revision, targetRevision: restoreRevision })); replace(restored); setSelectedId(restored.sections[0]?.id || ''); setModal(''); setRestoreRevision(null); setToast('Earlier revision restored.'); })}>Restore this version</button></div>}</div></Modal>}
  </div>;
}
