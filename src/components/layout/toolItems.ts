import {
  AlignVerticalJustifyCenter,
  Combine,
  FileImage,
  FileInput,
  FileSpreadsheet,
  FileStack,
  FileText,
  FileType,
  Landmark,
  Merge,
  Receipt,
  ScanLine,
  Scissors,
  Sheet,
  SplitSquareHorizontal,
  Table2,
  type LucideIcon,
} from 'lucide-react'

export type ToolGroup = 'PDF to Excel' | 'PDF tools' | 'Excel tools' | 'Office documents'

/**
 * free: runs in the browser, nothing uploaded, no limit and no account.
 * pro: runs on the conversion servers; free to try within the free
 * conversions, unlimited on Pro.
 */
export type ToolTier = 'free' | 'pro'

export interface ToolItem {
  id: string
  title: string
  description: string
  formats: string
  group: ToolGroup
  tier: ToolTier
  path: string
  icon: LucideIcon
}

export const toolItems: ToolItem[] = [
  { id: 'pdf-to-excel', title: 'PDF to Excel', description: 'Tables from statements, invoices and reports', formats: '.pdf → .xlsx', group: 'PDF to Excel', tier: 'pro', path: '/', icon: FileText },
  { id: 'bank-statement-to-excel', title: 'Bank Statement to Excel', description: 'Every transaction as a row you can sort and sum', formats: '.pdf → .xlsx', group: 'PDF to Excel', tier: 'pro', path: '/bank-statement-to-excel', icon: Landmark },
  { id: 'invoice-to-excel', title: 'Invoice to Excel', description: 'Line items and GST columns as rows', formats: '.pdf → .xlsx', group: 'PDF to Excel', tier: 'pro', path: '/invoice-to-excel', icon: Receipt },
  { id: 'image-to-excel', title: 'Image to Excel', description: 'A photo or screenshot of a table, read with OCR', formats: '.jpg → .xlsx', group: 'PDF to Excel', tier: 'pro', path: '/image-to-excel', icon: FileImage },
  { id: 'pdf-to-csv', title: 'PDF to CSV', description: 'Tables as one plain list for any import', formats: '.pdf → .csv', group: 'PDF to Excel', tier: 'pro', path: '/pdf-to-csv', icon: Sheet },

  { id: 'merge-pdf', title: 'Merge PDF', description: 'Join several PDFs into one, in your order', formats: '.pdf → .pdf', group: 'PDF tools', tier: 'free', path: '/merge-pdf', icon: Merge },
  { id: 'split-pdf', title: 'Split PDF', description: 'Page ranges, or every page, as separate files', formats: '.pdf → .pdf', group: 'PDF tools', tier: 'free', path: '/split-pdf', icon: Scissors },
  { id: 'jpg-to-pdf', title: 'JPG to PDF', description: 'Photos and scans as one PDF, a page each', formats: '.jpg → .pdf', group: 'PDF tools', tier: 'free', path: '/jpg-to-pdf', icon: FileStack },
  { id: 'auto-correct', title: 'Auto Correct Pages', description: 'Turns sideways and upside-down pages upright', formats: '.pdf → .pdf', group: 'PDF tools', tier: 'pro', path: '/auto-correct', icon: ScanLine },
  { id: 'auto-deskew', title: 'Auto Deskew Pages', description: 'Straightens pages scanned at an angle', formats: '.pdf → .pdf', group: 'PDF tools', tier: 'pro', path: '/auto-deskew', icon: AlignVerticalJustifyCenter },

  { id: 'csv-to-excel', title: 'CSV to Excel', description: 'Numbers as numbers, leading zeros kept', formats: '.csv → .xlsx', group: 'Excel tools', tier: 'free', path: '/csv-to-excel', icon: Table2 },
  { id: 'merge-excel', title: 'Merge Excel Files', description: 'Stack monthly files into one sheet, formatting kept', formats: '.xlsx → .xlsx', group: 'Excel tools', tier: 'free', path: '/merge-excel', icon: Combine },
  { id: 'split-excel', title: 'Split Excel', description: 'One file for each value in the column you choose', formats: '.xlsx → .zip', group: 'Excel tools', tier: 'pro', path: '/split-excel', icon: SplitSquareHorizontal },

  { id: 'excel-to-pdf', title: 'Excel to PDF', description: 'Workbooks laid out as printable pages', formats: '.xlsx → .pdf', group: 'Office documents', tier: 'pro', path: '/excel-to-pdf', icon: FileSpreadsheet },
  { id: 'pdf-to-word', title: 'PDF to Word', description: 'Editable documents from PDFs', formats: '.pdf → .docx', group: 'Office documents', tier: 'pro', path: '/pdf-to-word', icon: FileType },
  { id: 'word-to-pdf', title: 'Word to PDF', description: 'Documents ready to send and print', formats: '.docx → .pdf', group: 'Office documents', tier: 'pro', path: '/word-to-pdf', icon: FileInput },
]

export const toolGroups: ToolGroup[] = ['PDF to Excel', 'PDF tools', 'Excel tools', 'Office documents']

export const freeTools = toolItems.filter((t) => t.tier === 'free')
export const proTools = toolItems.filter((t) => t.tier === 'pro')
