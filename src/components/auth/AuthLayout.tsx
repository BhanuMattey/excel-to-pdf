import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Brand from '../layout/Brand'

const ease = [0.16, 1, 0.3, 1] as const

// Sign-in screens: a deep green field that says what the account is for,
// the form on paper beside it.
const AuthLayout = ({ title, points, children }: { title: string; points: string[]; children: React.ReactNode }) => (
  <div className="auth-split">
    <motion.aside
      className="auth-aside on-field"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease }}
    >
      <Link to="/" aria-label="ExcelfromPDF home" className="wordmark"><Brand onDark size={64} /></Link>
      <div>
        <p className="t-head">{title}</p>
        <ul>
          {points.map((p) => <li key={p}>{p}</li>)}
        </ul>
      </div>
      <p className="t-small" style={{ color: 'var(--field-muted)' }}>Files are deleted from our servers after 24 hours.</p>
    </motion.aside>
    <main className="auth-main">
      <div className="auth-card">{children}</div>
    </main>
  </div>
)

export default AuthLayout
