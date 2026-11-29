import { SignupForm } from '../components/auth'
import AuthLayout from '../components/auth/AuthLayout'
import SEO from '../components/SEO'

const SignupPage = () => (
  <>
    <SEO
      title="Create Account — ExcelFromPDF"
      description="Sign up free and get 5 PDF to Excel conversions. No credit card required."
      canonical="/signup"
      noindex={true}
    />
    <AuthLayout
      title="Start free."
      points={['Two more conversions than without an account', 'Your conversion history saved', 'Upgrade to Pro only if you need it']}
    >
      <SignupForm />
    </AuthLayout>
  </>
)

export default SignupPage
