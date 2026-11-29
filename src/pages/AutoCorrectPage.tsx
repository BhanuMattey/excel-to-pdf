import { ScanLine } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const AutoCorrectPage = () => (
  <ConversionPage
    title="Auto Correct PDF"
    description="Finds the pages that are sideways or upside down and turns each one the right way up."
    Icon={ScanLine}
    color="purple"
    serviceCall={pdfService.autoCorrectPdf.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.pdf$/i, '_corrected.pdf')}
  />
)

export default AutoCorrectPage
