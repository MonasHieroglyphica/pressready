import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBook } from './useBook';
import type { Project } from './domain/types';

const original: Project = { id: 'test-book', title: 'Original', author: '', language: 'en-AU', revision: 1, updatedAt: '', sections: [], sources: [], answers: {}, editions: [], messages: [] };
let hook: ReturnType<typeof useBook>;
let root: Root;

beforeEach(async () => {
  vi.useFakeTimers();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  root = createRoot(document.createElement('div'));
  function Harness() { hook = useBook(); return null; }
  await act(async () => root.render(<Harness/>));
  await act(async () => hook.replace(structuredClone(original)));
});
afterEach(async () => { await act(async () => root.unmount()); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('revision-safe saves', () => {
  it('saves the server revision and keeps the undo snapshot', async () => {
    const fetcher = vi.fn(async (_url: string, options: RequestInit) => {
      const sent = JSON.parse(options.body as string);
      return new Response(JSON.stringify({ ...sent, revision: sent.revision + 1 }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetcher);
    await act(async () => hook.change(p => ({ ...p, title: 'Edited' })));
    await act(async () => { await hook.flush(); });
    expect(hook.book?.revision).toBe(2);
    expect(hook.saveStatus).toBe('All changes saved');
    await act(async () => hook.undo());
    expect(hook.book?.title).toBe('Original');
    expect(hook.book?.revision).toBe(2);
    await act(async () => { await hook.flush(); });
    expect(hook.book?.revision).toBe(3);
  });

  it('preserves edits made while a previous save is in flight', async () => {
    let finish!: (response: Response) => void;
    const fetcher = vi.fn()
      .mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
      .mockImplementation(async (_url: string, options: RequestInit) => {
        const sent = JSON.parse(options.body as string);
        return new Response(JSON.stringify({ ...sent, revision: sent.revision + 1 }), { status: 200 });
      });
    vi.stubGlobal('fetch', fetcher);
    await act(async () => hook.change(p => ({ ...p, title: 'First edit' })));
    let pending!: ReturnType<typeof hook.flush>;
    await act(async () => { pending = hook.flush(); });
    await act(async () => hook.change(p => ({ ...p, title: 'Second edit' })));
    await act(async () => { finish(new Response(JSON.stringify({ ...original, title: 'First edit', revision: 2 }))); await pending; });
    expect(hook.book?.title).toBe('Second edit');
    expect(hook.book?.revision).toBe(3);
    const second = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(second.title).toBe('Second edit');
    expect(second.revision).toBe(2);
  });

  it('retains local text on a conflicting save instead of accepting stale data', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ detail: 'Revision conflict' }), { status: 409 })));
    await act(async () => hook.change(p => ({ ...p, title: 'Unsaved work' })));
    await act(async () => { await expect(hook.flush()).rejects.toThrow('Revision conflict'); });
    expect(hook.book?.title).toBe('Unsaved work');
    expect(hook.saveError).toContain('another window');
    expect(hook.saveStatus).toBe('Changes not saved');
  });

  it('does not send a save for an untouched or closed book', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    await act(async () => { await hook.flush(); hook.replace(null); await hook.flush(); });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
