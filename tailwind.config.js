/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--surface)',
        surface: 'var(--surface)',
        card: 'var(--surface)',
        elevated: 'var(--primary-soft)',
        border: 'var(--border)',
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          soft: 'var(--primary-soft)',
          foreground: 'var(--surface)',
        },
        secondary: {
          DEFAULT: 'var(--text-heading)',
          foreground: 'var(--surface)',
        },
        burgundy: {
          DEFAULT: 'var(--primary-hover)',
          light: 'var(--primary)',
          foreground: 'var(--surface)',
        },
        text: {
          heading: 'var(--text-heading)',
          body: 'var(--text-body)',
          muted: 'var(--text-muted)',
          primary: 'var(--text-heading)',
          secondary: 'var(--text-muted)',
        },
        success: 'var(--success)',
        disabled: 'var(--disabled)',
        warning: 'var(--primary)',
        error: 'var(--primary-hover)',
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Roboto', 'system-ui', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'Roboto', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Roboto', 'sans-serif'],
        movie: ['Roboto', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        xl: '1rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        cinematic: '0 10px 30px -10px rgba(15, 23, 42, 0.1)',
        goldGlow: '0 8px 22px -6px rgba(225, 29, 72, 0.25)',
        burgundyGlow: '0 8px 20px -6px rgba(190, 18, 60, 0.25)',
      },
    },
  },
  plugins: [],
};
