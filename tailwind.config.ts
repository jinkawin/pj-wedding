import type { Config } from 'tailwindcss'
import { defaultTheme } from './src/configs/themeConfigs'
import { palette } from './src/configs/palette'

const config: Config = {
  content: ['./src/components/**/*.{js,ts,jsx,tsx,mdx}', './src/app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      backgroundImage: {
        image: `var(--partner-config-backgroundImage, url('${defaultTheme.backgroundImage}'))`,
      },
      colors: {
        config: {
          primary: `var(--partner-config-primaryColor, ${defaultTheme.primaryColor})`,
          text: `var(--partner-config-systemTextColor, ${defaultTheme.systemTextColor})`,
          'text-btn': `var(--partner-config-textButtonColor, ${defaultTheme.textButtonColor})`,
          background: `var(--partner-config-backgroundColor, ${defaultTheme.backgroundColor})`,
        },
        turquoise: {
          100: '#42D3CB',
          200: '#9BE4E0',
          300: '#8BC7CC',
          400: '#38B2AC',
          500: '#1e7a75',
        },
        darkgrey: {
          100: '#021110',
          300: '#0A3331',
          400: '#031a18',
          500: '#9ca3af',
        },
        ink: palette.ink,
        'ink-soft': palette.inkSoft,
        muted: palette.muted,
        accent: palette.accent,
        'accent-hover': palette.accentHover,
        'on-accent': palette.onAccent,
        paper: palette.paper,
        line: palette.line,
        // Earthy wedding palette, decorative use
        terracotta: palette.terracotta,
        parchment: '#F5EDD6',
        sage: '#7A8C6E',
        mushroom: '#5C4033',
        'dusty-rose': '#C9A99A',
        taupe: palette.taupe,
        ivory: '#FAF6EE',
        espresso: '#3B2A22',
        linen: '#E8DFC8',
        kraft: '#D4B896',
      },
      fontSize: {
        caption: ['1rem', { lineHeight: '1.5' }],
        body: ['1.125rem', { lineHeight: '1.6' }],
        lead: ['1.3125rem', { lineHeight: '1.5' }],
        title: ['1.875rem', { lineHeight: '1.25' }],
        display: ['clamp(2.75rem, 10vw, 4rem)', { lineHeight: '1.15' }],
      },
      fontFamily: {
        cormorant: ['var(--font-cormorant)', 'var(--font-local-scripts)', 'serif'],
        vibes: ['var(--font-vibes)', 'var(--font-local-scripts)', 'cursive'],
        lato: ['var(--font-lato)', 'var(--font-local-scripts)', 'sans-serif'],
      },
      keyframes: {
        flip: {
          '0%': { transform: 'rotateY(180deg)', transition: '1s', opacity: '0' },
          '100%': { transform: 'rotateY(0deg)', transition: '1s', opacity: '1' },
        },
        breathe: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        sealShimmer: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.75' },
        },
        sealCrack: {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.15)' },
          '60%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '0' },
        },
        flapOpen: {
          '0%': { transform: 'rotateX(0deg)' },
          '100%': { transform: 'rotateX(-175deg)' },
        },
        cardRise: {
          '0%': { transform: 'translateY(70%)', opacity: '0' },
          '60%': { opacity: '1' },
          '100%': { transform: 'translateY(-12%)', opacity: '1' },
        },
        fadeInUp: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        sheetUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
      },
      animation: {
        flip: 'flip 1s ease-in-out',
        breathe: 'breathe 3s ease-in-out infinite',
        sealShimmer: 'sealShimmer 2.5s ease-in-out infinite',
        sealCrack: 'sealCrack 400ms ease-out forwards',
        flapOpen: 'flapOpen 500ms cubic-bezier(0.4, 0, 0.2, 1) forwards',
        cardRise: 'cardRise 600ms cubic-bezier(0.34, 1.3, 0.64, 1) forwards',
        fadeInUp: 'fadeInUp 500ms ease-out forwards',
        fadeIn: 'fadeIn 600ms ease-out forwards',
        sheetUp: 'sheetUp 240ms cubic-bezier(0.2, 0.8, 0.2, 1) both',
      },
      whiteSpace: {
        'pre-line': 'pre-line',
      },
    },
  },
  plugins: [],
}
export default config

