/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#0B0B0D',
        surface: '#151519',
        card: '#202026',
        elevated: '#29292F',
        border: '#343238',
        primary: {
          DEFAULT: '#D6B46A',
          hover: '#C4A054',
          foreground: '#0B0B0D',
        },
        secondary: {
          DEFAULT: '#E8D5A3',
          foreground: '#0B0B0D',
        },
        burgundy: {
          DEFAULT: '#701C35',
          light: '#8E2846',
          foreground: '#F5F1E8',
        },
        text: {
          primary: '#F5F1E8',
          secondary: '#A7A5A1',
        },
        success: '#79A88A',
        warning: '#D6B46A',
        error: '#C75B5B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Playfair Display"', 'Georgia', 'serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        display: ['"Space Grotesk"', 'Inter', 'sans-serif'],
        movie: ['"Space Grotesk"', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        xl: '1rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        cinematic: '0 24px 55px -15px rgba(0, 0, 0, 0.85)',
        goldGlow: '0 8px 30px -8px rgba(214, 180, 106, 0.32)',
        burgundyGlow: '0 8px 28px -8px rgba(112, 28, 53, 0.45)',
      },
    },
  },
  plugins: [],
}
