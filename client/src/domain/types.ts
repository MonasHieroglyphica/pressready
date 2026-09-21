/** JSON-only contract shared by the editor, importers and build service. */
export type SectionKind = 'chapter' | 'front' | 'back' | 'glossary' | 'index' | 'notes' | 'appendix';
export type Platform = 'kdp' | 'ingram' | 'local';
export type EditionFormat = 'paperback' | 'hardcover' | 'ebook';
export type TrimSize = '6x9' | '5x8' | '7x10' | '8.5x11';

export interface Section {
  id: string;
  title: string;
  kind: SectionKind;
  html: string;
  sourceId?: string;
}
export interface Source {
  id: string;
  name: string;
  /** Import format or MIME type, retained verbatim from the importer. */
  kind: string;
  bytes: number;
  sectionIds: string[];
  warnings: string[];
}
export interface Edition {
  id: string;
  platform: Platform;
  format: EditionFormat;
  size: TrimSize;
  color: boolean;
  isbn?: string;
}
export interface Message {
  role: 'user' | 'assistant';
  text: string;
}
export interface Project {
  id: string;
  title: string;
  author: string;
  /** Language tag; new projects default to en-AU. */
  language: string;
  revision: number;
  sections: Section[];
  sources: Source[];
  answers: Record<string, string>;
  editions: Edition[];
  messages: Message[];
  /** ISO 8601 timestamp. */
  updatedAt: string;
}
export type CheckLevel = 'pass' | 'warning' | 'error';
export interface BuildCheck {
  level: CheckLevel;
  message: string;
  details?: string;
}
export type BuildStatus = 'queued' | 'building' | 'needs-review' | 'ready' | 'failed';
export interface Build {
  id: string;
  revision: number;
  editionId: string;
  status: BuildStatus;
  checks: BuildCheck[];
  previewUrl: string | null;
  downloadUrl: string | null;
  approved: boolean;
}
export type QuestionType = 'metadata' | 'structure' | 'image-credit' | 'image-alt' | 'import' | 'text' | 'notes' | 'index' | 'glossary';
export interface QuestionChoice {
  label: string;
  value: string;
}
export interface Question {
  id: string;
  title: string;
  context: string;
  sectionId?: string;
  type: QuestionType;
  detail: string;
  choices?: QuestionChoice[];
  field?: string;
  assetId?: string;
  proposed?: string;
  original?: string;
}
export interface LocalInstructionResult {
  reply: string;
  project?: Project;
  focusSectionId?: string;
}
