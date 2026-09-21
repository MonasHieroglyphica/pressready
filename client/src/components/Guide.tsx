import { useState } from 'react';
import { BookOpen, ChevronRight, Send, Paperclip, Check, Clock3 } from 'lucide-react';
import type { Project } from '../domain/types';
import { deriveQuestions, applyAnswer, parseLocalInstruction } from '../domain/questions';
import { IconButton } from './Primitives';

export function Guide({ book, sectionId, onChange, onFocus, onFiles }: { book: Project; sectionId: string; onChange: (book: Project) => void; onFocus: (id: string) => void; onFiles: () => void }) {
  const [selectedId, setSelectedId] = useState('');
  const [answer, setAnswer] = useState('');
  const [message, setMessage] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const deferred = new Set(Object.keys(book.answers).filter(key => key.startsWith('deferred:')).map(key => key.slice(9)));
  const [showDeferred, setShowDeferred] = useState(false);
  const questions = deriveQuestions(book);
  const visible = questions.filter(q => showDeferred || !deferred.has(q.id));
  const selected = visible.find(q => q.id === selectedId) || visible.find(q => q.sectionId === sectionId) || visible[0];
  const section = book.sections.find(s => s.id === sectionId);

  function resolve(value: string) {
    if (!selected) return;
    const next = applyAnswer(book, selected, value);
    onChange({ ...next, messages: [...next.messages, { role: 'assistant', text: value === 'keep' ? 'Kept as written.' : `Updated: ${selected.title}` }] });
    setAnswer('');
    setSelectedId('');
  }
  function chat(event: React.FormEvent) {
    event.preventDefault();
    if (!message.trim()) return;
    const instruction = message.trim();
    const result = parseLocalInstruction(book, instruction, sectionId);
    const next = result.project || book;
    onChange({ ...next, messages: [...book.messages, { role: 'user', text: instruction }, { role: 'assistant', text: result.reply }] });
    if (result.focusSectionId) onFocus(result.focusSectionId);
    setMessage('');
    setShowHistory(true);
  }
  return <aside className="guide-panel">
    <header className="guide-heading"><h2>Your guide</h2><p>{section ? `Working on ${section.title}` : 'Preparing your book'}</p></header>
    <div className="guide-scroll">
      <h3>Questions for you</h3>
      <div className="questions-list" aria-label="Questions for you">
        {visible.map(question => <button type="button" className={`question-row ${question.id === selected?.id ? 'selected' : ''}`} key={question.id} onClick={() => { setSelectedId(question.id); setAnswer(''); if (question.sectionId) onFocus(question.sectionId); }}>
          <span><strong>{question.title}</strong><small>{question.context}</small></span><ChevronRight size={17}/>
        </button>)}
        {!visible.length && <p className="quiet-success"><Check size={17}/>{questions.length ? 'Your remaining questions are set aside.' : 'No pending questions from the local checks.'}</p>}
      </div>
      {deferred.size > 0 && <button className="text-button deferred-toggle" onClick={() => setShowDeferred(!showDeferred)}><Clock3 size={15}/>{showDeferred ? 'Hide questions set aside' : 'Show questions set aside'}</button>}
      {selected && <section className="question-detail" key={selected.id}>
        <p className="context-label">{selected.context}</p>
        <div className="guide-message"><span className="guide-avatar"><BookOpen size={22}/></span><p>{selected.detail}</p></div>
        {selected.original && <blockquote className="suggestion"><span>Original</span>{selected.original}{selected.proposed && <><span>Suggested</span>{selected.proposed}</>}</blockquote>}
        {selected.choices?.length ? <div className="answer-choices">{selected.choices.map(choice => <button key={choice.value} className="secondary" onClick={() => resolve(choice.value)}>{choice.label}</button>)}</div> : <form className="answer-form" onSubmit={event => { event.preventDefault(); if (answer.trim()) resolve(answer.trim()); }}>
          <textarea aria-label="Your answer" rows={selected.type === 'glossary' ? 4 : 2} value={answer} onChange={event => setAnswer(event.target.value)} placeholder="Your answer"/>
          <button className="primary" disabled={!answer.trim()} type="submit">Apply answer</button>
        </form>}
        <button className="text-button defer" onClick={() => { onChange({ ...book, answers: { ...book.answers, [`deferred:${selected.id}`]: 'later' } }); setSelectedId(''); setAnswer(''); }}>Decide later</button>
      </section>}
      <button className="history-toggle" onClick={() => setShowHistory(!showHistory)}><ChevronRight size={17} className={showHistory ? 'rotated' : ''}/>Conversation{book.messages.length ? ` (${book.messages.length})` : ''}</button>
      {showHistory && <div className="conversation" aria-live="polite">{book.messages.length === 0 && <p className="muted">The local guide can help with sections, questions and publishing choices. Open-ended AI advice can be connected later.</p>}{book.messages.slice(-16).map((item, index) => <p key={index} className={`conversation-message ${item.role}`}>{item.text}</p>)}</div>}
    </div>
    <form className="chat-composer" onSubmit={chat}>
      <span className="local-guide-label">Local guide</span>
      <div className="composer-input"><IconButton label="Add files" onClick={onFiles}><Paperclip size={19}/></IconButton><textarea aria-label="Message to PressReady" placeholder="Ask a question or describe a change..." rows={2} value={message} onChange={event => setMessage(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); chat(event); } }}/><button className="send-button" aria-label="Send message" disabled={!message.trim()}><Send size={20}/></button></div>
    </form>
  </aside>;
}
