export type EditorToolId =
  | 'select'
  | 'edit-text'
  | 'add-text'
  | 'image'
  | 'highlight'
  | 'underline'
  | 'strikethrough'
  | 'freehand'
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'whiteout';

export type EditorFontFamily = 'Helvetica' | 'Times New Roman' | 'Courier New';
export type EditorTextAlign = 'left' | 'center' | 'right';

export interface ExtractedTextBlock {
  id: string;
  pageNumber: number;
  originalText: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: EditorFontFamily;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  colorHex: string;
  alignment: EditorTextAlign;
  edited: boolean;
}

export interface AddedTextElement {
  id: string;
  kind: 'text';
  pageNumber: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: EditorFontFamily;
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  colorHex: string;
  alignment: EditorTextAlign;
}

export interface AddedImageElement {
  id: string;
  kind: 'image';
  pageNumber: number;
  file: File;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AnnotationShapeKind =
  | 'highlight'
  | 'underline'
  | 'strikethrough'
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'whiteout';

export interface ShapeAnnotationElement {
  id: string;
  kind: AnnotationShapeKind;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  colorHex: string;
  opacity: number;
  strokeWidth: number;
}

export interface FreehandAnnotationElement {
  id: string;
  kind: 'freehand';
  pageNumber: number;
  points: { x: number; y: number }[];
  colorHex: string;
  strokeWidth: number;
}

export type EditorOverlayElement =
  | AddedTextElement
  | AddedImageElement
  | ShapeAnnotationElement
  | FreehandAnnotationElement;

export interface EditorDocumentSnapshot {
  textBlocks: ExtractedTextBlock[];
  elements: EditorOverlayElement[];
  pageOrder: number[]; // 1-based original page numbers in current document order
}

export interface PageMeta {
  pageNumber: number; // 1-based original page number
  widthPt: number;
  heightPt: number;
  thumbnailUrl?: string;
}

export type SelectionTarget =
  | { type: 'text-block'; id: string }
  | { type: 'element'; id: string }
  | null;
