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
        // Warm neutrals that sit on the paper ground instead of Tailwind's cool greys.
        gray: {
          50: '#ebeae6', 100: '#e2e0da', 200: '#d6d3cc', 300: '#c6c0b4', 400: '#9c978d',
          500: '#6f6b63', 600: '#55534d', 700: '#3b3935', 800: '#252422', 900: '#161614', 950: '#0c0e0d',
        },
        lime: { 300: '#d4f490', 400: '#c2e874' },
      },
      fontFamily: {
        sans: ['"General Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        xl: '14px', '2xl': '18px', '3xl': '20px',
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(12, 14, 13, 0.07), 0 10px 20px -2px rgba(12, 14, 13, 0.04)',
        'card': '0 1px 2px rgba(12, 14, 13, 0.04)',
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
