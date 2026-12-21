/** @type {import('tailwindcss').Config} */
const preset = {
  theme: {
    extend: {
      colors: {
        rh: {
          blue: {
            DEFAULT: '#1456B8',
            hover: '#0F4494',
            soft: '#EEF4FC',
          },
          yellow: {
            DEFAULT: '#F2C400',
            soft: '#FEF9E1',
          },
          navy: {
            DEFAULT: '#17345C',
            deep: '#102542',
          },
          surface: {
            DEFAULT: '#FFFFFF',
            muted: '#F5F7FA',
            subtle: '#EDF1F6',
          },
          border: {
            DEFAULT: '#D9E1EC',
            strong: '#B9C6D8',
          },
          text: {
            DEFAULT: '#17345C',
            secondary: '#4A5C75',
            muted: '#5D6F87',
          },
          success: {
            DEFAULT: '#166534',
            soft: '#ECFDF3',
          },
          warning: {
            DEFAULT: '#854D0E',
            soft: '#FEF9C3',
          },
          danger: {
            DEFAULT: '#991B1B',
            soft: '#FEF2F2',
          },
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(23, 52, 92, 0.05), 0 1px 3px rgba(23, 52, 92, 0.04)',
        'card-hover': '0 4px 12px rgba(23, 52, 92, 0.08)',
      },
    },
  },
};

export default preset;
