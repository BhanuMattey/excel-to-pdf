// Search and answer-engine copy for each tool page: the title and description
// shown in results, a short how-to and the questions people actually ask.
// Keep every claim true to what the tool does; limits must match uploadLimits.

export interface ToolGuide {
  /** <title>, without the brand suffix. Lead with the phrase people search for. */
  seoTitle: string
  /** Meta description: 140 to 160 characters, the answer in the first sentence. */
  metaDescription: string
  /** Name used in structured data. */
  appName: string
  /** One or two plain paragraphs: what the tool does and when to use it. */
  summary: string[]
  /** Heading for the how-to list, phrased the way it is searched. */
  howToTitle: string
  steps: string[]
  faqs: [string, string][]
}

const FREE_PDF = 'Free accounts can convert files of up to 5 pages and 5 MB; Pro raises that to 15 pages and 50 MB a file.'
const FREE_OFFICE = 'Free files can be up to 5 MB; Pro raises that to 50 MB a file.'
const KEPT = 'Your files are used only to make the conversion and are deleted from our servers within 24 hours.'
const ACCOUNT = 'No. You can convert three files without an account and five with a free one. No card is needed.'

export const toolGuides: Record<string, ToolGuide> = {
  '/bank-statement-to-excel': {
    seoTitle: 'Bank Statement PDF to Excel Converter Online, Free',
    metaDescription: 'Convert bank statement PDFs to Excel online for free. Every transaction becomes a row, with amounts and balances as numbers you can sum. Scans work too.',
    appName: 'Bank Statement to Excel Converter',
    summary: [
      'Upload a PDF bank statement and get back an Excel workbook with one row for each transaction. The statement\'s own columns, such as date, description, debit, credit and balance, stay as separate columns, and amounts come out as numeric cells. You can total a month\'s spending, sort by amount or filter by payee straight away.',
      'It reads statements downloaded from net banking as well as scanned or photographed paper statements, which go through OCR first. Use it for bookkeeping, tax returns, loan and visa applications, or reconciling your accounts.',
    ],
    howToTitle: 'How to convert a bank statement PDF to Excel',
    steps: [
      'Download the statement as a PDF from your bank\'s website or app. If it asks for a password when you open it, save an unlocked copy first (see the questions below).',
      'Choose "All pages on one sheet" so every transaction lands in one list, then drop the PDF into the box above.',
      'Download the .xlsx file and check its closing balance against the statement.',
    ],
    faqs: [
      ['Is it free?', `Yes. ${FREE_PDF}`],
      ['Which banks does it work with?', 'It does not use bank-specific templates. It finds the table from where each column sits on the page, so a statement from SBI, HDFC, ICICI, Axis, Chase, Barclays or any other bank is read the same way, as long as its transactions are laid out in columns.'],
      ['My statement is password-protected. What do I do?', 'Unlock it first, because the converter cannot read a locked PDF. Open the statement in Chrome or Edge, type the password, then choose Print and "Save as PDF". The saved copy has no password; upload that one.'],
      ['Does it work with scanned statements?', 'Yes. Scanned and photographed pages are read with OCR before the table is rebuilt, and Pro uses the more accurate OCR. Compare figures from a scan with the statement, since a faint or smudged digit can be misread.'],
      ['Will debits, credits and balances be numbers?', 'Yes. Amounts and balances are written as numeric cells, not text, so SUM, sorting and pivot tables work without any cleanup.'],
      ['My statement is longer than the page limit.', 'Free files can be up to 5 pages and Pro files up to 15. Split a longer statement into parts within the limit and upload the parts together.'],
      ['Is it safe to upload a bank statement?', `Files travel over an encrypted HTTPS connection. ${KEPT}`],
      ['Do I need an account?', ACCOUNT],
    ],
  },
  '/excel-to-pdf': {
    seoTitle: 'Excel to PDF Converter Online, Free (XLSX, XLS, XLSM)',
    metaDescription: 'Convert Excel workbooks (.xlsx, .xls, .xlsm) to PDF online for free. Clean printable pages, no install, no signup needed. Files deleted within 24 hours.',
    appName: 'Excel to PDF Converter',
    summary: [
      'Excel to PDF turns a workbook into PDF pages you can email, print or attach to an invoice without the reader needing Excel. Upload .xlsx, .xls or .xlsm files and download one PDF for each workbook.',
      'Use it when a spreadsheet has to be shared as a fixed document: a quotation, a price list, a statement of account or a report that should look the same on every screen.',
    ],
    howToTitle: 'How to convert Excel to PDF',
    steps: [
      'Drop one or more .xlsx, .xls or .xlsm files into the box above, or choose them from your computer.',
      'Press Convert. Each workbook is laid out as printable PDF pages.',
      'Download the PDF. Converting several workbooks gives you one PDF for each.',
    ],
    faqs: [
      ['Is the Excel to PDF converter free?', `Yes. ${FREE_OFFICE}`],
      ['Which Excel formats can I convert?', 'Modern .xlsx workbooks, older .xls files and macro-enabled .xlsm files. Macros are not run; only the cell contents and layout are converted.'],
      ['Do I need Microsoft Excel installed?', 'No. The conversion runs on our servers, so it works from any browser on Windows, Mac, Linux, Android or iPhone.'],
      ['Do I need an account?', ACCOUNT],
      ['What happens to my workbook after converting?', KEPT],
    ],
  },
  '/pdf-to-word': {
    seoTitle: 'PDF to Word Converter Online, Free (PDF to DOCX)',
    metaDescription: 'Convert PDF to an editable Word document (.docx) online for free. Edit the text in Word or Google Docs. No signup needed; files deleted within 24 hours.',
    appName: 'PDF to Word Converter',
    summary: [
      'PDF to Word turns a PDF into a .docx file you can open and edit in Microsoft Word, Google Docs or LibreOffice. Use it to update an old contract, reuse text from a report or fix a document when you no longer have the original file.',
    ],
    howToTitle: 'How to convert PDF to Word',
    steps: [
      'Drop your PDF into the box above, or choose it from your computer.',
      'Press Convert and wait a few seconds while the document is rebuilt as Word.',
      'Download the .docx file and open it in Word or Google Docs to edit.',
    ],
    faqs: [
      ['Is the PDF to Word converter free?', `Yes. ${FREE_PDF}`],
      ['Will I be able to edit the text?', 'Yes. The result is a normal .docx document, so you can change the text, fix typos and reformat it in any word processor.'],
      ['Can I open the result in Google Docs?', 'Yes. Upload the .docx to Google Drive and open it with Google Docs.'],
      ['Do I need an account?', ACCOUNT],
      ['Are my PDFs kept?', KEPT],
    ],
  },
  '/word-to-pdf': {
    seoTitle: 'Word to PDF Converter Online, Free (DOCX, DOC, RTF, ODT)',
    metaDescription: 'Convert Word documents (.docx, .doc, .rtf, .odt) to PDF online for free. Looks the same on every device. No install or signup; files deleted in 24 hours.',
    appName: 'Word to PDF Converter',
    summary: [
      'Word to PDF turns a document into a PDF that looks the same on every phone, laptop and printer. Use it before you send a CV, a letter, an invoice or a form, so fonts and layout do not shift on the reader\'s screen.',
    ],
    howToTitle: 'How to convert Word to PDF',
    steps: [
      'Drop .docx, .doc, .rtf or .odt files into the box above, or choose them from your computer.',
      'Press Convert.',
      'Download the PDF, ready to send or print.',
    ],
    faqs: [
      ['Is the Word to PDF converter free?', `Yes. ${FREE_OFFICE}`],
      ['Which document formats are supported?', 'Word .docx and .doc, Rich Text .rtf and OpenDocument .odt files.'],
      ['Do I need Microsoft Word installed?', 'No. The conversion runs in the cloud and works in any modern browser, including on a phone.'],
      ['Do I need an account?', ACCOUNT],
      ['What happens to my documents?', KEPT],
    ],
  },
  '/auto-correct': {
    seoTitle: 'Rotate PDF Pages Automatically: Fix Sideways & Upside-Down Scans',
    metaDescription: 'Automatically rotate sideways and upside-down pages in a scanned PDF. Each page is detected and turned upright. Free online, no signup; deleted in 24 hours.',
    appName: 'Auto Correct PDF Page Orientation',
    summary: [
      'Auto Correct reads the direction of the text on every page of a PDF and rotates the pages that are sideways or upside down, so the whole file reads the right way up. You do not have to find and rotate the pages one by one.',
      'It is useful for batches from a document feeder, phone scans and landscape tables that were saved on their side. Fixing orientation first also gives better results when you then convert the PDF to Excel or Word.',
    ],
    howToTitle: 'How to fix the orientation of PDF pages',
    steps: [
      'Drop the scanned PDF into the box above.',
      'Press Convert. Each page is checked and turned upright where needed.',
      'Download the corrected PDF.',
    ],
    faqs: [
      ['Is it free?', `Yes. ${FREE_PDF}`],
      ['Does it rotate every page the same way?', 'No. Each page is checked on its own, so a file with a mix of upright, sideways and upside-down pages comes back with all of them upright.'],
      ['What is the difference between Auto Correct and Auto Deskew?', 'Auto Correct fixes pages turned by 90 or 180 degrees. Auto Deskew fixes small tilts of a few degrees from a page fed into the scanner at an angle.'],
      ['Do I need an account?', ACCOUNT],
      ['Are my files kept?', KEPT],
    ],
  },
  '/auto-deskew': {
    seoTitle: 'Deskew PDF Online: Straighten Crooked Scanned Pages, Free',
    metaDescription: 'Straighten tilted, crooked scanned PDF pages automatically. Auto Deskew measures each page\'s angle and levels it. Free online, no signup; deleted in 24 hours.',
    appName: 'Auto Deskew PDF',
    summary: [
      'Auto Deskew measures how far each scanned page is tilted and turns it back to level. A page that went into the scanner a few degrees off becomes straight, which makes it easier to read, print and archive.',
      'Straight pages also convert better: tables line up in rows again, so deskewing a scan before converting it to Excel gives cleaner columns.',
    ],
    howToTitle: 'How to straighten a scanned PDF',
    steps: [
      'Drop the scanned PDF into the box above.',
      'Press Convert. The tilt of each page is measured and corrected.',
      'Download the straightened PDF.',
    ],
    faqs: [
      ['Is it free?', `Yes. ${FREE_PDF}`],
      ['What does deskew mean?', 'Skew is the small angle a page picks up when it is scanned or photographed crooked. Deskewing rotates the page by that angle so the lines of text are level again.'],
      ['Will it fix pages that are sideways or upside down?', 'Use Auto Correct for those. Auto Deskew is for small tilts; Auto Correct turns pages by 90 or 180 degrees.'],
      ['Do I need an account?', ACCOUNT],
      ['Are my files kept?', KEPT],
    ],
  },
  '/split-excel': {
    seoTitle: 'Split Excel File by Column Value Online, Free',
    metaDescription: 'Split one Excel sheet into separate workbooks, one for each value in a column, such as region, status or customer. Free online, no macros; files deleted in 24 hours.',
    appName: 'Split Excel by Column',
    summary: [
      'Split Excel breaks one sheet into many workbooks using a column you choose. Pick "Region" and you get a file for North, one for South and one for West, each holding only its own rows. All files arrive together in one ZIP.',
      'It replaces the copy, filter and paste routine, or a VBA macro, for jobs like sending each sales rep their own accounts or separating paid and unpaid invoices.',
    ],
    howToTitle: 'How to split an Excel file by column',
    steps: [
      'Upload an .xlsx workbook.',
      'Choose the sheet, then the column whose values decide the split.',
      'Download the ZIP: one .xlsx file for each value in that column.',
    ],
    faqs: [
      ['Is it free?', `Yes. ${FREE_OFFICE}`],
      ['Which files can I split?', 'Modern .xlsx workbooks. Save an older .xls file as .xlsx in Excel first.'],
      ['Do I need VBA or macros?', 'No. Choose the sheet and column on this page and download the result; nothing has to be installed or enabled in Excel.'],
      ['Do I need an account?', ACCOUNT],
      ['Are my workbooks kept?', KEPT],
    ],
  },
}
