import type { LocalInstructionResult, Project, Question, Section, SectionKind, Source } from './types';

interface Token { start: number; end: number; raw: string; name: string; closing: boolean }
interface TextRange { start: number; text: string }
interface Scan { tags: Token[]; text: TextRange[] }

// Lossless lexical scan, not a DOM or sanitiser. Edits use original offsets.
// Raw-text/code contents are deliberately excluded from proofreading.
function scan(html: string): Scan {
  const tags: Token[] = [];
  const text: TextRange[] = [];
  const pattern = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<\/?[a-z][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/gi;
  let cursor = 0;
  let blocked: string | undefined;
  for (const match of html.matchAll(pattern)) {
    const start = match.index!;
    if (!blocked && start > cursor) text.push({ start: cursor, text: html.slice(cursor, start) });
    const raw = match[0];
    const name = /^<\/?([a-z][\w:-]*)/i.exec(raw)?.[1].toLowerCase() ?? '';
    const closing = /^<\//.test(raw);
    if (!blocked && name) tags.push({ start, end: start + raw.length, raw, name, closing });
    if (blocked === name && closing) blocked = undefined;
    else if (!blocked && !closing && /^(script|style|pre|code|textarea|title)$/.test(name)) blocked = name;
    cursor = start + raw.length;
  }
  if (!blocked && cursor < html.length) text.push({ start: cursor, text: html.slice(cursor) });
  return { tags, text };
}

function attributes(tag: Token): Map<string, { value: string; start: number; end: number }> {
  const result = new Map<string, { value: string; start: number; end: number }>();
  const prefix = /^<\/?[\w:-]+/.exec(tag.raw)?.[0].length ?? 0;
  const pattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  const body = tag.raw.slice(prefix).replace(/\/?\s*>$/, '');
  for (const match of body.matchAll(pattern)) {
    result.set(match[1].toLowerCase(), {
      value: match[2] ?? match[3] ?? match[4] ?? '',
      start: prefix + match.index!, end: prefix + match.index! + match[0].length,
    });
  }
  return result;
}

function plain(html: string): string {
  return scan(html).text.map(range => range.text).join(' ').replace(/&(?:nbsp|#160|#x0*a0);/gi, ' ').trim();
}
function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function paragraphs(value: string): string {
  return value.split(/\r?\n/).map(line => `<p>${escapeHtml(line)}</p>`).join('');
}
function fingerprint(value: unknown): string {
  const input = JSON.stringify(value);
  let a = 2166136261;
  let b = 5381;
  for (let i = 0; i < input.length; i++) {
    a = Math.imul(a ^ input.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ input.charCodeAt(i);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
function makeQuestion(type: Question['type'], key: string, state: unknown, details: Omit<Question, 'id' | 'type'>): Question {
  return { id: `${type}:${encodeURIComponent(key)}:${fingerprint(state)}`, type, ...details };
}
function hasContent(html: string): boolean {
  return Boolean(plain(html)) || scan(html).tags.some(tag => /^(img|table|audio|video|svg|math)$/.test(tag.name));
}
function figureFor(tags: Token[], image: Token): { open: Token; close: Token; caption?: Token; captionClose?: Token } | undefined {
  const stack: Token[] = [];
  for (const tag of tags) {
    if (tag.start >= image.start) break;
    if (tag.name === 'figure') {
      if (tag.closing) stack.pop();
      else stack.push(tag);
    }
  }
  const open = stack.at(-1);
  if (!open) return undefined;
  let depth = 1;
  const close = tags.find(tag => {
    if (tag.start <= open.start || tag.name !== 'figure') return false;
    depth += tag.closing ? -1 : 1;
    return depth === 0;
  });
  if (!close) return undefined;
  const caption = tags.find(tag => tag.start >= open.end && tag.start < close.start && tag.name === 'figcaption' && !tag.closing);
  const captionClose = caption && tags.find(tag => tag.start >= caption.end && tag.start < close.start && tag.name === 'figcaption' && tag.closing);
  return { open, close, caption, captionClose };
}

const TYPOS: Record<string, string> = { teh: 'the', recieve: 'receive', seperate: 'separate', definately: 'definitely', occured: 'occurred' };

function isManuscriptSource(source: Source): boolean {
  return !/^image(?:\/|$)/i.test(source.kind)
    && !/^(?:png|jpe?g|gif|webp|svg|avif|bmp|tiff?|heic|ico)$/i.test(source.kind)
    && !/\.(?:png|jpe?g|gif|webp|svg|avif|bmp|tiff?|heic|ico)$/i.test(source.name);
}

const OPTIONAL_MATTER = ['title-page', 'copyright', 'about-author'];
const EMPTY_ALT_IMPORT_WARNINGS = new Set([
  'Image imported with empty alternative text; supply appropriate description or confirm decorative.',
  'Image imported with empty alternative text; supply an appropriate description or confirm it is decorative.',
]);

function hasImageDescription(attrs: ReturnType<typeof attributes>): boolean {
  return Boolean(attrs.get('alt')?.value.trim()) || (attrs.has('alt') && attrs.get('alt')?.value === '' && /^(presentation|none)$/.test(attrs.get('role')?.value ?? ''));
}

function newSectionId(project: Project, title: string): string {
  const base = `section-${fingerprint([project.id, title, project.revision])}`;
  let id = base;
  let suffix = 2;
  while (project.sections.some(section => section.id === id)) id = `${base}-${suffix++}`;
  return id;
}

/** Deterministic, content-derived review prompts. An answer is not a build approval. */
export function deriveQuestions(project: Project): Question[] {
  const questions: Question[] = [];
  for (const field of ['title', 'author'] as const) {
    const missing = !project[field].trim() || (field === 'title' && /^untitled(?: book| manuscript)?$/i.test(project.title.trim()));
    if (missing) questions.push(makeQuestion('metadata', field, project[field], {
      title: field === 'title' ? 'What is the book title?' : 'Whose name should appear as author?',
      context: project.title || 'Untitled manuscript', field,
      detail: field === 'title' ? 'What title should appear on your book?' : 'Enter the author name exactly as it should appear on your book.',
    }));
  }
  if (project.sections.some(section => hasContent(section.html))) {
    const matterState = [project.id, project.title, project.author];
    const front = project.sections.filter(section => section.kind === 'front');
    const hasTitlePage = front.some(section => /^title(?: page)?$/i.test(section.title.trim()));
    if (!hasTitlePage && project.title.trim() && !/^untitled(?: book| manuscript)?$/i.test(project.title.trim())) questions.push(makeQuestion('structure', 'title-page', matterState, {
      title: 'Would you like a title page?', context: 'Opening pages', field: 'title-page',
      detail: 'A title page is optional. Create one using your book title and author name, or skip it.',
      choices: [{ label: 'Create title page', value: 'create' }, { label: 'Skip', value: 'skip' }],
    }));
    const hasCopyright = front.some(section => /\b(?:copyright|imprint|publication details|rights)\b/i.test(section.title)
      || /(?:\bcopyright\b|\u00a9|&copy;|&#169;|&#x0*a9;)/i.test(plain(section.html)));
    if (!hasCopyright) questions.push(makeQuestion('structure', 'copyright', matterState, {
      title: 'Would you like to include copyright or imprint details?', context: 'Publication details', field: 'copyright',
      detail: 'These details are optional. Enter only the rights, licence or imprint wording you want printed, or enter "skip". No ownership, date or legal statement will be assumed.',
    }));
    const hasBiography = project.sections.some(section => /^(?:about (?:the )?author|author bio(?:graphy)?|biography)$/i.test(section.title.trim()));
    if (!hasBiography) questions.push(makeQuestion('structure', 'about-author', matterState, {
      title: 'Would you like an about the author section?', context: 'Closing pages', field: 'about-author',
      detail: 'This section is optional. Enter the biography you want readers to see, or enter "skip". Only your supplied text will be added.',
    }));
  }
  const chapters = project.sections.filter(section => section.kind === 'chapter');
  if (chapters.length > 1 && project.sections.some(section => hasContent(section.html))
    && !['yes', 'no'].includes(project.answers['include-toc'])) questions.push(makeQuestion('structure', 'include-toc', chapters.map(section => [section.id, section.title]), {
    title: 'Would you like a contents page?', context: `${chapters.length} chapters`, field: 'include-toc',
    detail: 'A contents page is optional for printed editions. Chapter names and page numbers will be added when the print edition is prepared. Ebooks will still have their usual navigation.',
    choices: [{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }],
  }));
  const manuscriptSources = project.sources.filter(isManuscriptSource);
  if (manuscriptSources.length > 1) questions.push(makeQuestion('structure', 'source-grouping', [manuscriptSources, project.sections.map(({ id, title, kind, sourceId }) => ({ id, title, kind, sourceId }))], {
    title: 'How do these source files belong together?',
    context: `${manuscriptSources.length} manuscript files`,
    detail: 'Describe whether these are separate works, successive chapters or alternative drafts, and the intended order. This records your plan without merging, deleting or reordering text.',
    field: 'source-grouping',
  }));
  const importQuestion = (key: string, state: unknown, context: string, detail: string, sectionId?: string) => {
    questions.push(makeQuestion('import', key, state, { title: 'Review the source import', context, detail, sectionId }));
  };
  if (project.sections.length && !project.sources.length) importQuestion('no-sources', project.sections, 'No source files are recorded.', 'Confirm whether this manuscript was written in the editor or whether a source file is missing. An answer does not recover missing content.');
  // Image placement can remove the temporary import section without losing the image.
  // Only an explicit source link on an actual image proves that it is still present.
  const placedImageSourceIds = new Set<string>();
  const sourceImageDescriptions = new Map<string, boolean[]>();
  const sectionImages = new Map<string, ReturnType<typeof attributes>[]>();
  for (const section of project.sections) {
    const images: ReturnType<typeof attributes>[] = [];
    sectionImages.set(section.id, images);
    for (const tag of scan(section.html).tags) {
      if (tag.name !== 'img' || tag.closing) continue;
      const attrs = attributes(tag);
      images.push(attrs);
      const sourceId = attrs.get('data-source-id')?.value;
      if (sourceId && attrs.get('src')?.value.trim()) placedImageSourceIds.add(sourceId);
      if (sourceId) {
        const descriptions = sourceImageDescriptions.get(sourceId) ?? [];
        descriptions.push(hasImageDescription(attrs));
        sourceImageDescriptions.set(sourceId, descriptions);
      }
    }
  }
  for (const source of project.sources) {
    const imageSource = !isManuscriptSource(source);
    let descriptions = sourceImageDescriptions.get(source.id);
    // Saved HTML may omit source attributes. Updated section mappings are the fallback;
    // require every candidate image to be described, rather than guessing which it is.
    if (!descriptions && imageSource && source.sectionIds.length
      && source.sectionIds.every(id => sectionImages.has(id))) {
      descriptions = source.sectionIds.flatMap(id => sectionImages.get(id)!)
        .filter(attrs => !attrs.get('data-source-id')?.value || attrs.get('data-source-id')?.value === source.id)
        .map(attrs => Boolean(attrs.get('src')?.value.trim()) && hasImageDescription(attrs));
    }
    source.warnings.forEach((warning, index) => {
      const knownAltWarning = EMPTY_ALT_IMPORT_WARNINGS.has(warning);
      if (knownAltWarning && descriptions?.length && descriptions.every(Boolean)) return;
      const state = knownAltWarning ? [source, warning, project.sections.map(section => [section.id, section.html])] : [source, warning];
      importQuestion(`${source.id}:warning:${index}`, state, source.name, warning);
    });
    if (isManuscriptSource(source) && !source.sectionIds.length) importQuestion(`${source.id}:empty`, source, source.name, 'No text from this file appears in your book. Is it intentionally unused, or does it need importing again?');
    const imagePlaced = imageSource && placedImageSourceIds.has(source.id);
    for (const id of source.sectionIds) {
      if (!project.sections.some(section => section.id === id) && !imagePlaced) importQuestion(
        `${source.id}:missing:${id}`,
        imageSource ? [source, project.sections.map(section => [section.id, section.html])] : source,
        source.name,
        imageSource ? 'The image imported from this file is no longer in your book. Please check whether it needs restoring.' : 'A section previously imported from this file is missing. Please check whether its text needs restoring.',
      );
    }
  }
  for (const section of project.sections) {
    const state = [section.title, section.kind, section.html];
    if (section.sourceId && !project.sources.some(source => source.id === section.sourceId)) importQuestion(`${section.id}:source`, [section.sourceId, state], section.title, 'This section refers to a source that is no longer recorded. Confirm its origin or restore the source.', section.id);
    const parsed = scan(section.html);
    const images = parsed.tags.filter(tag => tag.name === 'img' && !tag.closing);
    for (const [index, image] of images.entries()) {
      const attrs = attributes(image);
      const assetId = attrs.get('data-asset-id')?.value || attrs.get('id')?.value || `${section.id}:image:${index}`;
      const context = `${section.title} \u00b7 image ${index + 1}`;
      const figure = figureFor(parsed.tags, image);
      const captionText = figure?.caption && figure.captionClose ? plain(section.html.slice(figure.caption.end, figure.captionClose.start)) : '';
      const base = { sectionId: section.id, assetId, context };
      if (!hasImageDescription(attrs)) questions.push(makeQuestion('image-alt', `${section.id}:${index}`, state, {
        ...base, title: 'How should this image be described?', field: `image:${index}:alt`,
        detail: 'Supply a concise description based on the actual image, or enter "decorative" to mark it explicitly as decorative.',
      }));
      if (!captionText && !attrs.get('data-caption')?.value.trim()) questions.push(makeQuestion('image-credit', `${section.id}:${index}:caption`, state, {
        ...base, title: 'What caption belongs to this image?', field: `image:${index}:caption`,
        detail: 'Supply the caption, or enter "none" if no caption is needed. Existing surrounding prose will be retained.',
      }));
      const figureAttrs = figure ? attributes(figure.open) : undefined;
      if (!attrs.get('data-credit')?.value.trim() && !figureAttrs?.get('data-credit')?.value.trim() && !/(?:\b(?:credit|courtesy|copyright|source|photo(?:graph)? by)\b|\u00a9|&copy;|&#169;|&#x0*a9;)/i.test(captionText)) questions.push(makeQuestion('image-credit', `${section.id}:${index}:credit`, state, {
        ...base, title: 'What is the image credit or rights statement?', field: `image:${index}:credit`,
        detail: 'Provide the creator, source or your own rights statement. This records your statement; it does not verify permission.',
      }));
    }
    for (const range of parsed.text) {
      // No repeated-word rule: constructions such as "had had" can be correct.
      for (const match of range.text.matchAll(/\b(teh|recieve|seperate|definately|occured)\b/gi)) {
        const start = range.start + match.index!;
        const original = match[0];
        let proposed = TYPOS[original.toLowerCase()];
        if (original === original.toUpperCase()) proposed = proposed.toUpperCase();
        else if (/^[A-Z]/.test(original)) proposed = proposed[0].toUpperCase() + proposed.slice(1);
        questions.push(makeQuestion('text', `${section.id}:${start}`, state, {
          title: `Did you mean "${proposed}"?`, sectionId: section.id, field: `text:${start}:${original.length}`,
          context: range.text.slice(Math.max(0, match.index! - 45), match.index! + original.length + 45),
          detail: 'This spelling may be a typo. Keep it or use the suggestion.',
          original, proposed, choices: [{ label: `Use ${proposed}`, value: proposed }, { label: 'Keep original', value: 'keep' }],
        }));
      }
    }
    if (section.kind === 'glossary' && !hasContent(section.html)) questions.push(makeQuestion('glossary', section.id, state, {
      title: 'Which terms and definitions belong in the glossary?', context: section.title, sectionId: section.id,
      detail: 'This glossary is empty. Supply the terms and definitions in your own wording; none will be invented.',
    }));
    if (section.kind === 'index' && !hasContent(section.html)) questions.push(makeQuestion('index', section.id, state, {
      title: 'Which terms should the index contain?', context: section.title, sectionId: section.id,
      detail: 'Supply your chosen index terms, one per line. Page references must wait for final pagination; this guide will not invent terms or page numbers.',
    }));
    const noteMarkup = parsed.tags.some(tag => {
      const attrs = attributes(tag);
      return /(?:footnote|endnote|noteref)/i.test([attrs.get('role')?.value, attrs.get('epub:type')?.value, attrs.get('class')?.value, attrs.get('id')?.value].join(' '));
    });
    if ((section.kind === 'notes' && hasContent(section.html)) || noteMarkup) questions.push(makeQuestion('notes', section.id, state, {
      title: 'How should these notes be presented?', context: section.title, sectionId: section.id, field: 'notes-presentation',
      detail: 'Your notes will stay as written. Endnote conversion is not available yet: you can record a request for later, but this will not move or renumber your notes.',
      choices: [{ label: 'Keep notes as written', value: 'preserve' }, { label: 'Request endnotes for later', value: 'endnotes' }],
    }));
  }
  return questions.filter(question => {
    if (OPTIONAL_MATTER.includes(question.field ?? '')) {
      // If an added page is later deleted, its earlier creation must not hide the offer.
      return project.answers[question.id]?.trim().toLowerCase() !== 'skip';
    }
    return !Object.prototype.hasOwnProperty.call(project.answers, question.id);
  });
}

function update(project: Project, patch: Partial<Project>): Project {
  return { ...project, ...patch, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}
function replaceRange(html: string, start: number, end: number, value: string): string {
  return html.slice(0, start) + value + html.slice(end);
}
function setAttribute(tag: Token, name: string, value: string): string {
  const existing = attributes(tag).get(name);
  const attribute = `${name}="${escapeHtml(value)}"`;
  if (existing) return replaceRange(tag.raw, existing.start, existing.end, attribute);
  const position = tag.raw.search(/\/?\s*>$/);
  return replaceRange(tag.raw, position, position, ` ${attribute}`);
}

/** Only a currently derived question can mutate content; stale/blank answers are no-ops. */
export function applyAnswer(project: Project, question: Question, answer: string): Project {
  if (!answer.trim()) return project;
  const current = deriveQuestions(project).find(candidate => candidate.id === question.id);
  if (!current) return project;
  const patch: Partial<Project> = { answers: { ...project.answers, [current.id]: answer } };
  if (current.field === 'include-toc') {
    const decision = answer.trim().toLowerCase();
    if (decision !== 'yes' && decision !== 'no') return project;
    patch.answers!['include-toc'] = decision;
  }
  if (OPTIONAL_MATTER.includes(current.field ?? '') && answer.trim().toLowerCase() !== 'skip') {
    const titlePage = current.field === 'title-page';
    if (titlePage && answer.trim().toLowerCase() !== 'create') return project;
    // Do not turn a placeholder or empty title into a new empty page.
    if (titlePage && (!project.title.trim() || /^untitled(?: book| manuscript)?$/i.test(project.title.trim()))) return project;
    const title = titlePage ? 'Title Page' : current.field === 'copyright' ? 'Copyright' : 'About the Author';
    const added: Section = {
      id: newSectionId(project, title), title, kind: current.field === 'about-author' ? 'back' : 'front',
      html: titlePage ? `<h1>${escapeHtml(project.title)}</h1>${project.author.trim() ? `<p>${escapeHtml(project.author)}</p>` : ''}` : paragraphs(answer),
    };
    const sections = [...project.sections];
    const firstBody = sections.findIndex(section => section.kind !== 'front');
    const insertion = titlePage ? 0 : added.kind === 'front' ? (firstBody < 0 ? sections.length : firstBody) : sections.length;
    sections.splice(insertion, 0, added);
    patch.sections = sections;
  }
  if (current.type === 'metadata' && (current.field === 'title' || current.field === 'author')) patch[current.field] = answer;
  const section = project.sections.find(candidate => candidate.id === current.sectionId);
  if (section) {
    let html = section.html;
    if (current.type === 'text' && answer !== 'keep') {
      const [, start, length] = current.field!.split(':').map(Number);
      const replacement = answer === 'accept' ? current.proposed! : answer;
      if (html.slice(start, start + length) !== current.original) return project;
      html = replaceRange(html, start, start + length, escapeHtml(replacement));
    } else if ((current.type === 'glossary' || current.type === 'index') && !hasContent(html)) {
      html += paragraphs(answer);
    } else if (current.field?.startsWith('image:')) {
      const [, index, field] = current.field.split(':');
      const parsed = scan(html);
      const image = parsed.tags.filter(tag => tag.name === 'img' && !tag.closing)[Number(index)];
      if (!image) return project;
      if (field === 'alt') {
        let raw = setAttribute(image, 'alt', answer === 'decorative' ? '' : answer);
        if (answer === 'decorative') raw = setAttribute({ ...image, raw }, 'role', 'presentation');
        else if (/^(presentation|none)$/.test(attributes(image).get('role')?.value ?? '')) raw = setAttribute({ ...image, raw }, 'role', 'img');
        html = replaceRange(html, image.start, image.end, raw);
      } else if (field === 'credit') {
        html = replaceRange(html, image.start, image.end, setAttribute(image, 'data-credit', answer));
      } else if (field === 'caption' && answer !== 'none') {
        const figure = figureFor(parsed.tags, image);
        const caption = `<figcaption>${escapeHtml(answer)}</figcaption>`;
        if (figure?.captionClose) html = replaceRange(html, figure.captionClose.start, figure.captionClose.start, escapeHtml(answer));
        else if (figure) html = replaceRange(html, figure.close.start, figure.close.start, caption);
        // Inline images may be inside paragraphs: never insert a block figure there.
        else html = replaceRange(html, image.start, image.end, setAttribute(image, 'data-caption', answer));
      }
    }
    if (html !== section.html) patch.sections = project.sections.map(candidate => candidate.id === section.id ? { ...candidate, html } : candidate);
  }
  return update(project, patch);
}

function unquote(value: string): string {
  const trimmed = value.trim();
  return /^("[\s\S]*"|'[\s\S]*')$/.test(trimmed) ? trimmed.slice(1, -1) : trimmed;
}
function findSection(project: Project, target: string, selectedSectionId?: string): Section | undefined {
  const value = unquote(target).toLowerCase();
  if (/^(?:this|selected)(?: section| chapter)?$/.test(value)) return project.sections.find(section => section.id === selectedSectionId);
  const number = /^chapter\s+(\d+)$/.exec(value);
  if (number) return project.sections.filter(section => section.kind === 'chapter')[Number(number[1]) - 1];
  const matches = project.sections.filter(section => section.title.toLowerCase() === value || section.id.toLowerCase() === value);
  return matches.length === 1 ? matches[0] : undefined;
}

function headingText(value: string): string {
  const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '\u2013', mdash: '\u2014', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d' };
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (original, entity: string) => {
    if (!entity.startsWith('#')) return entities[entity] ?? original;
    const hexadecimal = /^#x/i.test(entity);
    const point = Number.parseInt(entity.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : original;
  }).replace(/\s+/g, ' ').trim();
}

function renameSection(section: Section, title: string): Section {
  const parsed = scan(section.html);
  const open = parsed.tags.find(tag => tag.name === 'h1' && !tag.closing);
  const close = open && parsed.tags.find(tag => tag.name === 'h1' && tag.closing && tag.start >= open.end);
  if (!open || !close) return { ...section, title };
  const ranges = parsed.text.filter(range => range.start >= open.end && range.start < close.start);
  const visible = ranges.map(range => range.text).join('');
  if (headingText(visible) !== section.title.replace(/\s+/g, ' ').trim()) return { ...section, title };
  const firstText = ranges.findIndex(range => headingText(range.text).length > 0);
  if (firstText < 0) return { ...section, title };
  let html = section.html;
  // Replace text only, backwards to retain original offsets and every heading/anchor tag.
  for (let index = ranges.length - 1; index >= 0; index--) {
    const range = ranges[index];
    html = replaceRange(html, range.start, range.start + range.text.length, index === firstText ? escapeHtml(title) : '');
  }
  return { ...section, title, html };
}

function advice(project: Project): string {
  const images = project.sections.reduce((sum, section) => sum + scan(section.html).tags.filter(tag => tag.name === 'img').length, 0);
  const notes = project.sections.filter(section => section.kind === 'notes').length;
  const words = project.sections.reduce((sum, section) => sum + (plain(section.html).match(/\S+/g)?.length ?? 0), 0);
  const existing = project.editions.length ? ` Existing editions: ${project.editions.map(edition => `${edition.platform} ${edition.format} ${edition.size}${edition.color ? ' colour' : ' monochrome'}`).join(', ')}.` : ' No editions are configured.';
  if (!project.sections.length || (!words && !images)) return `There is not enough manuscript content to recommend a format yet.${existing} Add the text or images and specify the intended readership and distribution.`;
  return `The current manuscript has ${project.sections.length} sections, approximately ${words} words, ${images} images and ${notes} dedicated notes sections.${existing} ${images ? 'Because it contains images, begin with a local proof to inspect captions, credits and layout; image count alone cannot determine colour or trim size.' : 'The text-led manuscript is a candidate for a reflowable ebook and a print proof; the final choice depends on its layout and readership.'} KDP is a route to consider for Amazon readers; IngramSpark is a route to consider for wider print distribution. Local output is appropriate for private review or direct circulation. ${notes ? 'Review note links and placement in each format. ' : ''}These are provisional local suggestions, not current platform-compliance checks. Confirm the platform, format, size and colour before adding an edition.`;
}

/** A constrained offline command guide, not an AI service. No edition is silently added. */
export function parseLocalInstruction(project: Project, message: string, selectedSectionId?: string): LocalInstructionResult {
  const input = message.trim();
  const reply = (text: string, extra: Omit<LocalInstructionResult, 'reply'> = {}): LocalInstructionResult => ({ reply: `Offline local guide: ${text}`, ...extra });
  const renameBook = /^(?:rename (?:the )?(?:book|project)|(?:set|change) (?:the )?(?:book )?title)\s+to\s+([\s\S]+)$/i.exec(input);
  if (renameBook) {
    const title = unquote(renameBook[1]);
    if (!title.trim()) return reply('The title must contain text. Nothing was changed.');
    return reply(`The book title is now "${title}".`, { project: title === project.title ? project : update(project, { title }) });
  }
  const rename = /^rename\s+(.+?)\s+to\s+([\s\S]+)$/i.exec(input);
  if (rename) {
    const section = findSection(project, rename[1], selectedSectionId);
    const title = unquote(rename[2]);
    if (!section || !title.trim()) return reply('Name one existing section unambiguously, or select it and use "rename this section to ...". Nothing was changed.');
    return reply(`The section is now "${title}". A matching opening heading has the same title; the remaining text is unchanged.`, {
      project: title === section.title ? project : update(project, { sections: project.sections.map(candidate => candidate.id === section.id ? renameSection(candidate, title) : candidate) }),
      focusSectionId: section.id,
    });
  }
  const navigate = /^(?:go to|navigate to|open|show)\s+(.+)$/i.exec(input);
  if (navigate) {
    const section = findSection(project, navigate[1], selectedSectionId);
    return section ? reply(`Opening "${section.title}".`, { focusSectionId: section.id }) : reply('I could not identify a unique section. Use its exact title or a chapter number.');
  }
  const add = /^add\s+(?:(?:a|an|the)\s+)?(glossary|appendix|index|dedication|notes|about (?:the )?author)(?:\s*:\s*([\s\S]+))?$/i.exec(input);
  if (add) {
    const name = add[1].toLowerCase().replace('about the author', 'about author');
    const definitions: Record<string, { kind: SectionKind; title: string }> = {
      glossary: { kind: 'glossary', title: 'Glossary' }, appendix: { kind: 'appendix', title: 'Appendix' },
      index: { kind: 'index', title: 'Index' }, dedication: { kind: 'front', title: 'Dedication' },
      notes: { kind: 'notes', title: 'Notes' }, 'about author': { kind: 'back', title: 'About the Author' },
    };
    const definition = definitions[name];
    const existing = project.sections.find(section => section.kind === definition.kind && section.title === definition.title);
    if (existing) return reply(`"${existing.title}" already exists. Its text has been retained; use the editor to add or revise content.`, { focusSectionId: existing.id });
    const id = newSectionId(project, definition.title);
    const section: Section = { id, ...definition, html: add[2] ? paragraphs(add[2]) : '' };
    const sections = [...project.sections];
    const chapterIndex = sections.findIndex(candidate => candidate.kind === 'chapter');
    sections.splice(definition.kind === 'front' && chapterIndex >= 0 ? chapterIndex : sections.length, 0, section);
    return reply(`Added "${section.title}"${add[2] ? ' with your supplied text' : ' as an empty section for your text'}. No prose, definitions or index terms were invented.`, {
      project: update(project, { sections }), focusSectionId: id,
    });
  }
  if (/\b(?:platform|recommend|publishing|publish|edition|paperback|hardback|hardcover|ebook|kindle|kdp|ingram(?:spark)?|local pdf)\b/i.test(input)) {
    return reply(`${advice(project)} No edition settings have been changed.`);
  }
  return reply('I am a constrained, rule-based guide, not an AI assistant. I can rename a book or section, add named front/back matter with literal text after a colon, open an existing chapter, and offer provisional edition guidance. I cannot interpret this request safely; no content was changed.');
}
