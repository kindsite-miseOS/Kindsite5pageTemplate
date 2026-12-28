/** Decorative icons. They always sit beside text, so they are hidden from screen readers. */
const shared = {
  'aria-hidden': true,
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'shrink-0',
} as const

export function PhoneIcon() {
  return (
    <svg {...shared}>
      <path d="M5 3h3.5l2 5-2.6 1.7a12 12 0 0 0 6.4 6.4L16 13.5l5 2V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3Z" />
    </svg>
  )
}

export function MessageIcon() {
  return (
    <svg {...shared}>
      <path d="M4 5h16v11H9l-5 4V5Z" />
    </svg>
  )
}

export function TickIcon() {
  return (
    <svg {...shared}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  )
}
