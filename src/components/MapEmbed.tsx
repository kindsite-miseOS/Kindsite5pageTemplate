import { useState } from 'react'
import { siteConfig } from '../config/siteConfig.ts'

/** Nothing is requested from the map provider until the visitor asks for it. */
export function MapEmbed() {
  const [isShown, setIsShown] = useState(false)
  const { provider, embedUrl } = siteConfig.map

  if (isShown) {
    return (
      <iframe
        src={embedUrl}
        title={`Map showing ${siteConfig.businessName}`}
        className="h-96 w-full rounded-card border border-line"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  }
  return (
    <div className="grid min-h-60 place-content-center justify-items-center gap-4 rounded-card bg-surface p-6 text-center">
      {/* Saul's wording. Do not change it without asking him. */}
      <p>
        The map comes from {provider}, which will receive your IP address and may store information on your device if you
        show it.
      </p>
      <button type="button" className="button" onClick={() => setIsShown(true)}>
        Show map
      </button>
    </div>
  )
}
