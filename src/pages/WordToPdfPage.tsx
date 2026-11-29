import { FileInput } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const WordToPdfPage = () => (
  <ConversionPage
    title="Word to PDF"
    description="Turn .docx, .doc, .rtf and .odt documents into PDFs that look the same on every screen."
    Icon={FileInput}
    color="blue"
    serviceCall={pdfService.wordToPdf.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.(docx|doc|rtf|odt)$/i, '.pdf')}
    fileType="word"
    maxSizeMB={5}
  />
)

export default WordToPdfPage
