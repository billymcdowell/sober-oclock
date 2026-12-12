import { cn } from "@/lib/utils"

/** A beer-coloured clock face with a head of foam. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-9", className)}>
      <defs>
        <linearGradient id="logo-beer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="oklch(0.86 0.15 85)" />
          <stop offset="1" stopColor="oklch(0.66 0.16 55)" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="18" r="12" fill="url(#logo-beer)" />
      <path
        d="M5.2 13.2a4 4 0 0 1 4.6-5.7 5 5 0 0 1 8.7-1.9 4.4 4.4 0 0 1 7.3 2.9 3.6 3.6 0 0 1 1 5.2c-2.6-2.2-6.4-3.3-10.8-3.3s-8.2 1.1-10.8 2.8Z"
        fill="oklch(0.97 0.02 90)"
      />
      <g stroke="oklch(0.255 0.05 163)" strokeWidth="2.2" strokeLinecap="round">
        <path d="M16 19.5V13.6" />
        <path d="M16 19.5l4.4 2.6" />
      </g>
      <circle cx="16" cy="19.5" r="1.6" fill="oklch(0.255 0.05 163)" />
    </svg>
  )
}
