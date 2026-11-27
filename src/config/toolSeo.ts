export interface ToolSeoContent {
  title: string;
  description: string;
  howItWorks: string;
  steps: string[];
  supportedFormats: string;
  limitations?: string;
  faqs: { question: string; answer: string }[];
  relatedToolIds: string[];
}

export const TOOL_SEO: Record<string, ToolSeoContent> = {
  'compress-pdf': {
    title: 'Compress PDF Online — Reduce PDF File Size in Browser',
    description:
      'Reduce PDF file size online using structural optimization or image recompression directly in your browser.',
    howItWorks:
      'DocuSmart offers two browser-based compression modes: Basic structural optimization cleans up PDF object streams without altering text or images, while Strong mode re-renders pages via PDF.js as compressed JPEGs for scanned documents.',
    steps: [
      'Upload or drag and drop your PDF document (up to 50 MB on Free).',
      'Choose Basic (Structural) or Strong (Image Recompression) compression.',
      'Click Compress PDF and review the actual size reduction before downloading.',
    ],
    supportedFormats: 'Standard unencrypted PDF (.pdf) files.',
    faqs: [
      {
        question: 'Why did Basic compression not reduce my PDF size?',
        answer:
          'If a PDF is already structurally compact, Basic mode preserves quality and reports that no further reduction was achieved. Try Strong mode for image-heavy scans.',
      },
      {
        question: 'Does Strong compression affect selectable text?',
        answer:
          'Yes. Strong mode re-renders pages as JPEG images to reduce size, which converts selectable text into raster images.',
      },
    ],
    relatedToolIds: ['merge-pdf', 'split-pdf', 'pdf-ocr'],
  },
  'merge-pdf': {
    title: 'Merge PDF Files Online — Combine PDFs in Order',
    description:
      'Combine multiple PDF files into a single ordered document privately in your browser with DocuSmart.',
    howItWorks:
      'DocuSmart reads each selected PDF in browser memory using pdf-lib, copies their pages in the exact sequence you arrange, and saves a single unified PDF file.',
    steps: [
      'Select or drop two or more PDF files.',
      'Use the up and down arrow controls to set the final page order.',
      'Click Merge PDFs to generate and download your combined document.',
    ],
    supportedFormats: 'Multiple unencrypted PDF (.pdf) documents.',
    faqs: [
      {
        question: 'Are my PDFs uploaded to a server when merging?',
        answer: 'No. Merging runs locally in your browser memory using pdf-lib.',
      },
      {
        question: 'Can I reorder files before merging?',
        answer: 'Yes. Each uploaded file has Move Up and Move Down buttons to set the exact order.',
      },
    ],
    relatedToolIds: ['split-pdf', 'extract-pdf-pages', 'compress-pdf'],
  },
  'split-pdf': {
    title: 'Split PDF Pages Online — Separate PDF by Page Ranges',
    description:
      'Split PDF pages into a new document using custom page ranges like 1-3, 5, 7-9 directly in your browser.',
    howItWorks:
      'After reading your PDF page count locally, DocuSmart validates your page range expression and copies only the requested pages into a new downloadable PDF.',
    steps: [
      'Upload a single PDF file to detect its total page count.',
      'Enter the pages or ranges you want (for example: 1-3, 5, 7-9).',
      'Click Split PDF to download your new PDF containing those pages.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'What page range syntax is supported?',
        answer: 'Comma-separated page numbers and hyphenated ranges such as 1-3, 5, 8-10.',
      },
    ],
    relatedToolIds: ['extract-pdf-pages', 'remove-pdf-pages', 'merge-pdf'],
  },
  'rotate-pdf': {
    title: 'Rotate PDF Online — Fix Page Orientation (90°, 180°, 270°)',
    description:
      'Rotate all or specific PDF pages clockwise by 90, 180, or 270 degrees while preserving existing rotation.',
    howItWorks:
      'DocuSmart reads each page’s existing rotation angle and adds your selected clockwise rotation modulo 360 degrees, so pages never lose prior orientation.',
    steps: [
      'Upload your PDF document.',
      'Choose 90°, 180°, or 270° and select All pages or Specific pages.',
      'Click Rotate PDF to download the corrected file.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'Can I rotate only certain pages instead of the whole PDF?',
        answer: 'Yes. Switch to Specific pages and enter ranges like 2, 4-6.',
      },
    ],
    relatedToolIds: ['split-pdf', 'remove-pdf-pages', 'watermark-pdf'],
  },
  'image-to-pdf': {
    title: 'Convert Images to PDF Online — JPG & PNG to PDF',
    description:
      'Convert multiple JPG and PNG images into a clean A4, Letter, or original-size PDF with margins and fit controls.',
    howItWorks:
      'DocuSmart embeds JPEG and PNG images (including PNG transparency) using pdf-lib, preserves aspect ratios with Contain or Cover fit, and lays them out across PDF pages.',
    steps: [
      'Upload or drop JPG/PNG images and reorder them if needed.',
      'Choose Page Size (A4, Letter, Original), Orientation, Fit, and Margins.',
      'Click Convert Images to PDF to download your PDF.',
    ],
    supportedFormats: 'JPG, JPEG (.jpg, .jpeg) and PNG (.png) images.',
    faqs: [
      {
        question: 'Are images stretched to fit the page?',
        answer: 'No. Contain preserves full aspect ratio, and Cover scales proportionally without distortion.',
      },
    ],
    relatedToolIds: ['merge-pdf', 'compress-pdf', 'watermark-pdf'],
  },
  'watermark-pdf': {
    title: 'Add Watermark to PDF Online — Custom Text & Opacity',
    description:
      'Stamp customizable text watermarks across PDF pages with font size, color, opacity, and diagonal or horizontal placement.',
    howItWorks:
      'DocuSmart embeds a bold Helvetica watermark layer directly onto your chosen PDF pages with configurable transparency and coordinates.',
    steps: [
      'Upload your PDF document.',
      'Enter watermark text, font size, color, opacity, orientation, and position.',
      'Click Add Watermark to download your watermarked PDF.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'Can I apply a watermark to specific pages only?',
        answer: 'Yes. Choose Specific pages and enter ranges such as 1, 3-5.',
      },
    ],
    relatedToolIds: ['add-page-numbers', 'pdf-editor', 'rotate-pdf'],
  },
  'add-page-numbers': {
    title: 'Add Page Numbers to PDF Online — Custom Headers & Footers',
    description:
      'Insert clean page numbers (1, Page 1, or 1 of 10) at the top or bottom of your PDF pages.',
    howItWorks:
      'DocuSmart calculates each page’s dimensions and draws aligned page labels at your chosen top or bottom margin.',
    steps: [
      'Upload a PDF file.',
      'Select vertical position, alignment, font size, starting number, and format.',
      'Click Add Page Numbers to download the numbered PDF.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'Can I start numbering from a number other than 1?',
        answer: 'Yes. Set any positive starting number before generating the PDF.',
      },
    ],
    relatedToolIds: ['watermark-pdf', 'merge-pdf', 'split-pdf'],
  },
  'extract-pdf-pages': {
    title: 'Extract PDF Pages Online — Save Selected Pages as New PDF',
    description:
      'Extract specific pages or ranges from a PDF into a clean standalone PDF document in your browser.',
    howItWorks:
      'DocuSmart copies only the page numbers you specify into a brand-new PDF document while leaving your original file untouched.',
    steps: [
      'Upload the source PDF file.',
      'Enter the page numbers or ranges to extract (e.g. 2, 5-8).',
      'Click Extract Pages to download the new PDF.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'Does extracting pages modify my original PDF?',
        answer: 'No. Your original file remains untouched on your device.',
      },
    ],
    relatedToolIds: ['split-pdf', 'remove-pdf-pages', 'merge-pdf'],
  },
  'remove-pdf-pages': {
    title: 'Remove PDF Pages Online — Delete Unwanted Pages',
    description:
      'Delete unwanted pages from a PDF document quickly and privately in your browser.',
    howItWorks:
      'DocuSmart validates that at least one page remains, then copies all non-deleted pages into a new trimmed PDF.',
    steps: [
      'Upload your PDF document.',
      'Enter the pages or ranges to remove.',
      'Click Remove Pages to download the trimmed PDF.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    faqs: [
      {
        question: 'What happens if I select every page to remove?',
        answer: 'DocuSmart prevents removing all pages and requires at least one page to remain.',
      },
    ],
    relatedToolIds: ['extract-pdf-pages', 'split-pdf', 'merge-pdf'],
  },
  'pdf-ocr': {
    title: 'PDF OCR Online — Recognize Text from Scanned PDFs',
    description:
      'Extract English text from scanned or image-based PDFs locally in your browser using PDF.js and Tesseract.js.',
    howItWorks:
      'DocuSmart renders selected PDF pages to high-resolution Canvas images and runs Tesseract.js English OCR locally, outputting copyable text and a downloadable TXT file.',
    steps: [
      'Upload a scanned or image-based PDF.',
      'Select All pages or Specific pages to recognize.',
      'Click Run OCR, monitor per-page progress, and copy or download the TXT output.',
    ],
    supportedFormats: 'PDF (.pdf) documents. English language model.',
    faqs: [
      {
        question: 'Does OCR work on any scan quality?',
        answer: 'Accuracy depends on scan resolution, skew, and contrast. Clear 200+ DPI scans yield the best results.',
      },
    ],
    relatedToolIds: ['pdf-to-word', 'compress-pdf', 'extract-pdf-pages'],
  },
  'pdf-to-word': {
    title: 'PDF to Word Converter — Extract Selectable Text to DOCX',
    description:
      'Convert text-based PDFs into editable Word (.docx) documents directly in your browser.',
    howItWorks:
      'DocuSmart extracts selectable text and heading sizes via PDF.js and builds an editable .docx file with the docx library. Scanned PDFs are detected and directed to PDF OCR.',
    steps: [
      'Upload a text-based PDF document.',
      'Click Convert to Word to generate an editable .docx file.',
      'Review any layout or image warnings and download the DOCX.',
    ],
    supportedFormats: 'Text-based PDF (.pdf) documents.',
    faqs: [
      {
        question: 'Can this convert scanned PDFs or complex tables?',
        answer:
          'Scanned PDFs have no text layer and should use PDF OCR. Complex multi-column layouts and embedded images require a dedicated backend engine.',
      },
    ],
    relatedToolIds: ['word-to-pdf', 'pdf-ocr', 'extract-pdf-pages'],
  },
  'word-to-pdf': {
    title: 'Word to PDF Converter — Convert DOCX to PDF in Browser',
    description:
      'Convert Word (.docx) documents containing headings, paragraphs, lists, basic tables, and images into A4 PDFs.',
    howItWorks:
      'DocuSmart parses .docx content with Mammoth and lays out headings, paragraphs, lists, basic tables, and embedded PNG/JPEG images onto A4 PDF pages with pdf-lib.',
    steps: [
      'Upload a .docx Word document.',
      'Click Convert to PDF to generate A4 PDF pages locally.',
      'Download your converted PDF file.',
    ],
    supportedFormats: 'Microsoft Word (.docx) documents.',
    faqs: [
      {
        question: 'Are legacy .doc files supported?',
        answer: 'No. Only modern .docx files are supported in browser-side conversion.',
      },
    ],
    relatedToolIds: ['pdf-to-word', 'merge-pdf', 'watermark-pdf'],
  },
  'pdf-editor': {
    title: 'Basic PDF Editor Online — Add Text, Highlights & Images',
    description:
      'Add text overlays, highlights, rectangle annotations, and PNG/JPG images onto PDF pages with live preview.',
    howItWorks:
      'DocuSmart renders your chosen PDF page via PDF.js so you can click to position text, shapes, or images, then embeds them cleanly with pdf-lib.',
    steps: [
      'Upload a PDF and select the page you want to annotate.',
      'Click the page preview to set coordinates and add text, shapes, or images.',
      'Click Save Edited PDF to download your updated document.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document; PNG/JPG for added images.',
    faqs: [
      {
        question: 'Can I edit or delete existing text inside a PDF?',
        answer: 'This is a basic overlay editor for adding new text, shapes, and images; it does not reflow existing embedded PDF text.',
      },
    ],
    relatedToolIds: ['watermark-pdf', 'add-page-numbers', 'rotate-pdf'],
  },
  'organize-pdf': {
    title: 'Organize PDF Pages Online — Reorder & Delete Pages Visually',
    description:
      'Visually reorder or remove pages from your PDF document directly in your browser with page thumbnail previews.',
    howItWorks:
      'DocuSmart renders page thumbnails locally with PDF.js so you can move pages earlier or later, remove unwanted pages, and save the reordered PDF using pdf-lib.',
    steps: [
      'Upload an unencrypted PDF file.',
      'Use the left/right arrows to reorder pages or the trash button to remove unwanted pages.',
      'Click Save Organized PDF to download your updated document.',
    ],
    supportedFormats: 'Single unencrypted PDF (.pdf) document.',
    limitations:
      'Thumbnail previews render up to the first 40 pages in browser memory; pages beyond 40 remain reorderable as numbered cards.',
    faqs: [
      {
        question: 'Can I delete and reorder pages in one step?',
        answer:
          'Yes. Rearrange pages with the arrow controls, remove any unwanted pages, and export a single updated PDF.',
      },
    ],
    relatedToolIds: ['extract-pdf-pages', 'remove-pdf-pages', 'merge-pdf'],
  },
  'protect-pdf': {
    title: 'Protect PDF — Understanding PDF Password Encryption',
    description:
      'Information on how PDF password protection and AES/RC4 encryption work, and current browser capabilities.',
    howItWorks:
      'True PDF password protection requires encrypting the document’s object streams and strings using RC4 or AES encryption (user and owner passwords). Because our current browser-side library (pdf-lib) does not support writing encrypted PDF streams, password protection is not enabled in client-only mode.',
    steps: [
      'Review whether you need open-password protection or permission restrictions.',
      'For sensitive documents, use a desktop PDF tool or server-side QPDF encryption before sharing.',
      'Use DocuSmart Add Watermark to mark confidential drafts locally in your browser.',
    ],
    supportedFormats: 'Standard PDF (.pdf) documents (encryption requires QPDF/backend support).',
    faqs: [
      {
        question: 'Why is Protect PDF disabled in browser-only mode?',
        answer:
          'DocuSmart refuses to generate unencrypted files and label them as password-protected. Real AES/RC4 PDF encryption requires a dedicated encryption engine such as QPDF.',
      },
    ],
    relatedToolIds: ['watermark-pdf', 'merge-pdf', 'split-pdf'],
  },
  'unlock-pdf': {
    title: 'Unlock PDF — Authorized PDF Decryption Information',
    description:
      'Learn how authorized PDF password removal works and why browser-only decryption is restricted.',
    howItWorks:
      'Removing password restrictions from an encrypted PDF requires decrypting its streams using the authorized password via a full PDF cryptography engine such as QPDF. Our client-side library (pdf-lib) cannot decrypt encrypted PDF streams.',
    steps: [
      'Ensure you have authorization and the correct password for the protected PDF.',
      'Use an authorized desktop utility or QPDF-backed service to decrypt the file.',
      'Once unlocked, you can merge, split, rotate, or watermark the PDF in DocuSmart.',
    ],
    supportedFormats: 'Password-protected PDF (.pdf) documents (decryption requires QPDF/backend support).',
    faqs: [
      {
        question: 'Can DocuSmart bypass unknown PDF passwords?',
        answer:
          'No. DocuSmart never bypasses unknown passwords and only supports processing unencrypted PDFs in the browser.',
      },
    ],
    relatedToolIds: ['merge-pdf', 'split-pdf', 'rotate-pdf'],
  },
};
