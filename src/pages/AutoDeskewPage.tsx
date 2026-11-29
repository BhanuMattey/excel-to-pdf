import { AlignVerticalJustifyCenter } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const AutoDeskewPage = () => (
  <ConversionPage
    title="Auto Deskew PDF"
    description="Measures how far each scanned page is tilted and turns it back to level."
    Icon={AlignVerticalJustifyCenter}
    color="blue"
    serviceCall={pdfService.autoDeskewPdf.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.pdf$/i, '_deskewed.pdf')}
  />
)

export default AutoDeskewPage
