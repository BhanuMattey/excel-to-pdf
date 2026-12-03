import { PortableText, type PortableTextComponents } from '@portabletext/react'
import { sanityImageUrl } from '../../sanity/image'
import type { BlogBodyBlock, BlogCodeBlock, BlogImageBlock, BlogTableBlock } from '../../types/blog'

export function safeContentUrl(value: string | undefined, image = false): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value, 'https://excelfrompdf.com')
    if (['https:', 'http:', ...(!image ? ['mailto:', 'tel:'] : [])].includes(url.protocol)) return value
  } catch { /* Invalid links render as ordinary text. */ }
  return undefined
}

function BodyImage({ value }: { value: BlogImageBlock }) {
  if (!value.asset?._ref) return null
  return <figure><img src={sanityImageUrl(value)} alt={value.alt || ''} loading="lazy" decoding="async" />{value.caption && <figcaption>{value.caption}</figcaption>}</figure>
}

function BodyCode({ value }: { value: BlogCodeBlock }) {
  return <pre><code>{value.code || ''}</code></pre>
}

function BodyTable({ value }: { value: BlogTableBlock }) {
  const rows = value.rows || []
  if (!rows.length) return null
  const header = value.hasHeader ? rows[0] : null
  const body = value.hasHeader ? rows.slice(1) : rows
  return <div className="blog-table-wrap"><table>
    {header && <thead><tr>{header.cells?.map((cell, index) => <th key={index} scope="col">{cell}</th>)}</tr></thead>}
    <tbody>{body.map((row) => <tr key={row._key}>{row.cells?.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
  </table></div>
}

const components: PortableTextComponents = {
  block: {
    h1: ({ children }) => <h2>{children}</h2>,
    h2: ({ children }) => <h2>{children}</h2>,
    h3: ({ children }) => <h3>{children}</h3>,
    h4: ({ children }) => <h4>{children}</h4>,
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
  },
  types: { image: BodyImage, codeBlock: BodyCode, table: BodyTable },
  marks: {
    link: ({ value, children }) => {
      const href = safeContentUrl(typeof value?.href === 'string' ? value.href : undefined)
      return href ? <a href={href} rel="noopener noreferrer">{children}</a> : <span>{children}</span>
    },
  },
  list: { bullet: ({ children }) => <ul>{children}</ul>, number: ({ children }) => <ol>{children}</ol> },
}

export default function RichText({ value }: { value: BlogBodyBlock[] }) {
  return <div className="blog-prose"><PortableText value={value} components={components} /></div>
}
