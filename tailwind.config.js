/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // One spreadsheet green across the site; teal and the old greens map onto it.
        brand: {
          green: {
          50: '#eef5ef', 100: '#dcebdf', 200: '#b9d8c0', 300: '#8dbf99', 400: '#5da06f',
          500: '#2f7f4f', 600: '#17603f', 700: '#134f34', 800: '#0f3f2a', 900: '#0b2e1f',
        },
          teal: {
          50: '#eef5ef', 100: '#dcebdf', 200: '#b9d8c0', 300: '#8dbf99', 400: '#5da06f',
          500: '#2f7f4f', 600: '#17603f', 700: '#134f34', 800: '#0f3f2a', 900: '#0b2e1f',
        },
          amber: {
            50: '#fbf6e6', 100: '#f5ebc7', 400: '#d9b44a', 500: '#c49a2c', 600: '#a17c1d', 800: '#6b5212',
          },
        },
        primary: {
          50: '#eef5ef', 100: '#dcebdf', 200: '#b9d8c0', 300: '#8dbf99', 400: '#5da06f',
          500: '#2f7f4f', 600: '#17603f', 700: '#134f34', 800: '#0f3f2a', 900: '#0b2e1f',
        },
        // Cool green-tinted neutrals that match the canvas (--bg #f4f7f6) and white cards.
        gray: {
          50: '#f4f7f6', 100: '#e8eeec', 200: '#dbe3e0', 300: '#c3cfca', 400: '#8a9893',
          // 500 is the muted text step, AA on the canvas, on white and on gray-100.
          500: '#55635e', 600: '#4a5853', 700: '#34413c', 800: '#1f2a26', 900: '#141e1a', 950: '#0f1c17',
        },
        lime: { 300: '#d4f490', 400: '#c2e874' },
      },
      fontFamily: {
        sans: ['"General Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"General Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      // Soft geometry: 8px controls, 12px cards, 16px panels. Pills and avatars keep rounded-full.
      borderRadius: {
        sm: '6px', DEFAULT: '8px', md: '8px', lg: '8px', xl: '12px', '2xl': '16px', '3xl': '16px',
      },
      // Two small layered shadows, never one large diffuse one.
      boxShadow: {
        sm: '0 1px 1px rgba(15, 28, 23, 0.04), 0 2px 4px rgba(15, 28, 23, 0.04)',
        DEFAULT: '0 1px 1px rgba(15, 28, 23, 0.04), 0 2px 4px rgba(15, 28, 23, 0.04)',
        md: '0 4px 12px rgba(15, 28, 23, 0.08), 0 1px 2px rgba(15, 28, 23, 0.06)',
        lg: '0 4px 12px rgba(15, 28, 23, 0.08), 0 1px 2px rgba(15, 28, 23, 0.06)',
        xl: '0 16px 40px rgba(15, 28, 23, 0.12), 0 2px 6px rgba(15, 28, 23, 0.06)',
        '2xl': '0 16px 40px rgba(15, 28, 23, 0.12), 0 2px 6px rgba(15, 28, 23, 0.06)',
        'soft': '0 4px 12px rgba(15, 28, 23, 0.08), 0 1px 2px rgba(15, 28, 23, 0.06)',
        'card': '0 1px 1px rgba(15, 28, 23, 0.04), 0 2px 4px rgba(15, 28, 23, 0.04)',
        'upload': '0 0 0 3px rgba(23, 96, 63, 0.14)',
      },
    },
  },
  safelist: [
    'bg-brand-green-50', 'bg-brand-green-100', 'bg-brand-green-700', 'bg-brand-green-800',
    'bg-brand-teal-50', 'bg-brand-teal-100', 'bg-brand-teal-700', 'bg-brand-teal-800',
    'bg-brand-amber-100',
    'text-brand-green-600', 'text-brand-green-700', 'text-brand-green-800',
    'text-brand-teal-700', 'text-brand-amber-600',
    'border-brand-green-100', 'border-brand-green-300', 'border-brand-green-700',
    'border-brand-teal-100', 'border-brand-teal-300',
    'bg-primary-50', 'bg-primary-100', 'bg-primary-500', 'bg-primary-600', 'bg-primary-700',
    'text-primary-600', 'text-primary-700',
    'hover:bg-brand-green-800', 'hover:bg-brand-teal-800',
  ],
  plugins: [],
}
