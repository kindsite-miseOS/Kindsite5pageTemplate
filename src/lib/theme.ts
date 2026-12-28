import { siteConfig } from '../config/siteConfig.ts'

/** Copies the brand colours and style preset onto <html> for index.css to use. */
export function applyTheme(): void {
  const root = document.documentElement
  root.dataset.style = siteConfig.stylePreset
  const { colours } = siteConfig.brand
  root.style.setProperty('--brand-primary', colours.primary)
  root.style.setProperty('--brand-secondary', colours.secondary)
  root.style.setProperty('--brand-accent', colours.accent)
  root.style.setProperty('--brand-background', colours.background)
  root.style.setProperty('--brand-surface', colours.surface)
  root.style.setProperty('--brand-text', colours.text)
  root.style.setProperty('--brand-muted', colours.mutedText)
  root.style.setProperty('--brand-button-text', colours.buttonText)
}
