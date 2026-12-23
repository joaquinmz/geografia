/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Opacidades que usa la interfaz y no trae Tailwind: sin ellas, esas clases no pintan nada.
      opacity: { 12: '0.12', 92: '0.92', 96: '0.96' },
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
