import LegalDocument, { type LegalSection } from '../components/shared/LegalDocument'

const sections: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    content: [
      'By accessing or using ExcelfromPDF ("Service"), you agree to be bound by these Terms of Service ("Terms").',
      'If you do not agree to these Terms, do not use the Service.',
      'These Terms apply to all users, including visitors, registered users, and paying customers.',
    ],
  },
  {
    id: 'service',
    title: 'Description of Service',
    content: [
      'ExcelfromPDF provides a platform for converting PDF documents to Excel spreadsheets.',
      'Web-based file upload and conversion with structured table extraction.',
      'API access for programmatic conversion (Pro and Team plans).',
      'Cloud storage for conversion history and audit trail.',
      'Support and documentation for all plan tiers.',
    ],
  },
  {
    id: 'accounts',
    title: 'User Accounts',
    content: [
      'To access certain features, you must create an account.',
      'You agree to provide accurate and complete information when registering.',
      'You are responsible for maintaining the security of your password.',
      'You accept responsibility for all activities that occur under your account.',
      'Notify us immediately of any unauthorized use of your account.',
      'We reserve the right to suspend or terminate accounts that violate these Terms.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use',
    content: [
      'You agree not to upload malicious files, malware, or harmful content.',
      'You agree not to violate any applicable laws or regulations.',
      'You agree not to infringe on intellectual property rights of third parties.',
      'You agree not to attempt to gain unauthorized access to our systems.',
      'You agree not to overload or disrupt the Service through automated abuse.',
      'You agree not to use the Service for any illegal activities.',
    ],
  },
  {
    id: 'payments',
    title: 'Subscription & Payments',
    content: [
      'Paid plans are billed monthly or annually in advance.',
      'By subscribing, you authorize us to charge your payment method on each billing date.',
      'Prices are subject to change with 30 days notice to existing subscribers.',
      'Refunds are available within 30 days of purchase if you are not satisfied.',
      'Cancellations take effect at the end of the current billing period.',
      'We use Razorpay for secure payment processing — we never store card details.',
    ],
  },
  {
    id: 'ip',
    title: 'Intellectual Property',
    content: [
      'The Service and its original content, features, and functionality are owned by ExcelfromPDF.',
      'Our platform is protected by international copyright, trademark, and intellectual property laws.',
      'You retain full rights to all files you upload and all converted outputs you download.',
      'You grant us no license to your content beyond what is necessary to provide the Service.',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy & Data',
    content: [
      'Your use of the Service is governed by our Privacy Policy.',
      'Uploaded and processed files are permanently deleted within 24 hours.',
      'We do not access or view the contents of your documents.',
      'Account data is stored securely and can be deleted on request at any time.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    content: [
      'The Service is provided "as is" without warranties of any kind, express or implied.',
      'We do not guarantee that the Service will be uninterrupted or error-free.',
      'We shall not be liable for any indirect, incidental, special, consequential, or punitive damages.',
      'Our total liability shall not exceed the amount you paid us in the past 12 months.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to Terms',
    content: [
      'We may modify these Terms at any time to reflect changes in our services or legal requirements.',
      'We will notify users of material changes via email or through a notice in the Service.',
      'Continued use of the Service after changes constitutes acceptance of the updated Terms.',
      'You may terminate your account at any time if you do not agree with the updated Terms.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    content: [
      'For questions about these Terms, contact us at support@excelfrompdf.com.',
      'We aim to respond to all legal inquiries within 5 business days.',
    ],
  },
]

const TermsPage = () => (
  <LegalDocument
    seo={{
      title: "Terms of Service — ExcelFromPDF",
      description: "Terms and conditions for using ExcelFromPDF's PDF to Excel conversion service.",
      canonical: "/terms",
    }}
    title="Terms of Service"
    updated="January 1, 2026"
    intro="Please read these Terms carefully before using ExcelfromPDF. These terms govern your access to and use of our service and form a binding agreement between you and ExcelfromPDF."
    sections={sections}
  />
)

export default TermsPage
