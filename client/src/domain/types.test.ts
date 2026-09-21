// @vitest-environment node
import { expect, expectTypeOf, it } from 'vitest';
import type { Build, BuildCheck, CheckLevel, Edition, Project, Question, SectionKind } from './types';

it('defines the JSON-only project and build contract', () => {
  const book: Project = {
    id: 'book', title: 'Title', author: 'Author', language: 'en-AU', revision: 1,
    sections: [{ id: 'chapter', title: 'Chapter', kind: 'chapter', html: '<p>Text</p>', sourceId: 'source' }],
    sources: [{ id: 'source', name: 'source.docx', kind: 'docx', bytes: 123, sectionIds: ['chapter'], warnings: [] }],
    answers: { decision: 'literal answer' },
    editions: [{ id: 'edition', platform: 'kdp', format: 'paperback', size: '6x9', color: false, isbn: 'example' }],
    messages: [{ role: 'user', text: 'Hello' }, { role: 'assistant', text: 'Offline local guide.' }],
    updatedAt: '2026-09-21T00:00:00.000Z',
  };
  const build: Build = {
    id: 'build', revision: book.revision, editionId: 'edition', status: 'ready',
    checks: [{ level: 'pass', message: 'Internal check passed; not external certification.' }],
    previewUrl: '/proof', downloadUrl: '/download', approved: false,
  };
  expect(JSON.parse(JSON.stringify(book))).toEqual(book);
  expect(JSON.parse(JSON.stringify(build))).toEqual(build);
  expect(build.approved).toBe(false);
  const incomplete: Build = { ...build, status: 'needs-review', previewUrl: null, downloadUrl: null };
  expect(JSON.parse(JSON.stringify(incomplete))).toEqual(incomplete);
  expectTypeOf<Project['language']>().toEqualTypeOf<string>();
  for (const language of ['en-AU', 'en-GB', 'en-US', 'en']) {
    const localised: Project = { ...book, language };
    expect(JSON.parse(JSON.stringify(localised)).language).toBe(language);
  }
  expectTypeOf<SectionKind>().toEqualTypeOf<'chapter' | 'front' | 'back' | 'glossary' | 'index' | 'notes' | 'appendix'>();
  expectTypeOf<Edition['platform']>().toEqualTypeOf<'kdp' | 'ingram' | 'local'>();
  expectTypeOf<Edition['format']>().toEqualTypeOf<'paperback' | 'hardcover' | 'ebook'>();
  expectTypeOf<Edition['size']>().toEqualTypeOf<'6x9' | '5x8' | '7x10' | '8.5x11'>();
  expectTypeOf<CheckLevel>().toEqualTypeOf<'pass' | 'warning' | 'error'>();
  expectTypeOf<BuildCheck['details']>().toEqualTypeOf<string | undefined>();
  const detailedCheck: BuildCheck = { level: 'warning', message: 'Review the proof.', details: 'Technical report\nSecond line.' };
  expect(JSON.parse(JSON.stringify(detailedCheck))).toEqual(detailedCheck);
  expectTypeOf<Question['choices']>().toEqualTypeOf<{ label: string; value: string }[] | undefined>();
});
