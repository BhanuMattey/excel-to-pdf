import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import toast from 'react-hot-toast'
import SEO from '../components/SEO'

const SUPPORT_EMAIL = 'support@excelfrompdf.com'

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await response.json().catch(() => ({} as { error?: string }))

      if (!response.ok) throw new Error(data.error || 'Failed to send message')

      toast.success('Message sent. We reply within 12 hours.')
      setFormData({ name: '', email: '', subject: '', message: '' })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send message')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell">
      <SEO
        title="Contact Us — ExcelFromPDF"
        description="Get help with PDF to Excel conversion. Reach the ExcelFromPDF support team for questions, feedback, or technical issues."
        canonical="/contact"
      />
      <Navbar />

      <main className="flex-grow">
        <div className="contact">
          <header className="contact-head">
            <h1 className="t-head">Write to us</h1>
            <p>
              A conversion that came out wrong, a billing question, or a team plan: send a message and a person
              replies within 12 hours.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="contact-form" aria-label="Contact form">
            <div>
              <label htmlFor="name" className="field-label">Your name</label>
              <input type="text" id="name" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required className="field-input" />
            </div>
            <div>
              <label htmlFor="email" className="field-label">Email address</label>
              <input type="email" id="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required className="field-input" />
            </div>

            <div className="is-wide">
              <label htmlFor="subject" className="field-label">Topic</label>
              <select id="subject" name="subject" value={formData.subject} onChange={handleChange} required className="field-select">
                <option value="">Choose a topic</option>
                <option value="general">General question</option>
                <option value="support">A conversion problem</option>
                <option value="billing">Billing</option>
                <option value="enterprise">Team or company plan</option>
                <option value="partnership">Partnership</option>
                <option value="other">Something else</option>
              </select>
            </div>

            <div className="is-wide">
              <label htmlFor="message" className="field-label">Message</label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                rows={6}
                className="field-input"
                placeholder="For a conversion problem, say which tool you used and what came out wrong."
              />
            </div>

            <button type="submit" disabled={loading} className="btn btn-accent btn-small">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending
                </>
              ) : (
                <>Send message</>
              )}
            </button>
          </form>

          <aside className="contact-facts" aria-label="Other ways to reach us">
            <dl>
              <div>
                <dt>Email</dt>
                <dd><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></dd>
              </div>
              <div>
                <dt>Reply time</dt>
                <dd>Within 12 hours</dd>
              </div>
              <div>
                <dt>Plans, limits and payments</dt>
                <dd><Link to="/pricing">Questions answered on the pricing page</Link></dd>
              </div>
              <div>
                <dt>Deleting your account</dt>
                <dd><Link to="/delete-account">How to delete your account and data</Link></dd>
              </div>
            </dl>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ContactPage
