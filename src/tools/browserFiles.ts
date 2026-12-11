// Browser-only helpers for the free tools: images a PDF can embed, and zips.
import type { ImageKind } from './pdfTools'
import { ToolInputError } from './pdfTools'

/** JPEG and PNG go in as they are; WebP, GIF and BMP are redrawn as JPEG first. */
export async function toEmbeddable(file: File): Promise<{ name: string; kind: ImageKind; bytes: Uint8Array }> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) return { name: file.name, kind: 'jpg', bytes }
  if (file.type === 'image/png' || /\.png$/i.test(file.name)) return { name: file.name, kind: 'png', bytes }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new ToolInputError(`${file.name} could not be opened as an image.`)
  }
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ToolInputError('This browser cannot convert images.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) throw new ToolInputError(`${file.name} could not be converted.`)
  return { name: file.name, kind: 'jpg', bytes: new Uint8Array(await blob.arrayBuffer()) }
}

/** Packs several outputs into one .zip, so one click downloads them all. */
export async function zipFiles(files: { name: string; data: Uint8Array }[]): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const used = new Set<string>()
  for (const f of files) {
    let name = f.name
    for (let n = 2; used.has(name); n++) name = f.name.replace(/(\.[^.]+)?$/, ` (${n})$1`)
    used.add(name)
    zip.file(name, f.data)
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
}

export const PDF_BLOB = (data: Uint8Array) => new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
export const XLSX_BLOB = (data: Uint8Array) => new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
