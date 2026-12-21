// Every theme value becomes a CSS variable (e.g. accent -> --accent)
export const DEFAULT_THEME = {
  bg: '#1e1f29',
  panel: '#272935',
  sidebar: '#191a22',
  accent: '#7c5cff',
  text: '#e8e8f0',
  muted: '#8b8da3',
  bubble: '#2f3242',
  font: "'Nunito', system-ui, sans-serif",
  radius: '14px',
  bgImage: '',
}

export const PRESETS = {
  Studs: DEFAULT_THEME,
  'Lava Brick': { ...DEFAULT_THEME, bg: '#2a1414', panel: '#3a1a1a', sidebar: '#1f0e0e', accent: '#ff5a36', bubble: '#4a2020' },
  'Grass Plate': { ...DEFAULT_THEME, bg: '#13241a', panel: '#1b3324', sidebar: '#0f1c14', accent: '#4cd964', bubble: '#24402f' },
  'Bubblegum': { ...DEFAULT_THEME, bg: '#fff0f7', panel: '#ffe0ef', sidebar: '#ffd1e6', accent: '#ff4fa3', text: '#3a1029', muted: '#a0607f', bubble: '#ffffff' },
  'Midnight Neon': { ...DEFAULT_THEME, bg: '#05050d', panel: '#0d0d1f', sidebar: '#000000', accent: '#00f0ff', bubble: '#14142e', font: "'Courier New', monospace" },
}

export function applyTheme(theme) {
  const t = { ...DEFAULT_THEME, ...theme }
  const root = document.documentElement
  for (const [k, v] of Object.entries(t)) {
    if (k === 'bgImage') root.style.setProperty('--bg-image', v ? `url("${v}")` : 'none')
    else root.style.setProperty(`--${k}`, v)
  }
  localStorage.setItem('studs-theme', JSON.stringify(t))
}

export function loadLocalTheme() {
  try { return JSON.parse(localStorage.getItem('studs-theme')) || DEFAULT_THEME } catch { return DEFAULT_THEME }
}
