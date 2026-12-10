import type { Config } from 'tailwindcss';

export default {
  content: { relative: true, files: ['./index.html', './src/**/*.{ts,tsx}'] },
  theme: {
    extend: {
      fontFamily: { sans: ['"Atkinson Hyperlegible Next Variable"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: { DEFAULT: '#1B2433', soft: '#4A5568', faint: '#8A94A6' },
        ground: '#EDF1F4',
        rule: '#D5DCE3',
        line: { rao: '#E0457B', lopez: '#2F7BD8', kim: '#1FA37A', patel: '#F2A900', self: '#6B5BD2', candidate: '#1B2433' },
        sticker: { red: '#D7262E', orange: '#F07D1A', yellow: '#FFD23F', blue: '#CFE3F7', gray: '#E3E6EA' },
      },
      fontSize: { base: ['17px', '1.5'] },
      boxShadow: { lift: '0 1px 0 #D5DCE3, 0 8px 24px -12px rgba(27,36,51,.25)' },
    },
  },
  plugins: [],
} satisfies Config;
