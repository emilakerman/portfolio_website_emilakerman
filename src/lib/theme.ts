/**
 * The actual colours of each look. globals.css publishes them as CSS
 * variables, switched by <html data-look>; keep the two files in step.
 * Use these directly only where a variable will not do (canvas, SVG
 * attributes, colour maths).
 */
export const palette = {
  aurora: {
    bg: '#0a0a0f',
    bgLight: '#12121a',
    bgCard: '#16161f',
    text: '#e4e4e7',
    textMuted: '#a1a1aa',
    textDim: '#71717a',
    accent: '#6366f1',
    accentLight: '#818cf8',
    onAccent: '#ffffff',
    border: '#27272a',
    borderLight: '#3f3f46',
  },
  dystopia: {
    bg: '#090706',
    bgLight: '#130f0c',
    bgCard: '#17120e',
    text: '#f0e6d8',
    textMuted: '#b5a593',
    textDim: '#7f7163',
    accent: '#ff9a2e',
    accentLight: '#ffb65c',
    onAccent: '#0b0705',
    border: '#2e231b',
    borderLight: '#4a3829',
  },
} as const;

export const theme = {
  colors: {
    bg: 'var(--color-bg)',
    bgLight: 'var(--color-bg-light)',
    bgCard: 'var(--color-bg-card)',
    text: 'var(--color-text)',
    textMuted: 'var(--color-text-muted)',
    textDim: 'var(--color-text-dim)',
    accent: 'var(--color-accent)',
    accentLight: 'var(--color-accent-light)',
    /** Text on top of the accent colour. */
    onAccent: 'var(--color-on-accent)',
    border: 'var(--color-border)',
    borderLight: 'var(--color-border-light)',
    /** "r, g, b" triplets, for rgba(…, alpha). */
    accentRgb: 'var(--accent-rgb)',
    accentLightRgb: 'var(--accent-light-rgb)',
    bgRgb: 'var(--bg-rgb)',
  },
  fonts: {
    body: 'var(--font-inter)',
  },
  fontSize: {
    hero: '48px',
    h1: '36px',
    h2: '28px',
    h3: '24px',
    body: '16px',
    small: '14px',
    xs: '12px',
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
    '4xl': '96px',
  },
  breakpoints: {
    sm: '480px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
  },
  radius: {
    sm: '6px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    full: '9999px',
  },
} as const;

export type Theme = typeof theme;

/** The original colours as plain values, for pages that do not change look. */
export const staticTheme = { ...theme, colors: palette.aurora } as const;
