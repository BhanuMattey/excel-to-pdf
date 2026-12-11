// Run with: npm run test:tools
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument } from 'pdf-lib'
import * as XLSX from 'xlsx'
import { countPages, everyPage, imagesToPdf, mergePdfs, parseRanges, splitPdf, ToolInputError } from '../src/tools/pdfTools'
import { csvsToWorkbook, detectDelimiter, mergeWorkbooks, parseCsv, sheetName, toCell, workbookToCsv } from '../src/tools/sheetTools'

async function pdfWith(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 300])
  return doc.save()
}

// 1x1 PNG and a 2x1 JPEG.
const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
const JPG = Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAIBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=', 'base64'))

test('mergePdfs keeps every page in order', async () => {
  const out = await mergePdfs([{ name: 'a', bytes: await pdfWith(2) }, { name: 'b', bytes: await pdfWith(3) }])
  const doc = await PDFDocument.load(out)
  assert.equal(doc.getPageCount(), 5)
  assert.deepEqual(doc.getPages().map((p) => Math.round(p.getWidth())), [200, 201, 200, 201, 202])
})

test('mergePdfs needs two files and names an unreadable one', async () => {
  await assert.rejects(mergePdfs([{ name: 'a', bytes: await pdfWith(1) }]), ToolInputError)
  await assert.rejects(mergePdfs([{ name: 'a', bytes: await pdfWith(1) }, { name: 'bad.pdf', bytes: new Uint8Array([1, 2, 3]) }]), /bad\.pdf/)
})

test('parseRanges reads pages and ranges and explains mistakes', () => {
  assert.deepEqual(parseRanges('1-3, 5', 8), { ranges: [[1, 3], [5, 5]] })
  assert.deepEqual(parseRanges(' 2 ;7-8 ', 8), { ranges: [[2, 2], [7, 8]] })
  assert.match((parseRanges('4-2', 8) as { error: string }).error, /backwards/)
  assert.match((parseRanges('9', 8) as { error: string }).error, /8 pages/)
  assert.match((parseRanges('a', 8) as { error: string }).error, /not a page/)
  assert.ok('error' in parseRanges('', 8))
})

test('splitPdf makes one file per range', async () => {
  const src = await pdfWith(5)
  const parts = await splitPdf(src, [[1, 2], [5, 5]])
  assert.equal(parts.length, 2)
  assert.equal(await countPages(parts[0]), 2)
  assert.equal(await countPages(parts[1]), 1)
  assert.equal((await splitPdf(src, everyPage(5))).length, 5)
})

test('imagesToPdf makes a page per image', async () => {
  const fit = await PDFDocument.load(await imagesToPdf([{ name: 'p.png', kind: 'png', bytes: PNG }, { name: 'j.jpg', kind: 'jpg', bytes: JPG }], { pageSize: 'fit', marginPt: 0 }))
  assert.equal(fit.getPageCount(), 2)
  assert.equal(fit.getPage(1).getWidth(), 2)
  const a4 = await PDFDocument.load(await imagesToPdf([{ name: 'j.jpg', kind: 'jpg', bytes: JPG }], { pageSize: 'a4', marginPt: 24 }))
  assert.equal(Math.round(a4.getPage(0).getWidth()), 842) // wide image turns the page to landscape
  await assert.rejects(imagesToPdf([{ name: 'x.png', kind: 'png', bytes: new Uint8Array([0]) }]), /x\.png/)
})

test('parseCsv handles quotes, embedded separators and newlines', () => {
  const rows = parseCsv('﻿name,amount\r\n"Rao, Asha","1,250.50"\n"say ""hi""\nthere",3\n', ',')
  assert.deepEqual(rows, [['name', 'amount'], ['Rao, Asha', '1,250.50'], ['say "hi"\nthere', '3']])
})

test('detectDelimiter finds semicolons and tabs', () => {
  assert.equal(detectDelimiter('a;b;c\n1;2;3'), ';')
  assert.equal(detectDelimiter('a\tb\n1\t2'), '\t')
  assert.equal(detectDelimiter('a,b\n1,2'), ',')
})

test('toCell keeps identifiers as text and numbers as numbers', () => {
  assert.equal(toCell('1250.5'), 1250.5)
  assert.equal(toCell('1,250.50'), 1250.5)
  assert.equal(toCell('-42'), -42)
  assert.equal(toCell('007'), '007')
  assert.equal(toCell('1234567890123456'), '1234567890123456')
  assert.equal(toCell('12/03/2026'), '12/03/2026')
  assert.equal(toCell(''), null)
})

test('sheetName is short, legal and unique', () => {
  const taken = new Set<string>()
  assert.equal(sheetName('sales/2026:Q1.csv', taken), 'sales 2026 Q1')
  assert.equal(sheetName('sales/2026:Q1.csv', taken), 'sales 2026 Q1 (2)')
  assert.ok(sheetName('x'.repeat(40), taken).length <= 31)
})

test('csvsToWorkbook writes one typed sheet per file', () => {
  const book = XLSX.read(csvsToWorkbook([{ name: 'a.csv', text: 'n,v\nx,5' }, { name: 'b.csv', text: 'k;w\ny;6' }]), { type: 'array' })
  assert.deepEqual(book.SheetNames, ['a', 'b'])
  assert.equal(book.Sheets.a.B2.v, 5)
  assert.equal(book.Sheets.a.B2.t, 'n')
  assert.equal(book.Sheets.b.B2.v, 6)
})

function book(rows: unknown[][], name = 'Sheet1'): Uint8Array {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name)
  return new Uint8Array(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }))
}

test('mergeWorkbooks stacks rows under one header with the source file', () => {
  const out = XLSX.read(mergeWorkbooks([
    { name: 'jan.xlsx', data: book([['Item', 'Qty'], ['A', 1]]) },
    { name: 'feb.xlsx', data: book([['Item', 'Qty'], ['B', 2], ['C', 3]]) },
  ], 'stack'), { type: 'array' })
  const rows = XLSX.utils.sheet_to_json(out.Sheets.Merged, { header: 1 })
  assert.deepEqual(rows, [['Source file', 'Item', 'Qty'], ['jan.xlsx', 'A', 1], ['feb.xlsx', 'B', 2], ['feb.xlsx', 'C', 3]])
})

test('mergeWorkbooks keeps every sheet with unique names', () => {
  const out = XLSX.read(mergeWorkbooks([
    { name: 'a.xlsx', data: book([['x']]) },
    { name: 'a.xlsx', data: book([['y']]) },
  ], 'sheets'), { type: 'array' })
  assert.deepEqual(out.SheetNames, ['a', 'a (2)'])
})

test('workbookToCsv reads the first sheet', () => {
  assert.equal(workbookToCsv(book([['a', 'b'], [1, 2]])).trim(), 'a,b\n1,2')
})
