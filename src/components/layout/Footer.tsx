import React from 'react'
import { Link } from 'react-router-dom'
import { toolGroups, toolItems } from './toolItems'

const Footer = ({ credits }: { credits?: React.ReactNode }) => (
  <footer className="site-footer">
    <div className="site-footer-cols">
      <div className="site-footer-about">
        <p className="site-footer-brand">ExcelfromPDF</p>
        <p>PDF and spreadsheet tools. The ones marked Free run in your browser with no limit; the rest are free to try.</p>
      </div>
      {toolGroups.map((group) => (
        <nav key={group} aria-label={group}>
          <h2>{group}</h2>
          <ul>
            {toolItems.filter((t) => t.group === group).map((tool) => (
              <li key={tool.id}>
                <Link to={tool.path}>{tool.title}</Link>
                {tool.tier === 'free' && <span className="tier-tag">Free</span>}
              </li>
            ))}
          </ul>
        </nav>
      ))}
      <nav aria-label="ExcelfromPDF">
        <h2>Company</h2>
        <ul>
          <li><Link to="/tools">All tools</Link></li>
          <li><Link to="/pricing">Pricing</Link></li>
          <li><Link to="/blog">Blog</Link></li>
          <li><Link to="/contact">Contact</Link></li>
        </ul>
      </nav>
    </div>
    <div className="site-footer-line">
      <span>&copy; {new Date().getFullYear()} ExcelfromPDF</span>
      <nav aria-label="Legal">
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/delete-account">Delete account</Link>
      </nav>
    </div>
    {credits && <p className="site-footer-credit">{credits}</p>}
  </footer>
)

export default Footer
