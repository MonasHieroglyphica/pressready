import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';
import type { Project } from './domain/types';

export function useBook() {
  const [book, setBook] = useState<Project | null>(null);
  const [saveStatus, setSaveStatus] = useState('All changes saved');
  const [saveError, setSaveError] = useState('');
  const current = useRef<Project | null>(null);
  const generation = useRef(0);
  const savedGeneration = useRef(0);
  const saving = useRef<Promise<Project | null> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const undoStack = useRef<Project[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  const replace = useCallback((next: Project | null) => {
    clearTimeout(timer.current);
    current.current = next;
    generation.current = 0;
    savedGeneration.current = 0;
    undoStack.current = [];
    setCanUndo(false);
    setBook(next);
    setSaveError('');
    setSaveStatus('All changes saved');
  }, []);

  const flush = useCallback(async (): Promise<Project | null> => {
    clearTimeout(timer.current);
    if (saving.current) await saving.current;
    if (!current.current || savedGeneration.current === generation.current) return current.current;
    const run = async () => {
      while (current.current && savedGeneration.current !== generation.current) {
        const snapshot = current.current;
        const version = generation.current;
        setSaveStatus('Saving changes...');
        try {
          const saved = await api<Project>(`/books/${snapshot.id}`, { method: 'PUT', body: JSON.stringify(snapshot) });
          savedGeneration.current = version;
          if (generation.current === version) current.current = saved;
          else current.current = { ...current.current!, revision: saved.revision, updatedAt: saved.updatedAt };
          setBook(current.current);
          setSaveError('');
        } catch (error) {
          setSaveStatus('Changes not saved');
          setSaveError(error instanceof ApiError && error.status === 409
            ? 'This book has changed in another window. Download your recovery copy before reopening the saved book.'
            : 'Your changes are still in this window. Retry saving before closing it.');
          throw error;
        }
      }
      setSaveStatus('All changes saved');
      return current.current;
    };
    saving.current = run();
    try { return await saving.current; } finally { saving.current = null; }
  }, []);

  const change = useCallback((update: Project | ((previous: Project) => Project), history = true) => {
    if (!current.current) return;
    const previous = current.current;
    const next = typeof update === 'function' ? update(previous) : update;
    if (history) {
      undoStack.current.push(previous);
      if (undoStack.current.length > 40) undoStack.current.shift();
      setCanUndo(true);
    }
    current.current = { ...next, revision: previous.revision };
    generation.current += 1;
    setBook(current.current);
    setSaveStatus('Saving changes...');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush().catch(() => {}); }, 800);
  }, [flush]);

  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (previous) change(previous, false);
    setCanUndo(undoStack.current.length > 0);
  }, [change]);

  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (savedGeneration.current !== generation.current) { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', guard);
    return () => { clearTimeout(timer.current); window.removeEventListener('beforeunload', guard); };
  }, []);

  return { book, current, replace, change, flush, undo, canUndo, saveStatus, saveError };
}
