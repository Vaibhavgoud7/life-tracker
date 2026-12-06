/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: {
          bg: '#F5F2EB',
          card: '#FFFFFF',
          border: '#E8E4DC',
          divider: '#E5E0D8',
          ink: '#18181B',
          muted: '#71717A',
          subtle: '#FAF8F4',
        },
        night: {
          bg: '#121212',
          card: '#1E1E1E',
          border: '#2E2E2E',
          divider: '#2A2A2A',
          ink: '#F5F2EB',
          muted: '#A1A1AA',
          subtle: '#181818',
        },
        accent: {
          sage: '#22C55E',
          amber: '#F59E0B',
          terracotta: '#F97316',
          sky: '#3B82F6',
          purple: '#8B5CF6',
        },
      },
      boxShadow: {
        paper: '0 2px 8px rgba(0, 0, 0, 0.03)',
        'paper-hover': '0 4px 14px rgba(0, 0, 0, 0.05)',
      },
      borderRadius: {
        '2xl': '16px',
      },
    },
  },
  plugins: [],
};
