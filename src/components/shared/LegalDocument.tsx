import { useEffect, useState } from 'react'
import { Navbar, Footer } from '../layout'
import SEO from '../SEO'

export interface LegalSection {
  id: string
  title: string
  content: string[]
}

interface LegalDocumentProps {
  seo: { title: string; description: string; canonical: string }
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}

// Long-form legal text: numbered sections divided by hairline rules, with a
// contents list that follows the reader. The text is never hidden behind a
// scroll reveal, so it reads the same with or without JavaScript.
const LegalDocument = ({ seo, title, updated, intro, sections }: LegalDocumentProps) => {
  const [active, setActive] = useState(sections[0].id)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: '-30% 0px -60% 0px' }
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [sections])

  return (
    <div className="page-shell">
      <SEO title={seo.title} description={seo.description} canonical={seo.canonical} />
      <Navbar />

      <main className="legal">
        <header className="legal-head">
          <h1 className="t-display">{title}</h1>
          <p className="legal-updated t-small">Last updated: {updated}</p>
          <p className="legal-intro">{intro}</p>
        </header>

        <div className="legal-body">
          <nav className="legal-toc" aria-label="On this page">
            <ol>
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={() => setActive(s.id)}
                    aria-current={active === s.id ? 'location' : undefined}
                  >
                    <span className="legal-num">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="legal-sections">
            {sections.map((section, i) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>
                  <span className="legal-num">{String(i + 1).padStart(2, '0')}</span>
                  {section.title}
                </h2>
                <ul>
                  {section.content.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default LegalDocument
