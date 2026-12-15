import { gooeyToast } from 'goey-toast'

// The one way the site shows a toast (goey-toast, mounted in AppProviders).
// Keeps the short call style the pages already use: toast(msg), toast.success(msg), toast.error(msg).
interface ToastOptions {
  duration?: number
  description?: string
}

const toast = (message: string, options: ToastOptions = {}) => gooeyToast(message, options)
toast.success = (message: string, options: ToastOptions = {}) => gooeyToast.success(message, options)
toast.error = (message: string, options: ToastOptions = {}) => gooeyToast.error(message, options)
toast.warning = (message: string, options: ToastOptions = {}) => gooeyToast.warning(message, options)
toast.info = (message: string, options: ToastOptions = {}) => gooeyToast.info(message, options)
toast.dismiss = (id?: string | number) => gooeyToast.dismiss(id)

export default toast
