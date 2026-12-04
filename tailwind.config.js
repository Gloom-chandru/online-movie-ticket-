/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#12141D',
        surface: '#1B1E2B',
        card: '#242838',
        elevated: '#2E3346',
        border: '#363B4E',
        primary: {
          DEFAULT: '#F84464',
          hover: '#E03453',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#FF8A9D',
          foreground: '#12141D',
        },
        burgundy: {
          DEFAULT: '#B81D3A',
          light: '#D92B4B',
          foreground: '#FFFFFF',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#B2B8C8',
        },
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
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
        cinematic: '0 24px 55px -15px rgba(0, 0, 0, 0.85)',
        goldGlow: '0 8px 30px -8px rgba(248, 68, 100, 0.38)',
        burgundyGlow: '0 8px 28px -8px rgba(184, 29, 58, 0.45)',
      },
    },
  },
  plugins: [],
}
