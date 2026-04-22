/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e3a5f',
          50: '#e8f4fd',
          100: '#c5e0f5',
          200: '#9dcbec',
          300: '#6fb0e1',
          400: '#4a99d8',
          500: '#2b82cc',
          600: '#1e6aaa',
          700: '#1e3a5f',
          800: '#163050',
          900: '#0d1f35',
        },
        accent: '#f97316',
      },
    },
  },
  plugins: [],
}
