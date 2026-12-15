import { LoginForm } from '../components/auth'
import AuthLayout from '../components/auth/AuthLayout'
import SEO from '../components/SEO'

const LoginPage = () => (
  <>
    <SEO
      title="Sign In — ExcelFromPDF"
      description="Sign in to your ExcelFromPDF account to access your conversion history and Pro features."
      canonical="/login"
      noindex={true}
    />
    <AuthLayout
      title="Your workbooks, where you left them."
      points={['Your conversion history, ready to download again', 'Your plan and invoices in one place', 'Every tool, with the same three steps']}
    >
      <LoginForm />
    </AuthLayout>
  </>
)

export default LoginPage
