import AppProviders from '../../AppProviders'
import UploadBox from './UploadBox'
import type { SheetMode } from '../../services/api'

const UploadBoxWithProviders = (props: { openOnMount?: boolean; sheetMode?: SheetMode; onSheetMode?: (m: SheetMode) => void }) => (
  <AppProviders>
    <UploadBox {...props} />
  </AppProviders>
)

export default UploadBoxWithProviders
