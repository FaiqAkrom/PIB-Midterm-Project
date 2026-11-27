/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope"', '"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        editorial: {
          bg: '#F6F5F1',
          surface: '#FFFFFF',
          soft: '#F1F0EC',
          ink: '#1A211D',
          muted: '#7B847E',
          sage: '#8DA391',
          forest: '#234232',
          cream: '#EFECE6',
          yellow: '#DBC148',
          lime: '#D4F322',
          peach: '#DF9B78',
          slateBlue: '#647F8F',
        },
        appBg: '#F6F5F1',
        cardBg: '#FFFFFF',
        cardBorder: 'rgba(26, 33, 29, 0.08)',
        emeraldPrimary: '#234232',
        emeraldLight: '#EDF3EE',
        accentOrange: '#D98B64',
        textTitle: '#1A211D',
        textMuted: '#7B847E',
        statusGreen: '#3C7A57',
        statusWarn: '#D6A136',
        statusDanger: '#C95D4B',
      },
      boxShadow: {
        editorial: '0 8px 30px -12px rgba(26, 33, 29, 0.07)',
        soft: '0 4px 20px -6px rgba(26, 33, 29, 0.05)',
        pill: '0 2px 8px -2px rgba(26, 33, 29, 0.06)',
      },
    }
  },
  plugins: [],
};
