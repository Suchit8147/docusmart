export type ToolCategory = 'organize' | 'convert' | 'compress' | 'security' | 'edit';

export interface ToolUploadConfig {
  acceptedExtensions: string[];
  acceptedMimeTypes: string[];
  acceptAttribute: string;
  formatLabel: string;
  allowMultiple: boolean;
  maxFileSizeMB: number;
}

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  route: string;
  popular?: boolean;
  implemented?: boolean;
  actionLabel: string;
  iconName:
    | 'Combine'
    | 'Scissors'
    | 'RotateCw'
    | 'LayoutGrid'
    | 'Image'
    | 'Stamp'
    | 'Hash'
    | 'Minimize2'
    | 'FileText'
    | 'FileUp'
    | 'Lock'
    | 'Unlock'
    | 'ScanText'
    | 'FileOutput'
    | 'FileMinus'
    | 'PenTool';
  upload: ToolUploadConfig;
}

const PDF_SINGLE_UPLOAD: ToolUploadConfig = {
  acceptedExtensions: ['.pdf'],
  acceptedMimeTypes: ['application/pdf'],
  acceptAttribute: '.pdf,application/pdf',
  formatLabel: 'PDF (.pdf)',
  allowMultiple: false,
  maxFileSizeMB: 50,
};

const PDF_MULTI_UPLOAD: ToolUploadConfig = {
  acceptedExtensions: ['.pdf'],
  acceptedMimeTypes: ['application/pdf'],
  acceptAttribute: '.pdf,application/pdf',
  formatLabel: 'PDF (.pdf)',
  allowMultiple: true,
  maxFileSizeMB: 50,
};

const WORD_SINGLE_UPLOAD: ToolUploadConfig = {
  acceptedExtensions: ['.docx'],
  acceptedMimeTypes: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  acceptAttribute:
    '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  formatLabel: 'Word (.docx)',
  allowMultiple: false,
  maxFileSizeMB: 25,
};

const IMAGE_MULTI_UPLOAD: ToolUploadConfig = {
  acceptedExtensions: ['.jpg', '.jpeg', '.png'],
  acceptedMimeTypes: ['image/jpeg', 'image/png'],
  acceptAttribute: '.jpg,.jpeg,.png,image/jpeg,image/png',
  formatLabel: 'JPG, PNG (.jpg, .jpeg, .png)',
  allowMultiple: true,
  maxFileSizeMB: 25,
};

export const TOOL_CATEGORIES: { id: ToolCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'organize', label: 'Organize' },
  { id: 'convert', label: 'Convert' },
  { id: 'compress', label: 'Compress' },
  { id: 'security', label: 'Security' },
  { id: 'edit', label: 'Edit' },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    description: 'Reduce PDF file size while keeping documents clear and easy to share.',
    category: 'compress',
    route: '/compress-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Compress PDF',
    iconName: 'Minimize2',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    description: 'Combine multiple PDF documents into a single, neatly ordered file.',
    category: 'organize',
    route: '/merge-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Merge PDFs',
    iconName: 'Combine',
    upload: PDF_MULTI_UPLOAD,
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    description: 'Separate a PDF into individual pages or custom page ranges.',
    category: 'organize',
    route: '/split-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Split PDF',
    iconName: 'Scissors',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    description: 'Convert PDF documents into editable Word (.docx) files.',
    category: 'convert',
    route: '/pdf-to-word',
    popular: true,
    implemented: true,
    actionLabel: 'Convert to Word',
    iconName: 'FileText',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'word-to-pdf',
    name: 'Word to PDF',
    description: 'Turn Word (.docx) documents into clean, universally compatible PDF files.',
    category: 'convert',
    route: '/word-to-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Convert to PDF',
    iconName: 'FileUp',
    upload: WORD_SINGLE_UPLOAD,
  },
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    description: 'Convert JPG and PNG images into a single PDF document.',
    category: 'convert',
    route: '/image-to-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Convert Images to PDF',
    iconName: 'Image',
    upload: IMAGE_MULTI_UPLOAD,
  },
  {
    id: 'organize-pdf',
    name: 'Organize PDF',
    description: 'Reorder, arrange, and structure PDF pages visually in one view.',
    category: 'organize',
    route: '/organize-pdf',
    popular: true,
    implemented: true,
    actionLabel: 'Save Organized PDF',
    iconName: 'LayoutGrid',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate PDF',
    description: 'Rotate individual pages or an entire document 90°, 180°, or 270°.',
    category: 'edit',
    route: '/rotate-pdf',
    implemented: true,
    actionLabel: 'Rotate PDF',
    iconName: 'RotateCw',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    description: 'Add password protection and access restrictions to sensitive PDFs.',
    category: 'security',
    route: '/protect-pdf',
    popular: true,
    actionLabel: 'Protect PDF',
    iconName: 'Lock',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'unlock-pdf',
    name: 'Unlock PDF',
    description: 'Remove password restrictions from authorized PDF documents.',
    category: 'security',
    route: '/unlock-pdf',
    actionLabel: 'Unlock PDF',
    iconName: 'Unlock',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'watermark-pdf',
    name: 'Add Watermark',
    description: 'Stamp customizable text watermarks across every page of your PDF.',
    category: 'edit',
    route: '/watermark-pdf',
    implemented: true,
    actionLabel: 'Add Watermark',
    iconName: 'Stamp',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'add-page-numbers',
    name: 'Add Page Numbers',
    description: 'Insert clean, customizable page numbering to headers or footers.',
    category: 'edit',
    route: '/add-page-numbers',
    implemented: true,
    actionLabel: 'Add Page Numbers',
    iconName: 'Hash',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'pdf-editor',
    name: 'PDF Editor',
    description: 'Add text, highlights, rectangles, and images onto PDF pages.',
    category: 'edit',
    route: '/pdf-editor',
    implemented: true,
    actionLabel: 'Save Edited PDF',
    iconName: 'PenTool',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'pdf-ocr',
    name: 'PDF OCR',
    description: 'Recognize text in scanned PDFs to make them searchable and selectable.',
    category: 'convert',
    route: '/pdf-ocr',
    implemented: true,
    actionLabel: 'Run OCR',
    iconName: 'ScanText',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'extract-pdf-pages',
    name: 'Extract PDF Pages',
    description: 'Pull selected pages out of a PDF into a separate document.',
    category: 'organize',
    route: '/extract-pdf-pages',
    implemented: true,
    actionLabel: 'Extract Pages',
    iconName: 'FileOutput',
    upload: PDF_SINGLE_UPLOAD,
  },
  {
    id: 'remove-pdf-pages',
    name: 'Remove PDF Pages',
    description: 'Delete unwanted pages from your PDF document cleanly.',
    category: 'organize',
    route: '/remove-pdf-pages',
    implemented: true,
    actionLabel: 'Remove Pages',
    iconName: 'FileMinus',
    upload: PDF_SINGLE_UPLOAD,
  },
];

export const POPULAR_TOOLS = TOOLS.filter((tool) => tool.popular);

export function getToolByRoute(pathname: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.route === pathname);
}
