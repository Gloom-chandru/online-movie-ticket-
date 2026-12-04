/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#09090B',
        surface: '#111114',
        card: '#18181F',
        elevated: '#1F1F28',
        border: '#272730',
        primary: {
          DEFAULT: '#E11D48',
          hover: '#BE123C',
          foreground: '#FAFAFA',
        },
        secondary: {
          DEFAULT: '#F59E0B',
          foreground: '#09090B',
        },
        text: {
          primary: '#FAFAFA',
          secondary: '#A1A1AA',
          muted: '#71717A',
        },
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        xl: '1rem',
        '2xl': '1.25rem',
      },
      boxShadow: {
        cinematic: '0 20px 50px -12px rgba(0, 0, 0, 0.75)',
        glow: '0 0 30px -5px rgba(225, 29, 72, 0.35)',
        goldGlow: '0 0 25px -5px rgba(245, 158, 11, 0.3)',
      },
    },
  },
  plugins: [],
}
