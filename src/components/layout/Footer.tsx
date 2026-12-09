import React from 'react'
import { Link } from 'react-router-dom'

const Footer = ({ credits }: { credits?: React.ReactNode }) => (
  <footer className="site-footer">
    <div className="site-footer-line">
      <span>PDF tables into Excel</span>
      <nav aria-label="Footer">
        <Link to="/pricing">Pricing</Link>
        <Link to="/blog">Blog</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/delete-account">Delete account</Link>
      </nav>
      <span>&copy; {new Date().getFullYear()} ExcelfromPDF</span>
    </div>
    {credits && <p className="site-footer-credit">{credits}</p>}
  </footer>
)

export default Footer
