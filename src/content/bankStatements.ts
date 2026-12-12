// Bank statement to Excel: the hub page and one page per bank.
// Bank-specific steps and passwords come only from each bank's own website,
// linked in `sources`. Do not add a password format a bank does not publish:
// third-party sites disagree, and a wrong one sends people the wrong way.
// Re-check the sources when editing; banks rename menus.
import type { ToolGuide } from './toolGuides'
import { ACCOUNT, FREE_PDF, KEPT } from './facts'
import { BANK_HUB, bankStatementPaths } from './bankPaths'

export interface BankPage {
  path: string
  /** Visible page heading. */
  h1: string
  /** One sentence under the heading. */
  intro: string
}

export const bankPages: BankPage[] = [
  { path: BANK_HUB, h1: 'Bank Statement to Excel', intro: 'Turn a PDF bank statement into an Excel sheet with one row for each transaction, and amounts you can sum.' },
  { path: '/hdfc-bank-statement-to-excel', h1: 'HDFC Bank statement to Excel', intro: 'Turn the password-protected PDF from the HDFC Bank app into an Excel sheet with one row per transaction.' },
  { path: '/sbi-bank-statement-to-excel', h1: 'SBI statement to Excel', intro: 'Turn a State Bank of India account statement PDF into an Excel sheet with one row per transaction.' },
  { path: '/icici-bank-statement-to-excel', h1: 'ICICI Bank statement to Excel', intro: 'Turn an ICICI Bank e-statement or downloaded PDF into an Excel sheet with one row per transaction.' },
  { path: '/axis-bank-statement-to-excel', h1: 'Axis Bank statement to Excel', intro: 'Turn an Axis Bank statement PDF into an Excel sheet with one row per transaction.' },
  { path: '/kotak-bank-statement-to-excel', h1: 'Kotak Bank statement to Excel', intro: 'Turn a Kotak Mahindra Bank statement PDF into an Excel sheet with one row per transaction.' },
]

// Every route in bankPaths.ts needs a page here, and the reverse.
if (bankPages.map((p) => p.path).join() !== bankStatementPaths.join()) throw new Error('bankPages and bankPaths.ts are out of step')

const UNLOCK = 'Open the PDF in Chrome or Edge, type the password, then choose Print and "Save as PDF". The copy you save has no password; upload that one. The converter cannot read a locked PDF.'
const SCANNED = 'Yes. Scanned and photographed pages are read with OCR before the table is rebuilt, and Pro uses the more accurate OCR. Compare figures from a scan with the statement, since a faint or smudged digit can be misread.'
const NUMBERS = 'Yes. Amounts and balances are written as numeric cells, not text, so SUM, sorting and pivot tables work without any cleanup.'
const UPLOAD_STEP = 'Drop the unlocked PDF into the box above with "All pages on one sheet" selected, download the .xlsx file, and check its closing balance against the statement.'
const ONLY_PDF = 'This converter is for when all you have is the PDF: an e-statement from your email, a statement a client or family member sent you, an older download, or a scanned paper copy.'

const bankLinks = (except: string) => ({
  title: 'Statements by bank',
  links: bankPages
    .filter((p) => p.path !== except)
    .map((p) => ({ label: p.path === BANK_HUB ? 'Any bank: Bank Statement to Excel' : p.h1, path: p.path })),
})

const commonFaqs = (bank: string): [string, string][] => [
  [`Does it work with a scanned ${bank} statement?`, SCANNED],
  ['Will debits, credits and balances be numbers?', NUMBERS],
  ['Is it free?', `Yes. ${FREE_PDF} Split a longer statement into parts within the limit and upload them together.`],
  ['Is it safe to upload a bank statement?', `Files travel over an encrypted HTTPS connection. ${KEPT}`],
]

export const bankGuides: Record<string, ToolGuide> = {
  [BANK_HUB]: {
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
      ['My statement is password-protected. What do I do?', `Unlock it first. ${UNLOCK}`],
      ['Does it work with scanned statements?', SCANNED],
      ['Will debits, credits and balances be numbers?', NUMBERS],
      ['My statement is longer than the page limit.', 'Free files can be up to 5 pages and Pro files up to 15. Split a longer statement into parts within the limit and upload the parts together.'],
      ['Is it safe to upload a bank statement?', `Files travel over an encrypted HTTPS connection. ${KEPT}`],
      ['Can a CA or bookkeeper convert clients\' statements from different banks?', 'Yes. SBI, HDFC, ICICI, Axis, Kotak and other banks\' statements are all read the same way, so you can convert each client\'s statements and get one row per transaction, with the statement\'s own columns, such as date, description, debit, credit and balance, ready to sort, filter and total.'],
      ['Do I need an account?', ACCOUNT],
    ],
    related: bankLinks(BANK_HUB),
  },

  '/hdfc-bank-statement-to-excel': {
    seoTitle: 'HDFC Bank Statement PDF to Excel Converter, Free',
    metaDescription: 'Convert an HDFC Bank statement PDF to Excel for free. Unlock it with your Customer ID, upload it, and get each transaction as a row with numeric amounts.',
    appName: 'HDFC Bank Statement to Excel Converter',
    aboutTitle: 'HDFC statements in Excel',
    summary: [
      'Account statements you download from the HDFC Bank app come as password-protected PDFs, locked with your Customer ID. Unlock the file once, upload it here, and you get back an Excel workbook with one row for each transaction. The statement\'s columns stay separate, and amounts and balances come out as numbers.',
      'That makes it quick to total spending by month, find a payment, or hand transactions to an accountant for bookkeeping, a tax return, or a loan or visa application.',
    ],
    howToTitle: 'How to convert an HDFC Bank statement to Excel',
    steps: [
      'In the HDFC Bank app, tap Statement on the home screen, then Get Statement.',
      'Choose a preset period or set a custom date range, then tap Download.',
      'Open the PDF with your Customer ID in Chrome or Edge, then choose Print and "Save as PDF" to make an unlocked copy.',
      UPLOAD_STEP,
    ],
    faqs: [
      ['What is the password for an HDFC Bank statement PDF?', 'HDFC Bank says the password for account statements downloaded from its app is your Customer ID, which is your NetBanking numeric User ID. If you have forgotten it, you can find it by logging in to NetBanking or by contacting HDFC Bank customer care.'],
      ['Why unlock the PDF before uploading?', UNLOCK],
      ...commonFaqs('HDFC Bank'),
    ],
    sources: [
      { label: 'HDFC Bank: How to View and Download Your Account Statement on the HDFC Bank App', url: 'https://www.hdfc.bank.in/blogs/digital-banking/view-download-account-statement-hdfc-bank-app' },
    ],
    related: bankLinks('/hdfc-bank-statement-to-excel'),
  },

  '/sbi-bank-statement-to-excel': {
    seoTitle: 'SBI Bank Statement PDF to Excel Converter, Free',
    metaDescription: 'Convert an SBI account statement PDF to Excel for free. Get it from OnlineSBI or by SMS, unlock it, upload it, and get every transaction as a row you can sum.',
    appName: 'SBI Statement to Excel Converter',
    aboutTitle: 'SBI statements in Excel',
    summary: [
      'State Bank of India statements reach you as PDFs, either from OnlineSBI or by email. Upload one here and you get back an Excel workbook with one row for each transaction. The statement\'s columns stay separate, and amounts and balances come out as numbers you can total, sort and filter.',
      'Use it to reconcile your accounts, prepare a tax return, or give a lender or an accountant your transactions in a form they can work with.',
    ],
    howToTitle: 'How to convert an SBI statement to Excel',
    steps: [
      'Log in to OnlineSBI and open My Accounts & Profile, then Account Statement.',
      'Select the account, enter the period you need and submit, then download the statement.',
      'Or, from your registered mobile number, send ESTMT followed by your account number and a 4-digit code of your choice to 09223588888. SBI emails the statement as a PDF locked with that code.',
      'If the PDF is locked, open it with its password in Chrome or Edge and use Print, then "Save as PDF", to make an unlocked copy.',
      UPLOAD_STEP,
    ],
    faqs: [
      ['What is the password for an SBI statement PDF?', 'It depends on how you got the statement. For one requested by SMS through SBI Quick, the password is the 4-digit code you put in the message. For other emailed statements, follow the password instructions in SBI\'s email: the formats quoted on other websites are not from SBI and do not agree with one another.'],
      ['Why unlock the PDF before uploading?', UNLOCK],
      ...commonFaqs('SBI'),
    ],
    sources: [
      { label: 'SBI: Retail Internet Banking FAQs', url: 'https://sbi.bank.in/web/faq-s/retail-internet-banking' },
      { label: 'SBI Quick: account statement through email', url: 'https://onlinesbi.sbi.bank.in/sbf_quick.html' },
    ],
    related: bankLinks('/sbi-bank-statement-to-excel'),
  },

  '/icici-bank-statement-to-excel': {
    seoTitle: 'ICICI Bank Statement PDF to Excel Converter, Free',
    metaDescription: 'Convert an ICICI Bank statement PDF or e-statement to Excel for free. Each transaction becomes a row with numeric amounts and balances. Scans work too.',
    appName: 'ICICI Bank Statement to Excel Converter',
    aboutTitle: 'ICICI statements in Excel',
    summary: [
      'ICICI Bank sends e-statements by email as password-protected PDFs. Unlock one, upload it here, and you get back an Excel workbook with one row for each transaction. The statement\'s columns stay separate, and amounts and balances come out as numbers.',
      `If you can still log in to the account, ICICI's own Net Banking and iMobile app can give you the statement as Excel directly. ${ONLY_PDF}`,
    ],
    howToTitle: 'How to convert an ICICI Bank statement to Excel',
    steps: [
      'In ICICI Bank Net Banking, go to Accounts, then Bank Accounts, View Statement and Statement. In the iMobile app, tap Accounts, then Statement under your savings account.',
      'Select the date range, then choose Download/Email Statement to save the PDF or have it emailed.',
      'If the PDF is locked, open it with its password in Chrome or Edge and use Print, then "Save as PDF", to make an unlocked copy.',
      UPLOAD_STEP,
    ],
    faqs: [
      ['Can\'t I download Excel from ICICI directly?', `For your own savings account, yes: ICICI Bank says Net Banking and iMobile offer the statement in PDF or Excel format. ${ONLY_PDF}`],
      ['What is the password for an ICICI e-statement?', 'ICICI Bank says each e-statement is password-protected, but its statements page does not give the format. Use the password the statement email describes, then save an unlocked copy before uploading.'],
      ['How far back can I get ICICI statements?', 'ICICI Bank says Net Banking lets you view up to the last 4 years of statements.'],
      ...commonFaqs('ICICI Bank'),
    ],
    sources: [
      { label: 'ICICI Bank: Bank Statements, View & Download Online', url: 'https://www.icici.bank.in/personal-banking/accounts/savings-account/statements' },
    ],
    related: bankLinks('/icici-bank-statement-to-excel'),
  },

  '/axis-bank-statement-to-excel': {
    seoTitle: 'Axis Bank Statement PDF to Excel Converter, Free',
    metaDescription: 'Convert an Axis Bank statement PDF or e-statement to Excel for free. Every transaction becomes a row, with amounts and balances as numbers you can sum.',
    appName: 'Axis Bank Statement to Excel Converter',
    aboutTitle: 'Axis statements in Excel',
    summary: [
      'Axis Bank gives you statements as PDFs, from the open by Axis app, Internet Banking or as password-protected e-statements by email. Upload one here and you get back an Excel workbook with one row for each transaction. The statement\'s columns stay separate, and amounts and balances come out as numbers.',
      'Use it to reconcile your accounts, prepare a tax return, or give a lender or accountant your transactions in a form they can sort and total.',
    ],
    howToTitle: 'How to convert an Axis Bank statement to Excel',
    steps: [
      'In the open by Axis app or Axis Bank Internet Banking, go to Statements and choose the account and period.',
      'Download the statement as a PDF.',
      'Or, for an e-statement by email, send ESTMT followed by the last 5 digits of your account number, the from date and the to date (dd-mm-yyyy) by SMS to 56161600.',
      'If the PDF is locked, open it with its password in Chrome or Edge and use Print, then "Save as PDF", to make an unlocked copy.',
      UPLOAD_STEP,
    ],
    faqs: [
      ['What is the password for an Axis Bank e-statement?', 'Axis Bank says its e-statements are password-protected, but its e-statement page does not give the format. Use the instructions in the email that carries the statement; the formats quoted on other websites are not from Axis and do not agree with one another.'],
      ['Why unlock the PDF before uploading?', UNLOCK],
      ...commonFaqs('Axis Bank'),
    ],
    sources: [
      { label: 'Axis Bank: How to Check Bank Statement Online', url: 'https://www.axisbank.com/progress-with-us-articles/digital-banking/how-to-check-bank-statement-online' },
      { label: 'Axis Bank: e-Statements', url: 'https://www.axisbank.com/bank-smart/e-statements/downloads' },
    ],
    related: bankLinks('/axis-bank-statement-to-excel'),
  },

  '/kotak-bank-statement-to-excel': {
    seoTitle: 'Kotak Bank Statement PDF to Excel Converter, Free',
    metaDescription: 'Convert a Kotak Mahindra Bank statement PDF to Excel for free. Each transaction becomes a row with numeric amounts and balances. Works with scans too.',
    appName: 'Kotak Bank Statement to Excel Converter',
    aboutTitle: 'Kotak statements in Excel',
    summary: [
      'Upload a Kotak Mahindra Bank statement PDF and get back an Excel workbook with one row for each transaction. The statement\'s columns stay separate, and amounts and balances come out as numbers you can total, sort and filter.',
      `Kotak's own app can also give you a statement as CSV or Excel while you can log in. ${ONLY_PDF}`,
    ],
    howToTitle: 'How to convert a Kotak Bank statement to Excel',
    steps: [
      'In the Kotak app, open the Statement section and tap Download.',
      'Choose the period; the app generates the statement, which you can then download.',
      'Or use Kotak\'s e-Statement request to have a statement for a chosen date range emailed to your registered address.',
      'If the PDF is locked, open it with its password in Chrome or Edge and use Print, then "Save as PDF", to make an unlocked copy.',
      UPLOAD_STEP,
    ],
    faqs: [
      ['Can\'t I download Excel from Kotak directly?', `For your own account, often yes: Kotak says statements can be downloaded in PDF, CSV or Excel format. ${ONLY_PDF}`],
      ['What is the password for a Kotak statement PDF?', 'Kotak\'s statement page does not give a password format. Use the instructions in the email that carries the statement; the formats quoted on other websites are not from Kotak and do not agree with one another.'],
      ...commonFaqs('Kotak'),
    ],
    sources: [
      { label: 'Kotak Mahindra Bank: How to Get & Download a Bank Statement Online', url: 'https://www.kotak.bank.in/en/stories-in-focus/accounts-deposits/savings-account/how-to-get-a-bank-statement-online.html' },
    ],
    related: bankLinks('/kotak-bank-statement-to-excel'),
  },
}
