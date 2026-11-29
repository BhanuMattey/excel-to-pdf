import React from 'react'

// The ExcelfromPDF logo (public/logo-64.webp, with logo.webp for sharp screens).
const Brand = ({ size = 52, onDark = false }: { size?: number; onDark?: boolean }) => (
  <span className={`brand-logo${onDark ? ' brand-logo-chip' : ''}`}>
    <img
      src="/logo-64.webp"
      srcSet="/logo-64.webp 64w, /logo.webp 160w"
      sizes={`${size}px`}
      width={size}
      height={size}
      alt="ExcelfromPDF"
      decoding="async"
    />
  </span>
)

export default Brand
