import type { ToolGuide } from '../../content/toolGuides'

// The written half of a tool page: what it does, how to use it, and the
// questions people ask. Plain HTML on purpose, so crawlers that do not run
// JavaScript (including AI answer engines) read it from the prerendered page.
const ToolGuideSection = ({ guide }: { guide: ToolGuide }) => (
  <section className="tool-guide" aria-labelledby="tool-guide-title">
    <div className="tool-guide-about">
      <h2 id="tool-guide-title" className="t-head">About this tool</h2>
      {guide.summary.map((p) => <p key={p} className="t-body">{p}</p>)}
    </div>
    <div className="tool-guide-steps">
      <h2 className="t-lead">{guide.howToTitle}</h2>
      <ol>
        {guide.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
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
  </section>
)

export default ToolGuideSection
