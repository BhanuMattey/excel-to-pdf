import LegalDocument, { type LegalSection } from '../components/shared/LegalDocument'

const sections: LegalSection[] = [
  {
    id: 'information',
    title: 'Information We Collect',
    content: [
      'We collect information you provide directly to us, such as when you create an account, upload files, or contact us for support.',
      'Account information: email address, name, and hashed password.',
      'Files you upload for conversion — processed in memory and never stored longer than 24 hours.',
      'Usage data and conversion history for your dashboard.',
      'For free conversions, a salted one-way hash of your IP address. We use it only to apply the free-tier limits (for example, 3 conversions every 24 hours without an account) and to stop the same person from resetting them, for instance with a private browsing window. We never store your IP address itself.',
      'Payment information processed securely by Razorpay (website) or Google Play (ExcelFromPDF Android app) — we never store card details.',
      'Communications with our support team.',
    ],
  },
  {
    id: 'usage',
    title: 'How We Use Your Information',
    content: [
      'Provide, maintain, and improve our conversion services.',
      'Process your file conversions accurately and return the output.',
      'Send you technical notices and support messages.',
      'Respond to your comments and questions.',
      'Monitor and analyze trends to improve reliability.',
      'Detect and prevent fraudulent or abusive activity.',
    ],
  },
  {
    id: 'security',
    title: 'File Security & Deletion',
    content: [
      'All uploaded files are encrypted using 256-bit SSL during transfer and at rest.',
      'Uploaded and processed files are permanently deleted within 24 hours.',
      'We never access or view the contents of your documents.',
      'Files are processed in isolated, ephemeral environments.',
      'No document data is ever shared with third parties for advertising.',
    ],
  },
  {
    id: 'retention',
    title: 'Data Retention',
    content: [
      'Account information is retained for as long as your account is active.',
      'Conversion history and metadata are retained for 90 days.',
      'The hashed IP address recorded with a free conversion is deleted after 30 days. Counts of free conversions used by an account are kept while the account is active.',
      'You can request deletion of your account and all associated data at any time in the ExcelFromPDF Android app (Account → Request account deletion), at excelfrompdf.com/delete-account, or by contacting support.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies & Tracking',
    content: [
      'We use cookies and similar technologies to keep you logged in and remember your preferences.',
      "Your browser's local storage keeps a count of your recent free conversions so the site can show how many you have left. You can clear it at any time; the limits themselves are enforced on our servers.",
      'We use Google Analytics 4 to count visits and see which pages and tools are used, so we can improve them. It sets its own cookies (named _ga) and receives your browser and device type, approximate location and the pages you visit. Google Analytics does not log or store IP addresses, and we never send it your name, email address or files.',
      'We do not use cookies for cross-site advertising or tracking.',
      'You can control cookies through your browser settings at any time.',
    ],
  },
  {
    id: 'third-party',
    title: 'Third-Party Services',
    content: [
      'Neon / Postgres for secure database storage.',
      'Neon Auth for authentication and session management.',
      'Razorpay for payment processing — we never store card details.',
      'Google Play Billing and RevenueCat for subscriptions bought in the ExcelFromPDF Android app — we receive only your subscription status, never card details.',
      'Google Analytics 4 (Google LLC) for aggregate usage statistics. You can opt out with Google\'s browser add-on at tools.google.com/dlpage/gaoptout.',
      'All third-party services operate under their own privacy policies and applicable data protection laws.',
    ],
  },
  {
    id: 'rights',
    title: 'Your Rights',
    content: [
      'Access: request a copy of the personal data we hold about you.',
      'Correct: update any inaccurate information in your account.',
      'Delete: request removal of your account and all associated data.',
      'Export: receive your data in a portable format.',
      'Opt out: unsubscribe from marketing communications at any time.',
      'Contact us at privacy@excelfrompdf.com to exercise any of these rights.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    content: [
      'If you have questions about this Privacy Policy or our data practices, reach out to us.',
      'Email: support@excelfrompdf.com',
      'We aim to respond to all privacy requests within 5 business days.',
    ],
  },
]

const PrivacyPage = () => (
  <LegalDocument
    seo={{
      title: "Privacy Policy — ExcelFromPDF",
      description: "How ExcelFromPDF handles your uploaded files and personal data. Files are permanently deleted within 24 hours.",
      canonical: "/privacy",
    }}
    title="Privacy Policy"
    updated="December 18, 2026"
    intro="At ExcelFromPDF, we take your privacy seriously. This policy describes how we collect, use, and protect your personal information when you use our service."
    sections={sections}
  />
)

export default PrivacyPage
