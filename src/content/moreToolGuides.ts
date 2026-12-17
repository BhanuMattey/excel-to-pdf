// Guides for the tools added in December 2026: five free tools that run in
// the browser and three that use the conversion servers. Same rules as
// toolGuides.ts: every claim must match what the tool does.
import { ACCOUNT, FREE_LOCAL, FREE_PDF, KEPT, LOCAL, TRY_FREE } from './facts'
import type { ToolGuide } from './toolGuides'

export const moreToolGuides: Record<string, ToolGuide> = {
  '/merge-pdf': {
    seoTitle: 'Merge PDF Files Online Free, No Upload',
    metaDescription: 'Combine PDF files into one document in the order you choose. Free, no signup and no watermark; it runs in your browser, so your PDFs are never uploaded.',
    appName: 'Merge PDF',
    summary: [
      'Merge PDF joins several PDF files into one document. Add the files, put them in the order you want with the arrows, and download a single PDF with every page.',
      'It is the quick way to send one attachment instead of five: a quotation with its terms, an invoice with its delivery note, or a month of bank statements for your accountant.',
    ],
    howToTitle: 'How to merge PDF files',
    steps: [
      'Drop two or more PDF files into the box above, or choose them from your device.',
      'Use the arrows to set the order; the first file in the list comes first.',
      'Press Merge PDFs and download the combined file.',
    ],
    faqs: [
      ['Is it free?', FREE_LOCAL],
      ['Are my PDFs uploaded?', LOCAL],
      ['Can I merge password-protected PDFs?', 'Not directly. Open the PDF with its password, save or print it as a new PDF without a password, and merge that copy.'],
      ['Is there a limit on files or pages?', 'There is no set limit. Files of up to 100 MB each work; very large batches depend on the memory of your device.'],
      ['Will the quality change?', 'No. Pages are copied into the new file as they are, without being compressed or redrawn.'],
    ],
  },
  '/split-pdf': {
    seoTitle: 'Split PDF Online Free: Extract Pages or Ranges',
    metaDescription: 'Split a PDF into separate files by page ranges, or save every page as its own PDF. Free, no signup, no watermark; it runs in your browser with no upload.',
    appName: 'Split PDF',
    summary: [
      'Split PDF cuts one PDF into several. Type the page ranges you need, such as 1-3, 4 and 5-8, and get a separate PDF for each, or save every page as a file of its own.',
      'Use it to send only the pages someone needs, to separate a scanned batch into individual documents, or to break a long statement into parts that fit an upload limit.',
    ],
    howToTitle: 'How to split a PDF',
    steps: [
      'Drop a PDF into the box above. The page count appears below it.',
      'Choose "By page ranges" and type the pages for each file, separated by commas, or choose "Every page as its own PDF".',
      'Press Split PDF. One range gives a PDF; several arrive together in a ZIP.',
    ],
    faqs: [
      ['Is it free?', FREE_LOCAL],
      ['Is my PDF uploaded?', LOCAL],
      ['How do I take out just a few pages?', 'Type only those pages as one range, for example 3-5, and you get a single PDF with pages 3, 4 and 5.'],
      ['Can I split a password-protected PDF?', 'Open it with its password, save an unlocked copy, and split that copy.'],
      ['Does splitting reduce the quality?', 'No. Pages are copied as they are, so text stays selectable and images keep their resolution.'],
    ],
  },
  '/jpg-to-pdf': {
    seoTitle: 'JPG to PDF Converter Online Free: Images to One PDF',
    metaDescription: 'Convert JPG, PNG and WebP images to one PDF, a page per image, on A4, Letter or image-sized pages. Free, no signup; it runs in your browser, no upload.',
    appName: 'JPG to PDF Converter',
    summary: [
      'JPG to PDF turns photos and scans into one PDF document, one image on each page. Set the order, choose A4, US Letter or pages the size of each image, and download.',
      'It suits phone photos of receipts and documents, scanned pages saved as images, and screenshots that have to be submitted as a single PDF.',
    ],
    howToTitle: 'How to convert JPG to PDF',
    steps: [
      'Drop your JPG, PNG or WebP images into the box above.',
      'Use the arrows to set the page order, then pick the page size and margin.',
      'Press Make PDF and download the file.',
    ],
    faqs: [
      ['Is it free?', FREE_LOCAL],
      ['Are my images uploaded?', LOCAL],
      ['Which image types work?', 'JPG and PNG go in as they are. WebP, GIF and BMP are converted to JPG first; an animated GIF gives its first frame.'],
      ['Are the images made smaller?', 'JPG and PNG images are placed in the PDF without being re-compressed, so they keep their quality. Images larger than the page are scaled down to fit inside the margin.'],
      ['Can I get the text out of the images?', 'This tool only makes a PDF. To get a table from a photo into Excel, use Image to Excel, which reads the image with OCR.'],
    ],
    related: { title: 'Related tools', links: [{ label: 'Image to Excel', path: '/image-to-excel' }, { label: 'Merge PDF', path: '/merge-pdf' }] },
  },
  '/csv-to-excel': {
    seoTitle: 'CSV to Excel Converter Online Free (CSV to XLSX)',
    metaDescription: 'Convert CSV to Excel (.xlsx) with numbers as real numbers and leading zeros kept. Comma, semicolon or tab separated. Free, in your browser, no upload.',
    appName: 'CSV to Excel Converter',
    summary: [
      'CSV to Excel turns comma, semicolon, tab or pipe separated files into a proper .xlsx workbook. The separator is detected for you, quoted fields with commas inside stay in one cell, and amounts become numeric cells you can SUM.',
      'Values that Excel usually damages are kept as text: IDs and PIN codes with leading zeros, and long account or card numbers that would otherwise turn into 1.23E+15. Several CSV files can go into one workbook, a sheet for each.',
    ],
    howToTitle: 'How to convert CSV to Excel',
    steps: [
      'Drop one or more .csv, .tsv or .txt files into the box above.',
      'With several files, choose one workbook with a sheet for each file, or a workbook for each file.',
      'Press Convert to Excel and download the .xlsx file.',
    ],
    faqs: [
      ['Is it free?', FREE_LOCAL],
      ['Are my files uploaded?', LOCAL],
      ['Why not just open the CSV in Excel?', 'Excel guesses: it drops leading zeros from codes, rounds long numbers and can split rows on the wrong separator. This tool keeps those values as text and still turns plain amounts into numbers.'],
      ['What about dates?', 'Dates stay exactly as written in the CSV, so 03/04/2026 is never swapped between day and month. Excel can turn them into dates with Text to Columns if you need that.'],
      ['Does it handle Indian or European number formats?', 'Amounts like 1,250.50 become numbers. A decimal comma, as in 1,5, is kept as text rather than guessed.'],
    ],
  },
  '/merge-excel': {
    seoTitle: 'Merge Excel Files Online Free: Combine Workbooks',
    metaDescription: 'Combine Excel files into one workbook: stack rows from many files into one sheet, or keep every sheet. Free, no signup; runs in your browser, no upload.',
    appName: 'Merge Excel Files',
    summary: [
      'Merge Excel Files combines several workbooks into one. "Stack rows into one sheet" puts the rows of every sheet under one another and adds a Source file column, which is the fast way to join twelve monthly reports into a year. "Keep every sheet" copies each sheet into the new workbook under its own name.',
      'It reads .xlsx, .xls, .xlsm and .csv files and keeps the look of each sheet: fonts, fill colours, borders, number and date formats, alignment, column widths, row heights, merged cells, pictures and Excel tables. Formulas keep working, and follow their cells when rows move.',
    ],
    howToTitle: 'How to merge Excel files into one',
    steps: [
      'Drop two or more Excel or CSV files into the box above and set their order.',
      'Choose "Stack rows into one sheet" or "Keep every sheet". When stacking, tick the header option if every sheet starts with a header row.',
      'Press Merge files and download merged.xlsx.',
    ],
    faqs: [
      ['Is it free?', FREE_LOCAL],
      ['Are my files uploaded?', LOCAL],
      ['Which sheets are used when stacking rows?', 'Every sheet of every file, on one sheet. With the header option on, sheets whose header rows match become one table. Any other sheet, such as a summary or a page converted from a PDF, is copied below the table just as it looks, with its borders, blank rows and pictures. Hidden sheets keep a hidden tab of their own, so nothing is left out.'],
      ['Is the formatting kept?', 'Yes. Fonts, fill colours, borders, number and date formats, alignment, column widths, row heights, merged cells, pictures and Excel table styles come across as they were. On a stacked sheet a column can have only one width, so it takes the width from the first sheet that uses it. Old .xls files are the exception: the browser can read their values, number formats and merged cells, but not their colours or borders.'],
      ['Do the files need the same columns?', 'No. With the header option on, columns are matched by their header text, so files with the columns in a different order still line up, and a column only some files have is added at the end.'],
      ['What happens to formulas?', 'They keep working. When stacking moves a row, its formulas move with it; a formula that points at another sheet or file keeps its last calculated value instead, so the number you saw is the number you get.'],
    ],
  },
  '/pdf-to-csv': {
    seoTitle: 'PDF to CSV Converter Online: Extract Tables to CSV',
    metaDescription: 'Convert PDF tables to CSV for Google Sheets, databases and accounting software. Every page in one list, numbers kept, OCR for scans. Try it free.',
    appName: 'PDF to CSV Converter',
    summary: [
      'PDF to CSV pulls the tables out of a PDF and saves them as a CSV file, with the rows of every page stacked into one list. Scanned pages go through OCR first.',
      'Choose CSV when the data is going into something other than Excel: Google Sheets, a database import, Tally or another accounting package, or a script. The file is UTF-8, so the rupee sign and non-English names survive.',
    ],
    howToTitle: 'How to convert a PDF to CSV',
    steps: [
      'Drop one or more PDF files into the box above.',
      'Press Start conversion. The tables are extracted on our servers and saved as CSV.',
      'Download the .csv file, one for each PDF.',
    ],
    faqs: [
      ['Is it free?', `${TRY_FREE} ${FREE_PDF}`],
      ['CSV or Excel: which should I pick?', 'Excel keeps several sheets and number formats and opens straight in Excel. CSV is one plain list that almost any program can import. If you are unsure, use PDF to Excel.'],
      ['Does it work with scanned PDFs?', 'Yes. Scanned and photographed pages are read with OCR before the table is rebuilt. Check figures from a scan against the original.'],
      ['Do I need an account?', ACCOUNT],
      ['What happens to my files?', KEPT],
    ],
    related: { title: 'Related tools', links: [{ label: 'PDF to Excel', path: '/' }, { label: 'CSV to Excel', path: '/csv-to-excel' }] },
  },
  '/image-to-excel': {
    seoTitle: 'Image to Excel Converter: Photo of a Table to Excel',
    metaDescription: 'Convert a photo or screenshot of a table to Excel. OCR reads JPG, PNG and WebP images and rebuilds the rows and columns with numbers as numbers. Try it free.',
    appName: 'Image to Excel Converter',
    summary: [
      'Image to Excel turns a photo, scan or screenshot of a table into an Excel workbook. The image is read with OCR and the table is rebuilt as rows and columns, with amounts as numeric cells.',
      'It works for printed tables, receipts, price lists and statement pages photographed with a phone. Each image gives its own workbook. For the best result, photograph the page flat, in good light, and fill the frame with the table.',
    ],
    howToTitle: 'How to convert an image to Excel',
    steps: [
      'Drop one or more JPG, PNG or WebP images into the box above.',
      'Press Start conversion. Each image is read with OCR and its table rebuilt.',
      'Download the .xlsx files, one for each image, and check the figures against the photo.',
    ],
    faqs: [
      ['Is it free?', `${TRY_FREE} Free images can be up to 5 MB; Pro takes up to 50 MB and uses the more accurate OCR.`],
      ['Does handwriting work?', 'Printed text reads best. Neat handwriting may come through, but expect to correct it.'],
      ['How do I get a better result?', 'Hold the phone straight above the page, avoid shadows and glare, and crop to the table. A sharp, well-lit photo matters more than resolution.'],
      ['Do I need an account?', ACCOUNT],
      ['What happens to my images?', KEPT],
    ],
    related: { title: 'Related tools', links: [{ label: 'JPG to PDF', path: '/jpg-to-pdf' }, { label: 'PDF to Excel', path: '/' }] },
  },
  '/invoice-to-excel': {
    seoTitle: 'Invoice to Excel Converter: PDF and GST Invoices to Excel',
    metaDescription: 'Convert PDF invoices and GST bills to Excel. Line items become rows, with quantity, rate, taxable value and tax as numbers. Scans work too. Try it free.',
    appName: 'Invoice to Excel Converter',
    aboutTitle: 'Invoices in Excel',
    summary: [
      'Invoice to Excel turns PDF invoices into spreadsheets. The line-item table comes out as rows, so HSN or SAC codes, quantities, rates, taxable values and the CGST, SGST or IGST columns land in their own cells, with amounts as numbers you can total.',
      'Use it to check a supplier\'s bills against your purchase orders, to total input tax for a month, or to prepare figures for your accountant. Drop a batch of invoices at once; each page lands on its own sheet.',
    ],
    howToTitle: 'How to convert an invoice PDF to Excel',
    steps: [
      'Drop one or more invoice PDFs into the box above. Scanned and photographed invoices work too.',
      'Keep "One sheet per page" so each single-page invoice gets its own tab, or choose "All pages on one sheet" for a long multi-page bill.',
      'Download the .xlsx file and check the totals against the invoice.',
    ],
    faqs: [
      ['Is it free?', `${TRY_FREE} ${FREE_PDF}`],
      ['Does it read GST details?', 'It rebuilds the tables on the invoice, which on a GST invoice usually include HSN or SAC codes and the tax columns. Details printed outside a table, such as the GSTIN in the header, may not be in the sheet, so check them on the invoice.'],
      ['I get dozens of invoices a month. Can I stop retyping line items?', 'Yes. Drop several invoice PDFs into the box at once and each one comes back as rows you can copy into your books or accounting template. Each file is one conversion: five in total on Free, unlimited on Pro.'],
      ['Can I import the result into Tally?', 'You get a standard Excel file. Tally and other accounting software import from their own templates, so copy the columns you need into that template.'],
      ['Do I need an account?', ACCOUNT],
      ['What happens to my invoices?', KEPT],
    ],
    related: { title: 'Related tools', links: [{ label: 'Bank Statement to Excel', path: '/bank-statement-to-excel' }, { label: 'PDF to CSV', path: '/pdf-to-csv' }] },
  },
}
