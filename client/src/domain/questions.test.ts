// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { applyAnswer, deriveQuestions, parseLocalInstruction } from './questions';
import type { Project, Question, Section } from './types';

function project(patch: Partial<Project> = {}): Project {
  const book: Project = {
    id: 'book-1', title: 'Collected Essays', author: 'A. Writer', language: 'en-AU', revision: 3,
    sections: [{ id: 's1', title: 'First Essay', kind: 'chapter', html: '<p>Original prose.</p>', sourceId: 'src1' }],
    sources: [{ id: 'src1', name: 'Essays.docx', kind: 'docx', bytes: 120, sectionIds: ['s1'], warnings: [] }],
    answers: {}, editions: [{ id: 'ed1', platform: 'local', format: 'paperback', size: '6x9', color: false }],
    messages: [], updatedAt: '2026-09-21T00:00:00.000Z', ...patch,
  };
  // Existing risk tests model an author who has declined optional front/back matter.
  for (const prompt of deriveQuestions(book)) {
    if (['title-page', 'copyright', 'about-author'].includes(prompt.field ?? '')) book.answers[prompt.id] = 'skip';
  }
  return book;
}
function manuscript(html: string, patch: Partial<Section> = {}): Project {
  const book = project();
  return { ...book, sections: [{ ...book.sections[0], html, ...patch }] };
}
function question(book: Project, type: Question['type'], field?: string): Question {
  const found = deriveQuestions(book).find(item => item.type === type && (!field || item.field === field));
  expect(found, `Expected ${type} ${field ?? ''}`).toBeDefined();
  return found!;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

describe('content-derived questions', () => {
  it('does not ask generic questions for an unambiguous complete manuscript', () => {
    expect(deriveQuestions(project())).toEqual([]);
  });
  it('asks only for actually missing metadata, with free-text answers', () => {
    const book = project({ title: ' ', author: '' });
    expect(deriveQuestions(book).map(item => item.field)).toEqual(['title', 'author']);
    expect(deriveQuestions(book).every(item => item.choices === undefined)).toBe(true);
    const updated = applyAnswer(book, question(book, 'metadata', 'author'), 'Dr Jane & Co.');
    expect(updated.author).toBe('Dr Jane & Co.');
    expect(updated.title).toBe(' ');
    expect(book.author).toBe('');
  });
  it.each(['Untitled book', 'Untitled manuscript', ' Untitled ', 'UNTITLED BOOK'])('asks for a title when the current title is %s', title => {
    const book = project({ title });
    expect(question(book, 'metadata', 'title').detail).toBe('What title should appear on your book?');
  });
  it('asks about actual source grouping and records a plan without rearranging prose', () => {
    const book = project();
    book.sources.push({ id: 'src2', name: 'Alternative.docx', kind: 'docx', bytes: 42, sectionIds: ['s1'], warnings: [] });
    const prompt = question(book, 'structure');
    expect(prompt.context).toBe('2 manuscript files');
    expect(prompt.choices).toBeUndefined();
    const answered = applyAnswer(book, prompt, 'These are alternative drafts; retain both for now.');
    expect(answered.sections).toBe(book.sections);
    expect(answered.sources).toBe(book.sources);
    expect(deriveQuestions(answered).some(item => item.type === 'structure')).toBe(false);
    const changed = { ...answered, sources: [...answered.sources, { ...book.sources[0], id: 'src3' }] };
    expect(question(changed, 'structure').id).not.toBe(prompt.id);
  });
  it('excludes standalone image uploads from manuscript grouping and empty-text prompts', () => {
    const book = project();
    book.sources.push(
      { id: 'image1', name: 'cover.png', kind: 'image/png', bytes: 20, sectionIds: [], warnings: [] },
      { id: 'image2', name: 'map.JPG', kind: 'upload', bytes: 30, sectionIds: [], warnings: [] },
    );
    expect(deriveQuestions(book)).toEqual([]);
    book.sources.push({ ...book.sources[0], id: 'src2', name: 'Second.docx' });
    const prompt = question(book, 'structure');
    expect(prompt.context).toBe('2 manuscript files');
    const answered = applyAnswer(book, prompt, 'chapters');
    const moreImages = { ...answered, sources: [...answered.sources, { ...book.sources[1], id: 'image3' }] };
    expect(deriveQuestions(moreImages).some(item => item.type === 'structure')).toBe(false);
  });
  it('reports source warnings, empty imports, dangling sections and missing sources separately', () => {
    const book = project();
    book.sources[0].warnings = ['A footnote could not be extracted.'];
    book.sources[0].sectionIds.push('lost');
    book.sources.push({ id: 'empty', name: 'Empty.pdf', kind: 'pdf', bytes: 13, sectionIds: [], warnings: [] });
    book.sections[0].sourceId = 'unknown';
    const prompts = deriveQuestions(book).filter(item => item.type === 'import');
    expect(prompts).toHaveLength(4);
    expect(prompts.map(item => item.detail).join(' ')).toContain('footnote');
    const answered = applyAnswer(book, prompts[0], 'I will compare the source.');
    expect(answered.sources[0].warnings).toEqual(['A footnote could not be extracted.']);
    expect(deriveQuestions(answered).filter(item => item.type === 'import')).toHaveLength(3);
    expect(deriveQuestions(project({ sources: [] })).some(item => item.type === 'import')).toBe(true);
  });
  it('reopens an import question when the warning changes', () => {
    const book = project();
    book.sources[0].warnings = ['Image missing'];
    const prompt = question(book, 'import');
    const answered = applyAnswer(book, prompt, 'Reviewed');
    const changed = { ...answered, sources: [{ ...answered.sources[0], warnings: ['Two images missing'] }] };
    expect(question(changed, 'import').id).not.toBe(prompt.id);
  });
});

describe('optional front and back matter', () => {
  function unreviewed(patch: Partial<Project> = {}): Project {
    return { ...project(patch), answers: {} };
  }
  it('offers title page, copyright details and author biography for an existing manuscript', () => {
    const prompts = deriveQuestions(unreviewed());
    expect(prompts.map(prompt => prompt.field)).toEqual(['title-page', 'copyright', 'about-author']);
    expect(prompts[0].choices?.map(choice => choice.value)).toEqual(['create', 'skip']);
    expect(prompts.slice(1).every(prompt => prompt.choices === undefined && prompt.detail.includes('"skip"'))).toBe(true);
    expect(prompts.every(prompt => prompt.detail.toLowerCase().includes('optional'))).toBe(true);
  });
  it('does not offer matter before manuscript content exists', () => {
    expect(deriveQuestions(unreviewed({ sections: [], sources: [] }))).toEqual([]);
    const book = unreviewed();
    book.sections[0].html = '<p>&nbsp;</p>';
    expect(deriveQuestions(book)).toEqual([]);
  });
  it('asks for a real title before offering title-page creation', () => {
    const book = unreviewed({ title: 'Untitled book' });
    expect(deriveQuestions(book).some(prompt => prompt.field === 'title-page')).toBe(false);
    const titled = applyAnswer(book, question(book, 'metadata', 'title'), 'Real Title');
    expect(question(titled, 'structure', 'title-page')).toBeDefined();
  });
  it('creates a title page from supplied metadata and preserves all existing content and IDs', () => {
    const book = freeze(unreviewed({ title: 'A <Study>', author: 'Jane & John' }));
    const prompt = question(book, 'structure', 'title-page');
    const updated = applyAnswer(book, prompt, 'create');
    expect(updated.sections[0]).toMatchObject({ title: 'Title Page', kind: 'front', html: '<h1>A &lt;Study&gt;</h1><p>Jane &amp; John</p>' });
    expect(updated.sections[1]).toBe(book.sections[0]);
    expect(updated.sources).toBe(book.sources);
    expect(updated.editions).toBe(book.editions);
    expect(updated.answers[prompt.id]).toBe('create');
    expect(updated.revision).toBe(book.revision + 1);
    expect(applyAnswer(updated, prompt, 'create')).toBe(updated);
  });
  it('does not invent an author when creating a title page', () => {
    const book = unreviewed({ author: '' });
    const updated = applyAnswer(book, question(book, 'structure', 'title-page'), 'create');
    expect(updated.sections[0].html).toBe('<h1>Collected Essays</h1>');
    expect(question(updated, 'metadata', 'author')).toBeDefined();
  });
  it.each(['title-page', 'copyright', 'about-author'])('records a skip for %s without creating a section', field => {
    const book = freeze(unreviewed());
    const prompt = question(book, 'structure', field);
    const updated = applyAnswer(book, prompt, 'skip');
    expect(updated.sections).toBe(book.sections);
    expect(updated.answers[prompt.id]).toBe('skip');
    expect(deriveQuestions(updated).some(item => item.id === prompt.id)).toBe(false);
  });
  it('adds only supplied rights/imprint wording, after the title page and before the manuscript', () => {
    let book = unreviewed();
    book = applyAnswer(book, question(book, 'structure', 'title-page'), 'create');
    const prompt = question(book, 'structure', 'copyright');
    const updated = applyAnswer(freeze(book), prompt, 'Public domain text.\nImprint: A & B Press.');
    expect(updated.sections.map(section => section.title)).toEqual(['Title Page', 'Copyright', 'First Essay']);
    expect(updated.sections[1].html).toBe('<p>Public domain text.</p><p>Imprint: A &amp; B Press.</p>');
    expect(updated.sections[0]).toBe(book.sections[0]);
    expect(updated.sections[2]).toBe(book.sections[1]);
    expect(updated.sections[1].html).not.toMatch(/reserved|2026|copyright/i);
  });
  it('adds a biography only when supplied and leaves the manuscript untouched', () => {
    const book = freeze(unreviewed());
    const prompt = question(book, 'structure', 'about-author');
    expect(applyAnswer(book, prompt, '  ')).toBe(book);
    const updated = applyAnswer(book, prompt, 'Jane studies <architecture>.');
    expect(updated.sections.at(-1)).toMatchObject({ title: 'About the Author', kind: 'back', html: '<p>Jane studies &lt;architecture&gt;.</p>' });
    expect(updated.sections[0]).toBe(book.sections[0]);
  });
  it('recognises existing matter and never overwrites it from a stale question', () => {
    const book = unreviewed();
    const prompt = question(book, 'structure', 'copyright');
    const existing: Section[] = [
      { id: 't', title: 'Title Page', kind: 'front', html: '<h1>Custom title page</h1>' },
      { id: 'c', title: 'Imprint', kind: 'front', html: '<p>Author supplied details.</p>' },
      ...book.sections,
      { id: 'a', title: 'Author Biography', kind: 'back', html: '<p>Existing biography.</p>' },
    ];
    const edited = { ...book, sections: existing };
    expect(deriveQuestions(edited)).toEqual([]);
    expect(applyAnswer(edited, prompt, 'Replacement')).toBe(edited);
  });
  it('recognises a copyright statement on a differently named opening page', () => {
    const book = unreviewed();
    book.sections.unshift({ id: 'publication', title: 'Publishing Information', kind: 'front', html: '<p>Copyright statement supplied by the author.</p>' });
    expect(deriveQuestions(book).some(prompt => prompt.field === 'copyright')).toBe(false);
  });
  it('reopens a declined offer when relevant metadata changes', () => {
    const book = unreviewed();
    const prompt = question(book, 'structure', 'title-page');
    const skipped = applyAnswer(book, prompt, 'skip');
    const edited = { ...skipped, title: 'A Different Book' };
    expect(question(edited, 'structure', 'title-page').id).not.toBe(prompt.id);
    expect(applyAnswer(edited, prompt, 'create')).toBe(edited);
  });
  it('offers a page again after the author deletes a previously created page', () => {
    const book = unreviewed();
    const prompt = question(book, 'structure', 'title-page');
    const created = applyAnswer(book, prompt, 'create');
    const deleted = { ...created, sections: created.sections.slice(1) };
    expect(question(deleted, 'structure', 'title-page')).toBeDefined();
  });
});

describe('optional print contents page', () => {
  function chapters(): Project {
    const book = project();
    book.sections.push({ id: 's2', title: 'Second Essay', kind: 'chapter', html: '<p>More prose.</p>' });
    return book;
  }
  it('offers a contents page for more than one chapter', () => {
    const prompt = question(chapters(), 'structure', 'include-toc');
    expect(prompt.title).toBe('Would you like a contents page?');
    expect(prompt.context).toBe('2 chapters');
    expect(prompt.choices?.map(choice => choice.value)).toEqual(['yes', 'no']);
    expect(prompt.detail).toContain('Ebooks will still have their usual navigation');
  });
  it('does not count front or back matter as chapters', () => {
    const book = project();
    book.sections.push({ id: 'n', title: 'Notes', kind: 'notes', html: '<p>A note.</p>' });
    book.sections.unshift({ id: 't', title: 'Title Page', kind: 'front', html: '<h1>Title</h1>' });
    expect(deriveQuestions(book).some(prompt => prompt.field === 'include-toc')).toBe(false);
  });
  it('does not prompt when all manuscript sections are empty', () => {
    const book = chapters();
    book.sections = book.sections.map(section => ({ ...section, html: '' }));
    expect(deriveQuestions(book).some(prompt => prompt.field === 'include-toc')).toBe(false);
  });
  it.each(['yes', 'no'])('stores %s as the stable backend preference without modifying content or editions', answer => {
    const book = freeze(chapters());
    const prompt = question(book, 'structure', 'include-toc');
    const updated = applyAnswer(book, prompt, answer);
    expect(updated.answers['include-toc']).toBe(answer);
    expect(updated.answers[prompt.id]).toBe(answer);
    expect(updated.sections).toBe(book.sections);
    expect(updated.editions).toBe(book.editions);
    expect(updated.sources).toBe(book.sources);
    expect(deriveQuestions(updated).some(item => item.field === 'include-toc')).toBe(false);
    const revised = { ...updated, sections: [...updated.sections, { id: 's3', title: 'Third', kind: 'chapter' as const, html: '<p>Third chapter.</p>' }] };
    expect(deriveQuestions(revised).some(item => item.field === 'include-toc')).toBe(false);
  });
  it('respects an existing backend preference without a fingerprinted answer', () => {
    const book = chapters();
    book.answers['include-toc'] = 'yes';
    expect(deriveQuestions(book).some(prompt => prompt.field === 'include-toc')).toBe(false);
  });
  it('rejects arbitrary text and obsolete chapter-list questions', () => {
    const book = chapters();
    const prompt = question(book, 'structure', 'include-toc');
    expect(applyAnswer(book, prompt, 'maybe')).toBe(book);
    const changed = { ...book, sections: book.sections.map(section => ({ ...section, title: `New ${section.title}` })) };
    expect(applyAnswer(changed, prompt, 'yes')).toBe(changed);
    expect(applyAnswer(book, prompt, ' YES ').answers['include-toc']).toBe('yes');
  });
});

describe('image source placement', () => {
  function placedImage(html: string): Project {
    const book = manuscript(html);
    book.sources.push({ id: 'image-source', name: 'Map.png', kind: 'image/png', bytes: 42, sectionIds: ['temporary-image-section'], warnings: [] });
    return book;
  }

  it('recognises a source-linked image moved into an existing manuscript chapter', () => {
    const book = freeze(placedImage('<p>Existing text.</p><img src="/api/assets/map" data-source-id="image-source">'));
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toEqual([]);
    expect(book.sources[1].sectionIds).toEqual(['temporary-image-section']);
    expect(book.sections[0].sourceId).toBe('src1');
    expect(deriveQuestions(book).filter(item => item.type === 'image-alt')).toHaveLength(1);
    expect(deriveQuestions(book).filter(item => item.type === 'image-credit')).toHaveLength(2);
  });

  it('recognises the exact source link with single quotes and uppercase HTML tags', () => {
    const book = placedImage("<IMG SRC='/api/assets/map' DATA-SOURCE-ID='image-source'>");
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toEqual([]);
  });

  it.each([
    '<img src="/api/assets/other" data-source-id="another-source">',
    '<img src="/api/assets/map">',
    '<img src="" data-source-id="image-source">',
    '<img data-source-id="image-source">',
    '<figure data-source-id="image-source"><img src="/api/assets/map"></figure>',
    '<!-- <img src="/api/assets/map" data-source-id="image-source"> -->',
    '<script><img src="/api/assets/map" data-source-id="image-source"></script>',
    '<code><img src="/api/assets/map" data-source-id="image-source"></code>',
  ])('does not infer retained content from unrelated or absent images: %s', html => {
    const book = placedImage(html);
    const prompts = deriveQuestions(book).filter(item => item.type === 'import');
    expect(prompts).toHaveLength(1);
    expect(prompts[0].detail).toContain('image imported from this file is no longer in your book');
  });

  it('does not treat section provenance alone as proof an image is retained', () => {
    const book = placedImage('<p>Image has been removed.</p>');
    book.sections[0].sourceId = 'image-source';
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toHaveLength(1);
  });

  it('retains genuine source warnings even when the image is placed', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source">');
    book.sources[1].warnings = ['Image resolution needs review.'];
    const prompts = deriveQuestions(book).filter(item => item.type === 'import');
    expect(prompts).toHaveLength(1);
    expect(prompts[0].detail).toBe('Image resolution needs review.');
  });

  it.each([
    'Image imported with empty alternative text; supply appropriate description or confirm decorative.',
    'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.',
  ])('dismisses only the resolved known alt warning: %s', warning => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source" alt="A reading room">');
    book.sources[1].warnings = [warning, 'Image resolution needs review.'];
    const prompts = deriveQuestions(freeze(book)).filter(item => item.type === 'import');
    expect(prompts.map(prompt => prompt.detail)).toEqual(['Image resolution needs review.']);
    expect(book.sources[1].warnings).toEqual([warning, 'Image resolution needs review.']);
  });
  it.each(['presentation', 'none'])('accepts explicitly decorative images with role %s', role => {
    const book = placedImage(`<img src="/api/assets/map" data-source-id="image-source" alt="" role="${role}">`);
    book.sources[1].warnings = ['Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.'];
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toEqual([]);
  });
  it('keeps the alt warning until every current image linked to the source is described', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source" alt="Map"><img src="/api/assets/map" data-source-id="image-source" alt="">');
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).filter(item => item.type === 'import').map(item => item.detail)).toEqual([warning]);
    const updated = applyAnswer(book, question(book, 'image-alt'), 'decorative');
    expect(deriveQuestions(updated).filter(item => item.type === 'import')).toEqual([]);
    expect(updated.sources[1].warnings).toEqual([warning]);
  });
  it('does not resolve an alt warning using an unrelated image or no current images', () => {
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    for (const html of ['<p>Text only</p>', '<img src="/api/assets/other" data-source-id="other" alt="A room">']) {
      const book = placedImage(html);
      book.sources[1].warnings = [warning];
      expect(deriveQuestions(book).some(item => item.type === 'import' && item.detail === warning)).toBe(true);
    }
  });
  it('reopens the alt warning when an image description is removed', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source" alt="A room">');
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toEqual([]);
    const changed = { ...book, sections: [{ ...book.sections[0], html: book.sections[0].html.replace('alt="A room"', 'alt=""') }] };
    expect(deriveQuestions(changed).some(item => item.type === 'import' && item.detail === warning)).toBe(true);
  });
  it('keeps the known warning for whitespace-only alt text without a decorative decision', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source" alt="   ">');
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).some(item => item.type === 'import' && item.detail === warning)).toBe(true);
  });
  it.each(['alt="A reading room"', 'alt="" role="presentation"'])('uses updated image-source mappings without custom attributes: %s', description => {
    const book = placedImage(`<img src="/api/assets/map" ${description}>`);
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].sectionIds = ['s1'];
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(freeze(book)).filter(item => item.type === 'import')).toEqual([]);
    expect(book.sources[1].warnings).toEqual([warning]);
  });
  it.each([
    '<p>No images remain.</p>',
    '<img src="/api/assets/map" alt="">',
    '<img src="/api/assets/map" alt="A room"><img src="/api/assets/other" alt="">',
    '<img src="" alt="A room">',
    '<img src="/api/assets/map" data-source-id="another-source" alt="A room">',
  ])('retains mapped-source warnings when image descriptions are not established: %s', html => {
    const book = placedImage(html);
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].sectionIds = ['s1'];
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).some(item => item.type === 'import' && item.detail === warning)).toBe(true);
  });
  it('does not use incomplete mappings to dismiss an alt warning', () => {
    const book = placedImage('<img src="/api/assets/map" alt="A room">');
    const warning = 'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.';
    book.sources[1].sectionIds = ['s1', 'missing'];
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).some(item => item.type === 'import' && item.detail === warning)).toBe(true);
  });
  it('does not confuse a persisted defer key with an answer', () => {
    const book = placedImage('<img src="/api/assets/map" alt="">');
    const prompt = question(book, 'image-alt');
    book.answers[`deferred:${prompt.id}`] = 'later';
    expect(deriveQuestions(book).some(item => item.id === prompt.id)).toBe(true);
    const answered = applyAnswer(book, prompt, 'A reading room');
    expect(answered.answers[`deferred:${prompt.id}`]).toBe('later');
    expect(answered.answers[prompt.id]).toBe('A reading room');
  });
  it('does not suppress other alternative-text warnings based on their wording alone', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source" alt="A room">');
    const warning = 'Alternative text could not be verified against the original source.';
    book.sources[1].warnings = [warning];
    expect(deriveQuestions(book).filter(item => item.type === 'import').map(item => item.detail)).toEqual([warning]);
  });

  it('never uses a retained image to dismiss missing manuscript text', () => {
    const book = placedImage('<img src="/api/assets/map" data-source-id="image-source">');
    book.sources[1] = { ...book.sources[1], name: 'Chapter.docx', kind: 'docx' };
    const prompts = deriveQuestions(book).filter(item => item.type === 'import');
    expect(prompts).toHaveLength(1);
    expect(prompts[0].detail).toContain('its text needs restoring');
  });

  it('restores the warning when the placed image is removed', () => {
    const book = placedImage('<p>Text.</p><img src="/api/assets/map" data-source-id="image-source">');
    expect(deriveQuestions(book).filter(item => item.type === 'import')).toEqual([]);
    const edited = { ...book, sections: [{ ...book.sections[0], html: '<p>Text.</p>' }] };
    expect(deriveQuestions(edited).filter(item => item.type === 'import')).toHaveLength(1);
  });

  it('rejects an obsolete missing-image question after the image is placed', () => {
    const book = placedImage('<p>Text.</p>');
    const prompt = question(book, 'import');
    const edited = { ...book, sections: [{ ...book.sections[0], html: '<p>Text.</p><img src="/api/assets/map" data-source-id="image-source">' }] };
    expect(applyAnswer(edited, prompt, 'Restore it')).toBe(edited);
  });

  it('reopens an answered missing-image question when manuscript content changes', () => {
    const book = placedImage('<p>Text.</p>');
    const prompt = question(book, 'import');
    const answered = applyAnswer(book, prompt, 'Intentionally omitted for now.');
    const edited = { ...answered, sections: [{ ...answered.sections[0], html: '<p>Revised text.</p>' }] };
    expect(question(edited, 'import').id).not.toBe(prompt.id);
  });
});

describe('exact text edits and answer fingerprints', () => {
  it('gives repeated occurrences separate stable IDs and patches only the chosen one', () => {
    const book = freeze(manuscript('<p data-note="teh">teh <em>teh</em> teh had had</p>'));
    const prompts = deriveQuestions(book).filter(item => item.type === 'text');
    expect(prompts).toHaveLength(3);
    expect(new Set(prompts.map(item => item.id)).size).toBe(3);
    expect(deriveQuestions(JSON.parse(JSON.stringify(book)))).toEqual(deriveQuestions(book));
    const edited = applyAnswer(book, prompts[1], prompts[1].proposed!);
    expect(edited.sections[0].html).toBe('<p data-note="teh">teh <em>the</em> teh had had</p>');
    expect(edited.sections[0].id).toBe('s1');
    expect(edited.sections[0].sourceId).toBe('src1');
    expect(edited.sources).toBe(book.sources);
    expect(edited.editions).toBe(book.editions);
    expect(edited.messages).toBe(book.messages);
    expect(edited.revision).toBe(4);
    expect(edited.answers[prompts[1].id]).toBe('the');
    expect(deriveQuestions(edited).filter(item => item.type === 'text')).toHaveLength(2);
  });
  it('keeps an occurrence without blanket approval and reopens changed content', () => {
    const book = manuscript('<p>teh and teh</p>');
    const prompt = question(book, 'text');
    const kept = applyAnswer(book, prompt, 'keep');
    expect(kept.sections).toBe(book.sections);
    expect(kept.answers[prompt.id]).toBe('keep');
    expect(deriveQuestions(kept).filter(item => item.type === 'text')).toHaveLength(1);
    const changed = { ...kept, sections: [{ ...kept.sections[0], html: '<p>teh and teh again</p>' }] };
    expect(deriveQuestions(changed).filter(item => item.type === 'text')).toHaveLength(2);
    expect(applyAnswer(changed, prompt, 'the')).toBe(changed);
  });
  it('rejects blank, unknown, already answered and stale questions', () => {
    const book = manuscript('<p>teh</p>');
    const prompt = question(book, 'text');
    expect(applyAnswer(book, prompt, '  ')).toBe(book);
    expect(applyAnswer(book, { ...prompt, id: 'unknown' }, 'the')).toBe(book);
    const kept = applyAnswer(book, prompt, 'keep');
    expect(applyAnswer(kept, prompt, 'the')).toBe(kept);
    const edited = manuscript('<p>Editor supplied different prose.</p>');
    expect(applyAnswer(edited, prompt, 'the')).toBe(edited);
  });
  it('uses trusted freshly derived offsets rather than caller-supplied fields', () => {
    const book = manuscript('<p>teh and teh</p>');
    const prompt = question(book, 'text');
    const result = applyAnswer(book, { ...prompt, field: 'text:0:100', proposed: 'destroy', sectionId: 'other' }, 'accept');
    expect(result.sections[0].html).toBe('<p>the and teh</p>');
  });
  it('preserves replacement spacing and treats markup as literal text', () => {
    const book = manuscript('<p>teh</p>');
    const updated = applyAnswer(book, question(book, 'text'), ' <i>these & those</i> ');
    expect(updated.sections[0].html).toBe('<p> &lt;i&gt;these &amp; those&lt;/i&gt; </p>');
  });
  it('ignores attributes, comments, code, raw text and grammatical repeated words', () => {
    const book = manuscript('<p title="teh > teh">had had that that</p><!-- teh --><script>teh <img src=x></script><style>teh</style><pre>teh</pre><code>teh</code><textarea>teh</textarea>');
    expect(deriveQuestions(book)).toEqual([]);
  });
  it('retains case in a small spelling heuristic', () => {
    const prompts = deriveQuestions(manuscript('<p>Teh TEH recieve definately</p>')).filter(item => item.type === 'text');
    expect(prompts.map(item => item.proposed)).toEqual(['The', 'THE', 'receive', 'definitely']);
  });
  it('sets an ISO update time without mutating the original', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-09-22T02:03:04Z'));
      const book = freeze(project({ author: '' }));
      const updated = applyAnswer(book, question(book, 'metadata'), 'Writer');
      expect(updated.updatedAt).toBe('2026-09-22T02:03:04.000Z');
      expect(book.updatedAt).toBe('2026-09-21T00:00:00.000Z');
    } finally { vi.useRealTimers(); }
  });
});

describe('images', () => {
  it('asks about each actual image and edits only the selected attribute', () => {
    const book = manuscript('<p>Before <img id="plate-a" src="a>b.png" alt=""> after <img src=b.png></p>');
    const prompt = question(book, 'image-alt', 'image:1:alt');
    expect(prompt.choices).toBeUndefined();
    expect(question(book, 'image-credit', 'image:0:caption').choices).toBeUndefined();
    expect(deriveQuestions(book).filter(item => item.type === 'image-alt')).toHaveLength(2);
    expect(question(book, 'image-alt', 'image:0:alt').assetId).toBe('plate-a');
    expect(prompt.context).toBe('First Essay \u00b7 image 2');
    expect(prompt.context).not.toContain('b.png');
    const updated = applyAnswer(book, prompt, 'A "map" & route');
    expect(updated.sections[0].html).toBe('<p>Before <img id="plate-a" src="a>b.png" alt=""> after <img src=b.png alt="A &quot;map&quot; &amp; route"></p>');
  });
  it('recognises actual captions and rights statements', () => {
    const book = manuscript('<figure><img src="a" alt="Map"><figcaption>Map. Credit: Jane Smith.</figcaption></figure>');
    expect(deriveQuestions(book)).toEqual([]);
  });
  it('distinguishes caption text from a credit', () => {
    const book = manuscript('<figure><img src="a" alt="Map"><figcaption>A map.</figcaption></figure>');
    expect(deriveQuestions(book).map(item => item.field)).toEqual(['image:0:credit']);
    const updated = applyAnswer(book, question(book, 'image-credit'), 'Courtesy of the author');
    expect(updated.sections[0].html).toContain('data-credit="Courtesy of the author"');
    expect(updated.sections[0].html).toContain('<figcaption>A map.</figcaption>');
    expect(deriveQuestions(updated)).toEqual([]);
  });
  it('adds a caption within an existing figure without discarding editor markup', () => {
    const book = manuscript('<figure id="f"><img src="a" alt="Map"><figcaption><em></em></figcaption></figure><p>Editor text.</p>');
    const updated = applyAnswer(book, question(book, 'image-credit', 'image:0:caption'), 'Map <1900>');
    expect(updated.sections[0].html).toBe('<figure id="f"><img src="a" alt="Map"><figcaption><em></em>Map &lt;1900&gt;</figcaption></figure><p>Editor text.</p>');
  });
  it('stores inline-image captions without introducing invalid block nesting', () => {
    const book = manuscript('<p>Before<img src="a" />after</p>');
    const updated = applyAnswer(book, question(book, 'image-credit', 'image:0:caption'), 'A map');
    expect(updated.sections[0].html).toBe('<p>Before<img src="a"  data-caption="A map"/>after</p>');
    expect(deriveQuestions(updated).some(item => item.field === 'image:0:caption')).toBe(false);
  });
  it('records explicit decorative/no-caption decisions, not invented descriptions', () => {
    const book = manuscript('<img src="a">');
    const decorative = applyAnswer(book, question(book, 'image-alt'), 'decorative');
    expect(decorative.sections[0].html).toContain('alt="" role="presentation"');
    expect(deriveQuestions(decorative).some(item => item.type === 'image-alt')).toBe(false);
    const noCaption = applyAnswer(decorative, question(decorative, 'image-credit', 'image:0:caption'), 'none');
    expect(noCaption.sections).toBe(decorative.sections);
    expect(deriveQuestions(noCaption).map(item => item.field)).toEqual(['image:0:credit']);
  });
});

describe('glossaries, indexes and notes', () => {
  it('asks for glossary definitions only when the glossary is empty', () => {
    const book = manuscript('<p>&nbsp;</p>', { kind: 'glossary' });
    const updated = applyAnswer(book, question(book, 'glossary'), 'Lodge: a meeting place.\nArch: a curved structure.');
    expect(updated.sections[0].html).toBe('<p>&nbsp;</p><p>Lodge: a meeting place.</p><p>Arch: a curved structure.</p>');
    expect(deriveQuestions(updated).some(item => item.type === 'glossary')).toBe(false);
    expect(deriveQuestions(manuscript('<p>Existing definition.</p>', { kind: 'glossary' }))).toEqual([]);
  });
  it('does not overwrite glossary content added after a question was displayed', () => {
    const book = manuscript('', { kind: 'glossary' });
    const prompt = question(book, 'glossary');
    const edited = manuscript('<p>Editor definition.</p>', { kind: 'glossary' });
    expect(applyAnswer(edited, prompt, 'Other definition')).toBe(edited);
  });
  it('collects only supplied index terms and does not invent page references', () => {
    const book = manuscript('', { kind: 'index' });
    const updated = applyAnswer(book, question(book, 'index'), 'Architecture\nRitual');
    expect(updated.sections[0].html).toBe('<p>Architecture</p><p>Ritual</p>');
    expect(deriveQuestions(updated).some(item => item.type === 'index')).toBe(false);
  });
  it.each(['preserve', 'endnotes', 'Keep author numbering'])('records %s without replacing note content or links', answer => {
    const book = freeze(manuscript('<p id="fn1"><a href="#ref1">1</a> Exact note.</p>', { kind: 'notes' }));
    const prompt = question(book, 'notes');
    const updated = applyAnswer(book, prompt, answer);
    expect(updated.sections).toBe(book.sections);
    expect(updated.answers[prompt.id]).toBe(answer);
    expect(deriveQuestions(updated)).toEqual([]);
  });
  it('recognises inline note references in a chapter', () => {
    expect(question(manuscript('<p>Text<a role="doc-noteref" href="#n1">1</a></p>'), 'notes').sectionId).toBe('s1');
  });
  it('makes the unavailable endnotes conversion explicit', () => {
    const prompt = question(manuscript('<p>Exact note.</p>', { kind: 'notes' }), 'notes');
    expect(prompt.detail).toContain('Endnote conversion is not available yet');
    expect(prompt.choices?.find(choice => choice.value === 'endnotes')?.label).toBe('Request endnotes for later');
  });
});

describe('constrained offline guide', () => {
  it('renames a matching first h1 while retaining heading attributes and anchor markup', () => {
    const html = '<h1 id="opening" class="chapter"><a id="bookmark"></a><a href="#opening">First <em>Essay</em></a></h1><p>Body <a href="#note">1</a>.</p><h1>First Essay</h1>';
    const book = freeze(manuscript(html));
    const result = parseLocalInstruction(book, 'rename this chapter to "New & Revised"', 's1');
    expect(result.project!.sections[0]).toEqual({ ...book.sections[0], title: 'New & Revised', html: '<h1 id="opening" class="chapter"><a id="bookmark"></a><a href="#opening">New &amp; Revised<em></em></a></h1><p>Body <a href="#note">1</a>.</p><h1>First Essay</h1>' });
    expect(book.sections[0].html).toBe(html);
    expect(result.focusSectionId).toBe('s1');
    expect(result.project!.revision).toBe(book.revision + 1);
  });
  it('matches heading text split across formatting and containing HTML entities', () => {
    const book = freeze(manuscript('<h1 data-custom="keep">Fir<em>st</em> &amp; Sec&#111;nd</h1><p>Body.</p>', { title: 'First & Second' }));
    const result = parseLocalInstruction(book, 'rename chapter 1 to "A <New> Title"');
    expect(result.project!.sections[0].html).toBe('<h1 data-custom="keep">A &lt;New&gt; Title<em></em></h1><p>Body.</p>');
  });
  it('does not overwrite a nonmatching first h1 or a matching later h1', () => {
    const html = '<h1 id="other">Author-chosen Heading</h1><h1>First Essay</h1><p>Body.</p>';
    const book = manuscript(html);
    const result = parseLocalInstruction(book, 'rename this section to New Title', 's1');
    expect(result.project!.sections[0].title).toBe('New Title');
    expect(result.project!.sections[0].html).toBe(html);
  });
  it('preserves a matching h1 when the requested section title is unchanged', () => {
    const book = freeze(manuscript('<h1 id="title">First <em>Essay</em></h1>'));
    expect(parseLocalInstruction(book, 'rename chapter 1 to First Essay').project).toBe(book);
  });
  it('renames literal book and selected-section titles without rewriting prose', () => {
    const book = freeze(project());
    const renamedBook = parseLocalInstruction(book, 'rename book to "A New Title"');
    expect(renamedBook.project?.title).toBe('A New Title');
    expect(renamedBook.project?.sections).toBe(book.sections);
    const renamed = parseLocalInstruction(book, 'rename this chapter to "Early Work"', 's1');
    expect(renamed.project?.sections[0]).toEqual({ ...book.sections[0], title: 'Early Work' });
    expect(renamed.focusSectionId).toBe('s1');
  });
  it('navigates chapter numbers ignoring front matter and does not mutate the book', () => {
    const book = project();
    book.sections.unshift({ id: 'front', title: 'Dedication', kind: 'front', html: '' });
    const result = parseLocalInstruction(book, 'go to chapter 1');
    expect(result.focusSectionId).toBe('s1');
    expect(result.project).toBeUndefined();
    expect(parseLocalInstruction(book, 'open chapter 8').focusSectionId).toBeUndefined();
  });
  it('rejects ambiguous section titles and empty rename targets', () => {
    const book = project();
    book.sections.push({ ...book.sections[0], id: 's2' });
    expect(parseLocalInstruction(book, 'rename First Essay to New').project).toBeUndefined();
    expect(parseLocalInstruction(book, 'rename book to ""').project).toBeUndefined();
  });
  it.each([
    ['glossary', 'glossary'], ['appendix', 'appendix'], ['index', 'index'],
    ['dedication', 'front'], ['notes', 'notes'], ['about the author', 'back'],
  ])('adds an empty %s without generating prose', (name, kind) => {
    const book = freeze(project());
    const result = parseLocalInstruction(book, `add ${name}`);
    const added = result.project!.sections.find(section => section.id === result.focusSectionId)!;
    expect(added.kind).toBe(kind);
    expect(added.html).toBe('');
    expect(result.project!.sections.find(section => section.id === 's1')).toBe(book.sections[0]);
    expect(result.project!.revision).toBe(book.revision + 1);
    if (kind === 'front') expect(result.project!.sections[0].id).toBe(added.id);
  });
  it('retains literal supplied prose and never replaces an existing section', () => {
    const added = parseLocalInstruction(project(), 'add notes: A <B> & C.\nSecond line.');
    expect(added.project!.sections[1].html).toBe('<p>A &lt;B&gt; &amp; C.</p><p>Second line.</p>');
    const again = parseLocalInstruction(added.project!, 'add notes: Replacement');
    expect(again.project).toBeUndefined();
    expect(again.focusSectionId).toBe(added.focusSectionId);
  });
  it('bases guidance on current images, notes and editions without applying a request', () => {
    const book = manuscript('<p>Text</p><img src="a"><img src="b">');
    book.sections.push({ id: 'notes', title: 'Notes', kind: 'notes', html: '<p>A note.</p>' });
    const result = parseLocalInstruction(freeze(book), 'Make a colour KDP hardcover');
    expect(result.project).toBeUndefined();
    expect(result.reply).toContain('2 images');
    expect(result.reply).toContain('1 dedicated notes sections');
    expect(result.reply).toContain('local paperback 6x9 monochrome');
    expect(result.reply).toContain('No edition settings have been changed');
    expect(result.reply).toContain('not current platform-compliance checks');
  });
  it('does not recommend an empty manuscript as ready for production', () => {
    const result = parseLocalInstruction(project({ sections: [], sources: [], editions: [] }), 'Recommend a platform');
    expect(result.reply).toContain('not enough manuscript content');
    expect(result.project).toBeUndefined();
  });
  it('identifies itself as an offline non-AI guide and declines unsupported edits', () => {
    const book = freeze(project());
    const result = parseLocalInstruction(book, 'Rewrite everything and delete the notes');
    expect(result.reply).toMatch(/^Offline local guide:/);
    expect(result.reply).toContain('not an AI assistant');
    expect(result.project).toBeUndefined();
  });
});
