import { FileSpreadsheet } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService } from '../services/api'

const ExcelToPdfPage = () => (
  <ConversionPage
    title="Excel to PDF"
    description="Lay out .xlsx, .xls and .xlsm workbooks as clean PDF pages, ready to send or print."
    Icon={FileSpreadsheet}
    color="green"
    serviceCall={pdfService.excelToPdf.bind(pdfService)}
    getOutputName={(name) => name.replace(/\.(xlsx|xls|xlsm)$/i, '_converted.pdf')}
    fileType="excel"
    maxSizeMB={5}
  />
)

export default ExcelToPdfPage
