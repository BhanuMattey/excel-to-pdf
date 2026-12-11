// PDF tools that run entirely in the browser with pdf-lib: nothing is uploaded.
// Pure functions over bytes, so they also run under Node for tests.
import { PDFDocument } from 'pdf-lib'

export class ToolInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ToolInputError'
  }
}

async function load(bytes: Uint8Array | ArrayBuffer, name = 'This file'): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false })
  } catch (err) {
    const msg = err instanceof Error ? err.message : ''
    if (/encrypt/i.test(msg)) throw new ToolInputError(`${name} is password-protected. Open it, save an unlocked copy, and try again.`)
    throw new ToolInputError(`${name} could not be read as a PDF.`)
  }
}

export async function countPages(bytes: Uint8Array | ArrayBuffer, name?: string): Promise<number> {
  return (await load(bytes, name)).getPageCount()
}

/** Joins PDFs in the order given into one document. */
export async function mergePdfs(inputs: { name: string; bytes: Uint8Array | ArrayBuffer }[]): Promise<Uint8Array> {
  if (inputs.length < 2) throw new ToolInputError('Add at least two PDFs to merge.')
  const out = await PDFDocument.create()
  for (const input of inputs) {
    const src = await load(input.bytes, input.name)
    const pages = await out.copyPages(src, src.getPageIndices())
    pages.forEach((p) => out.addPage(p))
  }
  return out.save()
}

export type PageRange = [number, number]

/**
 * Reads "1-3, 5, 8-10" into 1-based inclusive ranges. Returns an error message
 * instead of throwing, so a form can show it as the person types.
 */
export function parseRanges(text: string, pageCount: number): { ranges: PageRange[] } | { error: string } {
  const parts = text.split(/[,;\s]+/).map((p) => p.trim()).filter(Boolean)
  if (!parts.length) return { error: 'Type the pages to keep, for example 1-3, 5.' }
  const ranges: PageRange[] = []
  for (const part of parts) {
    const m = part.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
    if (!m) return { error: `"${part}" is not a page or a range like 2-4.` }
    const from = Number(m[1])
    const to = m[2] ? Number(m[2]) : from
    if (from < 1 || to < 1) return { error: 'Pages start at 1.' }
    if (from > to) return { error: `${part} runs backwards; write it as ${to}-${from}.` }
    if (to > pageCount) return { error: `This PDF has ${pageCount} page${pageCount === 1 ? '' : 's'}; ${part} goes past the end.` }
    ranges.push([from, to])
  }
  return { ranges }
}

/** One new PDF for each range, in the order the ranges were given. */
export async function splitPdf(bytes: Uint8Array | ArrayBuffer, ranges: PageRange[], name?: string): Promise<Uint8Array[]> {
  const src = await load(bytes, name)
  const outputs: Uint8Array[] = []
  for (const [from, to] of ranges) {
    const doc = await PDFDocument.create()
    const indices = Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i)
    const pages = await doc.copyPages(src, indices)
    pages.forEach((p) => doc.addPage(p))
    outputs.push(await doc.save())
  }
  return outputs
}

/** Every page as its own range: [[1,1], [2,2], ...]. */
export const everyPage = (pageCount: number): PageRange[] =>
  Array.from({ length: pageCount }, (_, i) => [i + 1, i + 1] as PageRange)

export type ImageKind = 'jpg' | 'png'
export type PageSize = 'fit' | 'a4' | 'letter'

const PAGE_POINTS: Record<Exclude<PageSize, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
}

/**
 * One page per image, in order. "fit" makes each page the size of its image;
 * A4 and Letter place the image centred inside a margin, turning the page to
 * landscape for wide images.
 */
export async function imagesToPdf(
  images: { name: string; kind: ImageKind; bytes: Uint8Array | ArrayBuffer }[],
  opts: { pageSize: PageSize; marginPt: number } = { pageSize: 'a4', marginPt: 24 },
): Promise<Uint8Array> {
  if (!images.length) throw new ToolInputError('Add at least one image.')
  const doc = await PDFDocument.create()
  for (const img of images) {
    let embedded
    try {
      embedded = img.kind === 'png' ? await doc.embedPng(img.bytes) : await doc.embedJpg(img.bytes)
    } catch {
      throw new ToolInputError(`${img.name} could not be read as an image.`)
    }
    const { width, height } = embedded
    if (opts.pageSize === 'fit') {
      const page = doc.addPage([width, height])
      page.drawImage(embedded, { x: 0, y: 0, width, height })
      continue
    }
    let [pw, ph] = PAGE_POINTS[opts.pageSize]
    if (width > height) [pw, ph] = [ph, pw]
    const m = Math.max(0, opts.marginPt)
    const scale = Math.min((pw - 2 * m) / width, (ph - 2 * m) / height, 1)
    const w = width * scale
    const h = height * scale
    const page = doc.addPage([pw, ph])
    page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h })
  }
  return doc.save()
}
