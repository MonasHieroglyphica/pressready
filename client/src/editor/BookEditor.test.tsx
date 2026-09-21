import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { BookEditor } from '../components/BookEditor';

it('resets undo history when navigating sections, even before the parent supplies a key', async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onChange = vi.fn();
  const render = async (sectionId: string, html: string) => {
    await act(async () => { root.render(<BookEditor sectionId={sectionId} title={sectionId} chapterLabel={sectionId} html={html} onChange={onChange} onTitle={() => {}} onAddImage={() => {}} />); });
  };
  try {
    await render('first', '<p>First section content.</p>');
    // An external replacement creates history in a persistent editor too.
    await render('first', '<p>First section revised.</p>');
    onChange.mockClear();
    await render('second', '<p>Second section content.</p>');
    const body = host.querySelector('[contenteditable]')!;
    expect(body.textContent).toBe('Second section content.');
    await act(async () => { body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', ctrlKey: true, bubbles: true })); });
    expect(body.textContent).toBe('Second section content.');
    expect(onChange.mock.calls.some(([html]) => html.includes('First section'))).toBe(false);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
