import React, { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import LandingPage from './pages/LandingPage'
import PdfPasswordDialog from './components/upload/PdfPasswordDialog'
import { bankStatementPaths } from './content/bankPaths'

// Mounts analytics only after the browser is idle so they never compete
// with rendering the page itself.
function DeferredAnalytics() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const start = () => {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(() => setReady(true), { timeout: 5000 })
      } else {
        setTimeout(() => setReady(true), 3000)
      }
    }
    if (document.readyState === 'complete') start()
    else {
      window.addEventListener('load', start, { once: true })
      return () => window.removeEventListener('load', start)
    }
  }, [])
  if (!ready) return null
  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  )
}

// A lazy page that can also be loaded ahead of rendering. main.tsx preloads
// the current route when the page was prerendered, so React replaces the
// prerendered HTML with the same page instead of flashing the spinner.
type PageModule = { default: React.ComponentType<any> }
function lazyPage(load: () => Promise<PageModule>) {
  let loaded: React.ComponentType<any> | null = null
  const preload = () => load().then((m) => { loaded = m.default; return m })
  const Lazy = lazy(preload)
  const Page = (props: any) => (loaded ? React.createElement(loaded, props) : <Lazy {...props} />)
  return Object.assign(Page, { preload })
}

const AppProviders = lazyPage(() => import('./AppProviders'))
const LoginPage = lazyPage(() => import('./pages/LoginPage'))
const SignupPage = lazyPage(() => import('./pages/SignupPage'))
const ProtectedDashboardRoute = lazyPage(() => import('./pages/ProtectedDashboardRoute'))
const PricingPage = lazyPage(() => import('./pages/PricingPage'))
const CheckoutPage = lazyPage(() => import('./pages/CheckoutPage'))
const PrivacyPage = lazyPage(() => import('./pages/PrivacyPage'))
const TermsPage = lazyPage(() => import('./pages/TermsPage'))
const DeleteAccountPage = lazyPage(() => import('./pages/DeleteAccountPage'))
const ContactPage = lazyPage(() => import('./pages/ContactPage'))
const BlogPage = lazyPage(() => import('./pages/BlogPage'))
const BlogPostPage = lazyPage(() => import('./pages/BlogPostPage'))
const ForgotPasswordPage = lazyPage(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazyPage(() => import('./pages/ResetPasswordPage'))
const AutoCorrectPage = lazyPage(() => import('./pages/AutoCorrectPage'))
const AutoDeskewPage = lazyPage(() => import('./pages/AutoDeskewPage'))
const SplitExcelPage = lazyPage(() => import('./pages/SplitExcelPage'))
const ExcelToPdfPage = lazyPage(() => import('./pages/ExcelToPdfPage'))
const PdfToWordPage = lazyPage(() => import('./pages/PdfToWordPage'))
const WordToPdfPage = lazyPage(() => import('./pages/WordToPdfPage'))
const BankStatementPage = lazyPage(() => import('./pages/BankStatementPage'))
const InvoiceToExcelPage = lazyPage(() => import('./pages/InvoiceToExcelPage'))
const ImageToExcelPage = lazyPage(() => import('./pages/ImageToExcelPage'))
const PdfToCsvPage = lazyPage(() => import('./pages/PdfToCsvPage'))
const MergePdfPage = lazyPage(() => import('./pages/MergePdfPage'))
const SplitPdfPage = lazyPage(() => import('./pages/SplitPdfPage'))
const JpgToPdfPage = lazyPage(() => import('./pages/JpgToPdfPage'))
const CsvToExcelPage = lazyPage(() => import('./pages/CsvToExcelPage'))
const MergeExcelPage = lazyPage(() => import('./pages/MergeExcelPage'))
const ToolsPage = lazyPage(() => import('./pages/ToolsPage'))
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'))

// The tools added in December 2026, by path. Free ones run in the browser.
const newToolPages: Record<string, ReturnType<typeof lazyPage>> = {
  '/invoice-to-excel': InvoiceToExcelPage, '/image-to-excel': ImageToExcelPage, '/pdf-to-csv': PdfToCsvPage,
  '/merge-pdf': MergePdfPage, '/split-pdf': SplitPdfPage, '/jpg-to-pdf': JpgToPdfPage,
  '/csv-to-excel': CsvToExcelPage, '/merge-excel': MergeExcelPage,
  '/tools': ToolsPage,
}

const routePages: Record<string, { preload: () => Promise<unknown> }> = {
  '/blog': BlogPage, '/pricing': PricingPage, '/privacy': PrivacyPage, '/terms': TermsPage,
  '/delete-account': DeleteAccountPage, '/contact': ContactPage, '/auto-correct': AutoCorrectPage,
  '/auto-deskew': AutoDeskewPage, '/excel-to-pdf': ExcelToPdfPage, '/pdf-to-word': PdfToWordPage,
  '/word-to-pdf': WordToPdfPage, '/split-excel': SplitExcelPage,
  ...Object.fromEntries(bankStatementPaths.map((p) => [p, BankStatementPage])),
  ...newToolPages,
  '/404': NotFoundPage,
}

/** Loads the code a prerendered route needs, so the first client render matches it. */
export function preloadRoute(pathname: string): Promise<unknown> {
  const page = pathname.startsWith('/blog/') ? BlogPostPage : routePages[pathname]
  if (!page) return Promise.resolve()
  return Promise.all([page.preload(), pathname.startsWith('/blog') ? null : AppProviders.preload()])
}

const withProviders = (element: React.ReactNode) => (
  <AppProviders>{element}</AppProviders>
)

function App() {
  return (
    <>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/pricing" element={withProviders(<PricingPage />)} />
          <Route path="/checkout" element={withProviders(<CheckoutPage />)} />
          <Route path="/login" element={withProviders(<LoginPage />)} />
          <Route path="/signup" element={withProviders(<SignupPage />)} />
          <Route path="/forgot-password" element={withProviders(<ForgotPasswordPage />)} />
          <Route path="/reset-password" element={withProviders(<ResetPasswordPage />)} />
          <Route path="/privacy" element={withProviders(<PrivacyPage />)} />
          <Route path="/terms" element={withProviders(<TermsPage />)} />
          <Route path="/delete-account" element={withProviders(<DeleteAccountPage />)} />
          <Route path="/contact" element={withProviders(<ContactPage />)} />
          <Route path="/auto-correct" element={withProviders(<AutoCorrectPage />)} />
          <Route path="/auto-deskew" element={withProviders(<AutoDeskewPage />)} />
          {bankStatementPaths.map((p) => (
            <Route key={p} path={p} element={withProviders(<BankStatementPage />)} />
          ))}
          <Route path="/excel-to-pdf" element={withProviders(<ExcelToPdfPage />)} />
          <Route path="/pdf-to-word" element={withProviders(<PdfToWordPage />)} />
          <Route path="/word-to-pdf" element={withProviders(<WordToPdfPage />)} />
          <Route path="/split-excel" element={withProviders(<SplitExcelPage />)} />
          {Object.entries(newToolPages).map(([p, Page]) => (
            <Route key={p} path={p} element={withProviders(<Page />)} />
          ))}
          <Route path="/dashboard" element={withProviders(<ProtectedDashboardRoute />)} />
          <Route path="/profile" element={<Navigate to="/dashboard#profile" replace />} />
          <Route path="*" element={withProviders(<NotFoundPage />)} />
        </Routes>
      </Suspense>
      <PdfPasswordDialog />
      <DeferredAnalytics />
    </>
  )
}

export default App
