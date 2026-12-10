import { Link } from 'react-router-dom'
import type { ToolGuide } from '../../content/toolGuides'

// The written half of a tool page: what it does, how to use it, and the
// questions people ask. Plain HTML on purpose, so crawlers that do not run
// JavaScript (including AI answer engines) read it from the prerendered page.
const ToolGuideSection = ({ guide }: { guide: ToolGuide }) => (
  <section className="tool-guide" aria-labelledby="tool-guide-title">
    <div className="tool-guide-about">
      <h2 id="tool-guide-title" className="t-title">{guide.aboutTitle ?? 'About this tool'}</h2>
      {guide.summary.map((p) => <p key={p} className="t-body">{p}</p>)}
    </div>
    <div className="tool-guide-steps">
      <h2 className="t-lead">{guide.howToTitle}</h2>
      <ol>
        {guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      {guide.sources && (
        <p className="tool-guide-source">
          Bank steps from{' '}
          {guide.sources.map((s, i) => (
            <span key={s.url}>
              {i > 0 && ' and '}
              <a className="text-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
            </span>
          ))}
          , checked December 2026. Banks rename menus; if a step differs, follow the bank's app.
        </p>
      )}
    </div>
    <div className="tool-guide-faq">
      <h2 className="t-lead">Questions</h2>
      <dl>
        {guide.faqs.map(([q, a]) => (
          <div key={q}>
            <dt>{q}</dt>
            <dd>{a}</dd>
          </div>
        ))}
      </dl>
    </div>
    {guide.related && (
      <nav className="tool-guide-related" aria-labelledby="tool-guide-related-title">
        <h2 id="tool-guide-related-title" className="t-lead">{guide.related.title}</h2>
        <ul>
          {guide.related.links.map((l) => (
            <li key={l.path}><Link className="text-link" to={l.path}>{l.label}</Link></li>
          ))}
        </ul>
      </nav>
    )}
  </section>
)

export default ToolGuideSection
