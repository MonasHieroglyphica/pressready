import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import { extensions } from './extensions';

const editors: Editor[] = [];
function editorFor(content: string) {
  const editor = new Editor({ extensions, content });
  editors.push(editor);
  return editor;
}
function roundtrip(html: string) {
  const editor = editorFor(`<p>Edit here.</p>${html}`);
  editor.commands.insertContentAt(1, 'Revised: ');
  const reloaded = editorFor(editor.getHTML());
  const result = document.createElement('div');
  result.innerHTML = reloaded.getHTML();
  expect(result.textContent).toContain('Revised: Edit here.');
  return result;
}
afterEach(() => { editors.splice(0).forEach(editor => editor.destroy()); });

describe('manuscript semantic roundtrip', () => {
  it('preserves DOCX note references, superscript, backlinks and cross-section targets', () => {
    const result = roundtrip('<section id="chapter-2"><div id="notes" role="doc-endnotes"><p><a id="bookmark"></a>Text <sup id="sup-1"><a id="ref-1" href="#note-1" role="doc-noteref">1</a></sup> <a href="#chapter-3">Next</a></p><ol start="4" type="i"><li id="note-1" role="doc-footnote" value="4"><p>Note <a href="#ref-1">Back</a></p></li></ol></div></section>');
    expect(result.querySelector('section#chapter-2 div#notes')?.getAttribute('role')).toBe('doc-endnotes');
    expect(result.querySelector('a#bookmark')).not.toBeNull();
    expect(result.querySelector('sup#sup-1 a#ref-1')?.getAttribute('href')).toBe('#note-1');
    expect(result.querySelector('a#ref-1')?.getAttribute('role')).toBe('doc-noteref');
    expect(result.querySelector('li#note-1')?.getAttribute('role')).toBe('doc-footnote');
    expect(result.querySelector('li#note-1 a')?.getAttribute('href')).toBe('#ref-1');
    expect(result.querySelector('a[href="#chapter-3"]')).not.toBeNull();
    expect(result.querySelector('ol')?.getAttribute('start')).toBe('4');
    expect(result.querySelector('ol')?.getAttribute('type')).toBe('i');
    expect(result.querySelector('li')?.getAttribute('value')).toBe('4');
  });
  it('retains glossary terms and definitions, including multiple definitions', () => {
    const result = roundtrip('<dl id="glossary"><dt id="term">A <em>term</em></dt><dd id="meaning">First meaning.</dd><dd><p>Second <strong>meaning</strong>.</p></dd></dl>');
    expect(result.querySelector('dl#glossary dt#term em')?.textContent).toBe('term');
    expect(result.querySelectorAll('dl dd')).toHaveLength(2);
    expect(result.querySelector('dd#meaning')?.textContent).toBe('First meaning.');
    expect(result.querySelector('dd strong')?.textContent).toBe('meaning');
  });
  it('retains table caption markup, headers, scope and cell spans', () => {
    const result = roundtrip('<table id="results"><caption id="table-title">Annual <em>results</em></caption><thead><tr><th id="group" scope="colgroup" colspan="2">Group</th></tr></thead><tbody><tr><th scope="row" rowspan="2">Label</th><td>A</td></tr><tr><td>B</td></tr></tbody></table>');
    expect(result.querySelector('table#results > caption#table-title em')?.textContent).toBe('results');
    expect(result.querySelector('th#group')?.getAttribute('scope')).toBe('colgroup');
    expect(result.querySelector('th#group')?.getAttribute('colspan')).toBe('2');
    expect(result.querySelector('th[scope="row"]')?.getAttribute('rowspan')).toBe('2');
    expect(result.querySelectorAll('td')).toHaveLength(2);
  });
  it('retains figure and image metadata and dimensions', () => {
    const src = '/api/assets/0123456789abcdef0123456789abcdef';
    const result = roundtrip(`<figure id="plate" role="figure" data-credit="Archive" data-caption="Plate I" data-source-id="source-1" data-asset-id="asset-1"><img id="photo" src="${src}" alt="A manuscript" role="img" data-credit="Photographer" data-caption="Detail" data-source-id="source-2" data-asset-id="asset-2" width="640" height="480"><figcaption id="legend">Plate <em>one</em>.</figcaption></figure>`);
    for (const [selector, expected] of [
      ['figure', { id: 'plate', role: 'figure', 'data-credit': 'Archive', 'data-caption': 'Plate I', 'data-source-id': 'source-1', 'data-asset-id': 'asset-1' }],
      ['img', { id: 'photo', src, alt: 'A manuscript', role: 'img', 'data-credit': 'Photographer', 'data-caption': 'Detail', 'data-source-id': 'source-2', 'data-asset-id': 'asset-2', width: '640', height: '480' }],
    ] as const) {
      for (const [name, value] of Object.entries(expected)) expect(result.querySelector(selector)?.getAttribute(name)).toBe(value);
    }
    expect(result.querySelector('figure figcaption#legend em')?.textContent).toBe('one');
  });
  it.each(['https://example.com/a.png', '//example.com/a.png', 'data:image/png;base64,AAAA', 'file:///a.png', '/api/assets/not-an-id', '/api/assets/0123456789abcdef0123456789abcdef?x=1'])('does not render untrusted source %s', src => {
    const editor = editorFor(`<img src="${src}" alt="Retain this description" data-credit="Archive">`);
    expect(editor.view.dom.querySelector('img')?.hasAttribute('src')).toBe(false);
    const result = roundtrip(editor.getHTML());
    expect(result.querySelector('img')?.hasAttribute('src')).toBe(false);
    expect(result.querySelector('img')?.getAttribute('alt')).toBe('Retain this description');
    expect(result.querySelector('img')?.getAttribute('data-credit')).toBe('Archive');
    editor.commands.setImage({ src });
    expect(editor.view.dom.querySelector('img[src]')).toBeNull();
  });
  it('preserves other permitted semantic text elements and lower-level headings', () => {
    const result = roundtrip('<h6 id="minor">Minor heading</h6><p lang="en" dir="ltr"><abbr title="Example">Ex.</abbr> <cite>Book</cite> <q>Words</q> <small>Small</small> <ins>New</ins> <del>Old</del> H<sub>2</sub>O <span id="target">Target</span></p>');
    for (const tag of ['h6', 'abbr', 'cite', 'q', 'small', 'ins', 'del', 'sub', 'span']) expect(result.querySelector(tag)).not.toBeNull();
    expect(result.querySelector('abbr')?.getAttribute('title')).toBe('Example');
    expect(result.querySelector('span')?.id).toBe('target');
  });
});
