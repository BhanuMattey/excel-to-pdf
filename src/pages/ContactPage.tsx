import React, { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import { Link } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import toast from '../lib/toast'
import SEO from '../components/SEO'

const SUPPORT_EMAIL = 'support@excelfrompdf.com'
const TOPICS = [
  ['general', 'General question'],
  ['support', 'A conversion problem'],
  ['billing', 'Billing'],
  ['enterprise', 'Team or company plan'],
  ['partnership', 'Partnership'],
  ['other', 'Something else'],
] as const

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setSent(false)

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
      setSent(true)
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

      <main className="grow">
        <div className="contact">
          <header className="contact-head">
            <h1 className="t-head">Write to us</h1>
            <p>
              A conversion that came out wrong, a billing question, or a team plan: send a message and a person
              replies within 12 hours.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="contact-form" aria-label="Contact form">
            {sent && (
              <Alert variant="success" className="is-wide">
                <CircleCheck aria-hidden="true" />
                <AlertTitle>Message sent</AlertTitle>
                <AlertDescription>A person replies to your email within 12 hours.</AlertDescription>
              </Alert>
            )}
            <Field>
              <FieldLabel htmlFor="name">Your name</FieldLabel>
              <Input type="text" id="name" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email address</FieldLabel>
              <Input type="email" id="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
            </Field>

            <Field className="is-wide">
              <FieldLabel htmlFor="subject">Topic</FieldLabel>
              <Select name="subject" value={formData.subject} onValueChange={(subject) => setFormData((prev) => ({ ...prev, subject }))} required>
                <SelectTrigger id="subject" className="w-full">
                  <SelectValue placeholder="Choose a topic" />
                </SelectTrigger>
                <SelectContent>
                  {TOPICS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>

            <Field className="is-wide">
              <FieldLabel htmlFor="message">Message</FieldLabel>
              <Textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                rows={6}
                placeholder="For a conversion problem, say which tool you used and what came out wrong."
              />
            </Field>

            <Button type="submit" size="lg" disabled={loading} aria-busy={loading} className="justify-self-start">
              {loading ? <><Spinner aria-hidden="true" /> Sending</> : 'Send message'}
            </Button>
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
