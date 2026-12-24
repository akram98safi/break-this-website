/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        chaos: ['"Rubik Glitch"', '"Libre Barcode 39 Text"', 'Wingdings', 'Webdings', 'fantasy'],
      },
    },
  },
  plugins: [],
};
