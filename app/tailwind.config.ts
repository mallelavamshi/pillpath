import type { Config } from 'tailwindcss';

export default {
  content: { relative: true, files: ['./index.html', './src/**/*.{ts,tsx}'] },
  theme: {
    extend: {
      fontFamily: { sans: ['"Atkinson Hyperlegible Next Variable"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: { DEFAULT: '#1B2433', soft: '#4A5568', faint: '#8A94A6' },
        ground: '#F1F4F7',
        rule: '#D5DCE3',
        line: { rao: '#E0457B', lopez: '#2F7BD8', kim: '#1FA37A', patel: '#F2A900', self: '#6B5BD2', candidate: '#1B2433' },
        sticker: { red: '#D7262E', orange: '#F07D1A', yellow: '#FFD23F', blue: '#CFE3F7', gray: '#E3E6EA' },
      },
      fontSize: { base: ['17px', '1.5'] },
      boxShadow: {
        lift: '0 0 0 1px rgba(27,36,51,.06), 0 1px 2px rgba(27,36,51,.04), 0 12px 32px -18px rgba(27,36,51,.28)',
        float: '0 0 0 1px rgba(27,36,51,.06), 0 18px 40px -16px rgba(27,36,51,.40)',
      },
    },
  },
  plugins: [],
} satisfies Config;
