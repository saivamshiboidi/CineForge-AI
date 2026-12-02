import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#0b0d12',
          panel: '#12161f',
          border: '#232a3b',
          accent: '#3b82f6',
        },
      },
    },
  },
  plugins: [],
};
export default config;
