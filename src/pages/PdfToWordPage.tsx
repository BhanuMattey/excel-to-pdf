import { FileType } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const PdfToWordPage = () => (
  <ConversionPage
    title="PDF to Word"
    description="Turn a PDF into a Word document you can edit, then download it as .docx."
    Icon={FileType}
    color="blue"
    serviceCall={pdfService.pdfToWord.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.pdf$/i, '.docx')}
  />
)

export default PdfToWordPage
