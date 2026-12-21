/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      colors: {
        surface: {
          base: '#07111f',
          raised: '#0d1b2e',
          subtle: '#12243d',
        },
      },
    },
  },
  plugins: [],
};
