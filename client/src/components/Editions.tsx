import { useEffect, useState } from 'react';
import { CheckCircle2, FileDown, LoaderCircle, Plus, Trash2, AlertTriangle, ExternalLink } from 'lucide-react';
import type { Project, Edition, Build } from '../domain/types';
import { api, send } from '../api';
import { Modal, IconButton } from './Primitives';

export function Editions({ book, onChange, flush, onClose }: { book: Project; onChange: (book: Project) => void; flush: () => Promise<Project | null>; onClose: () => void }) {
  const [builds, setBuilds] = useState<Build[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Build | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  useEffect(() => { api<{ builds: Build[] }>(`/books/${book.id}/builds`).then(data => setBuilds(data.builds)).catch(e => setError(e.message)); }, [book.id]);
  function update(edition: Edition, patch: Partial<Edition>) { onChange({ ...book, editions: book.editions.map(item => item.id === edition.id ? { ...item, ...patch } : item) }); }
  async function build(edition: Edition) {
    setBusy(edition.id); setError('');
    try {
      const saved = await flush();
      const result = await api<Build>(`/books/${book.id}/editions/${edition.id}/build`, send({ revision: saved!.revision }));
      setBuilds(previous => [result, ...previous]); setPreview(result); setAcknowledged(false);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }
  async function approve() {
    if (!preview) return;
    setBusy(preview.id); setError('');
    try {
      const saved = await flush();
      const result = await api<Build>(`/books/${book.id}/builds/${preview.id}/approve`, send({ revision: saved!.revision }));
      setBuilds(items => items.map(item => item.id === result.id ? result : item)); setPreview(result);
    } catch (e) { setError((e as Error).message); } finally { setBusy(''); }
  }
  return <Modal title="Your editions" onClose={onClose} wide>
    <div className="editions-body">
      <p className="muted">Your manuscript is shared. Each edition has its own layout, checks and approved proof.</p>
      {error && <p className="error-banner" role="alert">{error}</p>}
      <div className="edition-list">{book.editions.map(edition => {
        const last = builds.find(b => b.editionId === edition.id && b.revision === book.revision);
        return <section className="edition-item" key={edition.id}>
          <div className="edition-fields">
            <label>Destination<select value={edition.platform} onChange={event => update(edition, { platform: event.target.value as Edition['platform'] })}><option value="kdp">Amazon KDP</option><option value="ingram">IngramSpark</option><option value="local">Local distribution</option></select></label>
            <label>Edition<select value={edition.format} onChange={event => update(edition, { format: event.target.value as Edition['format'] })}><option value="paperback">Paperback</option><option value="hardcover">Hardback</option><option value="ebook">Ebook</option></select></label>
            {edition.format !== 'ebook' && <><label>Book size<select value={edition.size} onChange={event => update(edition, { size: event.target.value as Edition['size'] })}><option value="5x8">Compact · 5 × 8 in</option><option value="6x9">Standard · 6 × 9 in</option><option value="7x10">Illustrated · 7 × 10 in</option><option value="8.5x11">Large · 8.5 × 11 in</option></select></label><label>Inside pages<select value={edition.color ? 'color' : 'bw'} onChange={event => update(edition, { color: event.target.value === 'color' })}><option value="bw">Black and white</option><option value="color">Colour</option></select></label></>}
            <IconButton label="Remove edition" disabled={!!busy} onClick={() => onChange({ ...book, editions: book.editions.filter(e => e.id !== edition.id) })}><Trash2 size={17}/></IconButton>
          </div>
          <div className="edition-actions"><label className="isbn-field">ISBN for this edition<input value={edition.isbn || ''} onChange={event => update(edition, { isbn: event.target.value })} placeholder="Add when available"/></label><button className="primary" disabled={!!busy || !book.sections.length} onClick={() => void build(edition)}>{busy === edition.id ? <><LoaderCircle className="spin" size={16}/>Preparing proof...</> : 'Prepare proof'}</button>{last && <button className="secondary" onClick={() => { setPreview(last); setAcknowledged(false); }}>Review proof</button>}</div>
        </section>;
      })}</div>
      <button className="secondary" disabled={!!busy} onClick={() => onChange({ ...book, editions: [...book.editions, { id: crypto.randomUUID(), platform: 'kdp', format: 'paperback', size: '6x9', color: false }] })}><Plus size={17}/>Add edition</button>
      {preview && <section className="edition-proof">
        <div className="section-heading"><h3>Proof and checks</h3>{preview.previewUrl && <a href={preview.previewUrl} target="_blank" rel="noreferrer"><ExternalLink size={15}/>Open proof</a>}</div>
        {preview.revision !== book.revision && <p className="error-banner">The book has changed since this proof. Prepare a new proof before approving.</p>}
        <div className="proof-review-grid">{preview.previewUrl ? <iframe title="Edition proof" src={preview.previewUrl}/> : <p className="muted">Resolve the file preparation issues to see a proof.</p>}<div className="checks-list">{preview.checks.map((check, index) => <div className={`proof-check check-${check.level}`} key={index}>{check.level === 'pass' ? <CheckCircle2 size={17}/> : <AlertTriangle size={17}/>}<div><span>{check.message}</span>{check.details && <details><summary>Technical details</summary><pre>{check.details}</pre></details>}</div></div>)}</div></div>
        <div className="proof-approval">
          {preview.approved && preview.downloadUrl && preview.revision === book.revision ? <a className="primary" href={preview.downloadUrl}><FileDown size={17}/>Download approved proof</a> : <><label className="approval-check"><input type="checkbox" checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)}/>I have reviewed this proof and the checks.</label><button className="primary" disabled={!acknowledged || !!busy || preview.revision !== book.revision || preview.checks.some(c => c.level === 'error')} onClick={() => void approve()}>Approve this proof</button></>}
          {preview.previewUrl && <a className="text-button" href={preview.previewUrl} target="_blank" rel="noreferrer">View draft</a>}
        </div>
      </section>}
    </div>
  </Modal>;
}
