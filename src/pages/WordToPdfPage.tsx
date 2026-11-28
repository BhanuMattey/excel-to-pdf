import { FileInput } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const WordToPdfPage = () => (
  <ConversionPage
    title="Convert Word to PDF"
    description="Convert Word documents (.docx, .doc, .rtf, .odt) to PDF in seconds."
    Icon={FileInput}
    color="blue"
    serviceCall={pdfService.wordToPdf.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.(docx|doc|rtf|odt)$/i, '.pdf')}
    fileType="word"
    maxSizeMB={5}
  />
)

export default WordToPdfPage
