import type { CSSProperties } from 'react'
import {
  AlignVerticalJustifyCenter,
  FileSpreadsheet,
  FileText,
  FileInput,
  FileType,
  Landmark,
  ScanLine,
  SplitSquareHorizontal,
} from 'lucide-react'

export type ToolGroup = 'Convert' | 'Clean up scans' | 'Organise'

export const toolItems = [
  {
    id: 'pdf-to-excel',
    title: 'PDF to Excel',
    description: 'Tables from statements, invoices and reports',
    formats: '.pdf → .xlsx',
    group: 'Convert' as ToolGroup,
    path: '/',
    icon: FileText,
    tone: 'green',
  },
  {
    id: 'bank-statement-to-excel',
    title: 'Bank Statement to Excel',
    description: 'Every transaction as a row you can sort and sum',
    formats: '.pdf → .xlsx',
    group: 'Convert' as ToolGroup,
    path: '/bank-statement-to-excel',
    icon: Landmark,
    tone: 'green',
  },
  {
    id: 'excel-to-pdf',
    title: 'Excel to PDF',
    description: 'Workbooks laid out as printable pages',
    formats: '.xlsx → .pdf',
    group: 'Convert' as ToolGroup,
    path: '/excel-to-pdf',
    icon: FileSpreadsheet,
    tone: 'green',
  },
  {
    id: 'pdf-to-word',
    title: 'PDF to Word',
    description: 'Editable documents from PDFs',
    formats: '.pdf → .docx',
    group: 'Convert' as ToolGroup,
    path: '/pdf-to-word',
    icon: FileType,
    tone: 'green',
  },
  {
    id: 'word-to-pdf',
    title: 'Word to PDF',
    description: 'Documents ready to send and print',
    formats: '.docx → .pdf',
    group: 'Convert' as ToolGroup,
    path: '/word-to-pdf',
    icon: FileInput,
    tone: 'green',
  },
  {
    id: 'auto-correct',
    title: 'Auto Correct Pages',
    description: 'Turns sideways and upside-down pages upright',
    formats: '.pdf → .pdf',
    group: 'Clean up scans' as ToolGroup,
    path: '/auto-correct',
    icon: ScanLine,
    tone: 'green',
  },
  {
    id: 'auto-deskew',
    title: 'Auto Deskew Pages',
    description: 'Straightens pages scanned at an angle',
    formats: '.pdf → .pdf',
    group: 'Clean up scans' as ToolGroup,
    path: '/auto-deskew',
    icon: AlignVerticalJustifyCenter,
    tone: 'green',
  },
  {
    id: 'split-excel',
    title: 'Split Excel',
    description: 'One file for each value in the column you choose',
    formats: '.xlsx → .zip',
    group: 'Organise' as ToolGroup,
    path: '/split-excel',
    icon: SplitSquareHorizontal,
    tone: 'green',
  },
]

export const toolGroups: ToolGroup[] = ['Convert', 'Clean up scans', 'Organise']

// Kept for older components; every tool now shares the one accent.
const flat = {
  boxStyle: { background: 'var(--accent, #17603f)' } as CSSProperties,
  card: 'hover:bg-[var(--surface)]',
  border: 'border-transparent',
}
export const toolToneClasses: Record<string, { boxStyle: CSSProperties; card: string; border: string }> = {
  green: flat, blue: flat, violet: flat, cyan: flat, emerald: flat, indigo: flat,
}
