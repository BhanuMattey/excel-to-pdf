import { FileImage } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService, type ProgressFn } from '../services/api'
import { toEmbeddable } from '../tools/browserFiles'

// Each image is placed on an A4 page in the browser, then the PDF goes
// through the same OCR and table extraction as PDF to Excel.
const imagesToExcel = async (files: File[], onProgress: ProgressFn) => {
  const { imagesToPdf } = await import('../tools/pdfTools')
  const pdfs = await Promise.all(files.map(async (f) => {
    const pdf = await imagesToPdf([await toEmbeddable(f)], { pageSize: 'a4', marginPt: 0 })
    return new File([pdf as Uint8Array<ArrayBuffer>], f.name.replace(/\.[^.]+$/, '.pdf'), { type: 'application/pdf' })
  }))
  return pdfService.convertPdfToExcel(pdfs, onProgress, { sheetMode: 'single' })
}

const ImageToExcelPage = () => (
  <ConversionPage
    title="Image to Excel"
    description="Photograph a table, a receipt or a printed statement and get it back as an Excel sheet. OCR reads the image; numbers come out as numbers."
    Icon={FileImage}
    color="green"
    serviceCall={imagesToExcel}
    getOutputName={(name) => name.replace(/\.[^.]+$/, '.xlsx')}
    fileType="image"
    facts={[
      ['Accepts', '.jpg, .png and .webp photos or screenshots'],
      ['Returns', '.xlsx, one workbook for each image'],
      ['Free', 'Up to 5 MB an image'],
      ['Pro', 'Up to 50 MB an image, with the more accurate OCR'],
      ['Kept', 'Deleted from our servers after 24 hours'],
    ]}
  />
)

export default ImageToExcelPage
