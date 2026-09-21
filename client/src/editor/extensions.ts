import { Extension, Mark, Node, getSchema, mergeAttributes } from '@tiptap/core';
import { DOMParser, DOMSerializer } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableKit } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';

export const isPrivateAssetUrl = (value: unknown): value is string =>
  typeof value === 'string' && /^\/api\/assets\/[a-f0-9]{32}$/.test(value);

const inlineNode = (name: string, tag: string) => Node.create({
  name, inline: true, group: 'inline', content: 'inline*',
  parseHTML: () => [{ tag }], renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
});
const blockNode = (name: string, tag: string, content = 'block+') => Node.create({
  name, group: 'block', content, defining: true,
  parseHTML: () => [{ tag }], renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
});
const semanticMark = (name: string, tag: string) => Mark.create({
  name, excludes: '', priority: 1100,
  parseHTML: () => [{ tag }], renderHTML: ({ HTMLAttributes }) => [tag, HTMLAttributes, 0],
});
const semanticNodes = [
  inlineNode('superscript', 'sup'), inlineNode('subscript', 'sub'),
  blockNode('division', 'div'), blockNode('section', 'section'),
  blockNode('definitionList', 'dl', '(definitionTerm | definitionDescription)+'),
  blockNode('definitionTerm', 'dt', 'inline*'), blockNode('definitionDescription', 'dd'),
  blockNode('figure', 'figure', '(block | figcaption)+'),
  Node.create({ name: 'figcaption', content: 'inline*', parseHTML: () => [{ tag: 'figcaption' }], renderHTML: ({ HTMLAttributes }) => ['figcaption', HTMLAttributes, 0] }),
  Node.create({ name: 'tableCaption', content: 'inline*', parseHTML: () => [{ tag: 'caption' }], renderHTML: ({ HTMLAttributes }) => ['caption', HTMLAttributes, 0] }),
];
const semanticMarks = [semanticMark('span', 'span'), semanticMark('abbreviation', 'abbr'),
  semanticMark('citation', 'cite'), semanticMark('quotation', 'q'), semanticMark('small', 'small'),
  semanticMark('insertion', 'ins'), semanticMark('deletion', 'del')];
const Anchor = Node.create({
  name: 'anchor', inline: true, group: 'inline', atom: true, priority: 1100,
  addAttributes: () => ({ href: { default: null, parseHTML: element => {
    const href = element.getAttribute('href');
    return href && /^(#|https?:\/\/|mailto:)/i.test(href) ? href : null;
  } } }),
  parseHTML: () => [{ tag: 'a[id]', getAttrs: element => element.textContent ? false : null }],
  renderHTML: ({ HTMLAttributes }) => ['a', HTMLAttributes],
});
const Identifiers = Extension.create({
  name: 'manuscriptAttributes',
  addGlobalAttributes() {
    return [{ types: ['paragraph', 'heading', 'image', 'link', 'anchor', 'bulletList', 'orderedList', 'listItem',
      'blockquote', 'codeBlock', 'code', 'bold', 'italic', 'underline', 'strike', 'horizontalRule', 'hardBreak',
      'table', 'tableRow', 'tableCell', 'tableHeader', ...semanticNodes.map(node => node.name), ...semanticMarks.map(mark => mark.name)],
      attributes: Object.fromEntries(['id', 'title', 'lang', 'dir', 'role', 'data-credit', 'data-asset-id',
        'data-caption', 'data-source-id'].map(name => [name, { default: null }])),
    }, { types: ['tableHeader', 'tableCell'], attributes: { scope: { default: null } } },
    { types: ['orderedList'], attributes: { type: { default: null } } },
    { types: ['listItem'], attributes: { value: { default: null } } }];
  },
});
const PrivateImage = Image.extend({
  // Keep unavailable images and their metadata, but never render an untrusted source.
  parseHTML: () => [{ tag: 'img' }],
  renderHTML({ HTMLAttributes }) {
    const attributes = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
    if (!isPrivateAssetUrl(attributes.src)) delete attributes.src;
    return ['img', attributes];
  },
  addNodeView: () => null,
});
const ManuscriptTable = Table.extend({
  addAttributes() {
    return { ...this.parent?.(), caption: { default: null, rendered: false,
      parseHTML: element => {
        const caption = Array.from(element.children).find(child => child.tagName === 'CAPTION');
        if (!caption) return null;
        // Parse caption markup through the schema instead of re-injecting raw HTML.
        const wrapper = document.createElement('div');
        wrapper.append(caption.cloneNode(true));
        return DOMParser.fromSchema(captionSchema()).parseSlice(wrapper).content.firstChild?.toJSON() ?? null;
      },
    } };
  },
  parseHTML() {
    return [{ tag: 'table', contentElement: element => {
      const rows = element.cloneNode(true) as HTMLElement;
      Array.from(rows.children).filter(child => child.tagName === 'CAPTION').forEach(child => child.remove());
      return rows;
    } }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const caption = node.attrs.caption
      ? DOMSerializer.fromSchema(captionSchema()).serializeNode(captionSchema().nodeFromJSON(node.attrs.caption)) : null;
    // Rows stay direct model children for TipTap's table commands and span handling.
    return caption ? ['table', HTMLAttributes, caption, ['tbody', 0]] : ['table', HTMLAttributes, ['tbody', 0]];
  },
}).configure({ View: null });

// Attribute parsing runs while the main editor schema is still being constructed.
const captionSchema = () => getSchema([StarterKit, PrivateImage, ...semanticNodes, ...semanticMarks, Anchor, Identifiers]);

export const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, link: { openOnClick: false } }),
  TableKit.configure({ table: false }), ManuscriptTable, PrivateImage.configure({ allowBase64: false }),
  TextAlign.configure({ types: ['heading', 'paragraph', 'division', 'section', 'definitionTerm', 'definitionDescription', 'figcaption', 'tableCaption'], alignments: ['left', 'right', 'center', 'justify', 'start', 'end'] }),
  ...semanticNodes, ...semanticMarks, Anchor, Identifiers,
];
