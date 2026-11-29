// Sample statement shown on the landing page's stage and in its fragments.
// Fictional supplier; the figures add up (TOTAL is the sum of Amount).

export type SplitKey = 'region' | 'status'

export type StageView =
  | { kind: 'pdf'; tilt: number; rotation: number }
  | { kind: 'grid'; sheets: 'multiple' | 'single' }
  | { kind: 'split'; by: SplitKey }

export const COLS: { key: string; label: string; w: number; align?: 'right' }[] = [
  { key: 'date', label: 'Date', w: 0.95 },
  { key: 'item', label: 'Item', w: 2.05 },
  { key: 'region', label: 'Region', w: 1.0 },
  { key: 'status', label: 'Status', w: 0.9 },
  { key: 'amount', label: 'Amount', w: 1.25, align: 'right' },
]

export const ROWS: string[][] = [
  ['02 Nov', 'Oak shelving, 4 units', 'North', 'Paid', '12,400.00'],
  ['05 Nov', 'Packing tape, 60 rolls', 'South', 'Paid', '1,860.00'],
  ['09 Nov', 'Pallet wrap', 'West', 'Due', '2,240.00'],
  ['12 Nov', 'Steel brackets, 200', 'North', 'Paid', '6,300.00'],
  ['16 Nov', 'Label printer', 'South', 'Due', '8,950.00'],
  ['21 Nov', 'Corrugated boxes, 500', 'West', 'Paid', '4,750.00'],
  ['24 Nov', 'Forklift service', 'North', 'Due', '7,200.00'],
  ['28 Nov', 'Safety gloves, 80 pairs', 'South', 'Paid', '4,510.00'],
]

export const TOTAL = '48,210.00'

// Pages two and three of the same statement, shown as the other worksheets.
export const GHOST_ROWS: string[][][] = [
  [
    ['01 Dec', 'Cable ties, 1,000', 'West', 'Paid', '640.00'],
    ['03 Dec', 'Shelf labels', 'North', 'Paid', '380.00'],
    ['06 Dec', 'Hand truck', 'South', 'Due', '2,150.00'],
    ['09 Dec', 'Stretch film, 40 rolls', 'West', 'Paid', '1,720.00'],
    ['11 Dec', 'Dock bumpers', 'North', 'Due', '3,480.00'],
    ['14 Dec', 'Bubble wrap', 'South', 'Paid', '910.00'],
    ['17 Dec', 'Barcode scanner', 'West', 'Paid', '2,600.00'],
    ['19 Dec', 'Pallet jack repair', 'North', 'Due', '1,150.00'],
  ],
  [
    ['05 Jan', 'Oak shelving, 2 units', 'South', 'Due', '6,200.00'],
    ['08 Jan', 'Packing tape, 30 rolls', 'North', 'Paid', '930.00'],
    ['12 Jan', 'Corner boards', 'West', 'Paid', '1,240.00'],
    ['15 Jan', 'Steel brackets, 120', 'South', 'Paid', '3,780.00'],
    ['19 Jan', 'Safety vests, 40', 'North', 'Due', '1,600.00'],
    ['22 Jan', 'Floor tape', 'West', 'Paid', '420.00'],
    ['26 Jan', 'Label rolls, 24', 'South', 'Paid', '1,310.00'],
    ['30 Jan', 'Forklift service', 'North', 'Due', '7,200.00'],
  ],
]

const rowsWhere = (col: number, value: string) =>
  ROWS.map((r, i) => (r[col] === value ? i : -1)).filter((i) => i >= 0)

// Header tint, body tint for each file a split produces.
export const SPLITS: Record<SplitKey, { groups: { file: string; rows: number[]; tint: [string, string] }[] }> = {
  region: {
    groups: [
      { file: 'North.xlsx', rows: rowsWhere(2, 'North'), tint: ['#c7e2cc', '#eef7ef'] },
      { file: 'South.xlsx', rows: rowsWhere(2, 'South'), tint: ['#dcebb0', '#f6faea'] },
      { file: 'West.xlsx', rows: rowsWhere(2, 'West'), tint: ['#ddd5c4', '#f7f4ee'] },
    ],
  },
  status: {
    groups: [
      { file: 'Paid.xlsx', rows: rowsWhere(3, 'Paid'), tint: ['#c7e2cc', '#eef7ef'] },
      { file: 'Due.xlsx', rows: rowsWhere(3, 'Due'), tint: ['#dcebb0', '#f6faea'] },
    ],
  },
}

export const ROW_H = 0.42
export const GAP = 0.05
