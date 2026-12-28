import React from 'react'

export function CornerFloralDecoration({
  className = '',
  position = 'top-left',
}: {
  className?: string
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
}) {
  const getTransform = () => {
    switch (position) {
      case 'top-right':
        return 'scaleX(-1)'
      case 'bottom-left':
        return 'scaleY(-1)'
      case 'bottom-right':
        return 'scale(-1)'
      default:
        return 'none'
    }
  }

  return (
    <svg
      viewBox="0 0 170 170"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-32 sm:w-40 md:w-48 h-auto pointer-events-none select-none opacity-75 ${className}`}
      style={{ transform: getTransform() }}
      aria-hidden="true"
    >
      {/* Delicate botanical vine stems */}
      <path d="M 4 4 C 36 22, 68 56, 94 134" stroke="#7A8C6E" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <path d="M 4 4 C 22 36, 56 68, 134 94" stroke="#7A8C6E" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <path d="M 28 28 Q 74 42 150 48" stroke="#D9B97A" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      <path d="M 28 28 Q 42 74 48 150" stroke="#D9B97A" strokeWidth="1" strokeLinecap="round" opacity="0.7" />

      {/* Olive sage leaves */}
      <ellipse cx="48" cy="22" rx="10" ry="4" fill="#7A8C6E" opacity="0.55" transform="rotate(24 48 22)" />
      <ellipse cx="22" cy="48" rx="10" ry="4" fill="#7A8C6E" opacity="0.55" transform="rotate(66 22 48)" />
      <ellipse cx="88" cy="56" rx="11" ry="4.5" fill="#7A8C6E" opacity="0.5" transform="rotate(-18 88 56)" />
      <ellipse cx="56" cy="88" rx="11" ry="4.5" fill="#7A8C6E" opacity="0.5" transform="rotate(108 56 88)" />
      <ellipse cx="122" cy="82" rx="8.5" ry="3.5" fill="#7A8C6E" opacity="0.45" transform="rotate(20 122 82)" />
      <ellipse cx="82" cy="122" rx="8.5" ry="3.5" fill="#7A8C6E" opacity="0.45" transform="rotate(70 82 122)" />

      {/* Burgundy rose cluster matching the opening envelope wreath */}
      <g transform="translate(42, 42)">
        <circle cx="0" cy="0" r="24" fill="#8E3B4B" opacity="0.1" />
        <circle cx="-8" cy="-6" r="16" fill="#A85463" opacity="0.12" />
        <circle cx="8" cy="6" r="16" fill="#C9856A" opacity="0.12" />

        {/* Central burgundy rose */}
        <g transform="translate(0, 0)">
          <ellipse cx="-6" cy="-4" rx="7.5" ry="6" fill="#8E3B4B" opacity="0.72" transform="rotate(-20 -6 -4)" />
          <ellipse cx="6" cy="-4" rx="7.5" ry="6" fill="#8E3B4B" opacity="0.72" transform="rotate(20 6 -4)" />
          <ellipse cx="6" cy="5" rx="7.5" ry="6" fill="#A85463" opacity="0.78" transform="rotate(-15 6 5)" />
          <ellipse cx="-6" cy="5" rx="7.5" ry="6" fill="#A85463" opacity="0.78" transform="rotate(15 -6 5)" />
          <circle cx="0" cy="0" r="5" fill="#641E2F" opacity="0.82" />
          <circle cx="0" cy="0" r="2" fill="#D9B97A" opacity="0.9" />
        </g>

        {/* Secondary blush rose */}
        <g transform="translate(-17, 10)">
          <circle cx="-4" cy="-3" r="4.5" fill="#C9856A" opacity="0.72" />
          <circle cx="4" cy="-3" r="4.5" fill="#C9856A" opacity="0.72" />
          <circle cx="4" cy="4" r="4.5" fill="#A85463" opacity="0.72" />
          <circle cx="-4" cy="4" r="4.5" fill="#A85463" opacity="0.72" />
          <circle cx="0" cy="0.5" r="2" fill="#FAF4EB" opacity="0.85" />
        </g>

        {/* Secondary champagne blossom */}
        <g transform="translate(13, -15)">
          <circle cx="-4" cy="-3" r="4" fill="#D9B97A" opacity="0.75" />
          <circle cx="4" cy="-3" r="4" fill="#D9B97A" opacity="0.75" />
          <circle cx="4" cy="4" r="4" fill="#E8CFA0" opacity="0.8" />
          <circle cx="-4" cy="4" r="4" fill="#E8CFA0" opacity="0.8" />
          <circle cx="0" cy="0.5" r="1.8" fill="#8E3B4B" opacity="0.7" />
        </g>
      </g>

      {/* Blush terracotta accent blossoms along branches */}
      <g transform="translate(134, 48)">
        <circle cx="-5" cy="-3.5" r="5" fill="#C9856A" opacity="0.75" />
        <circle cx="5" cy="-3.5" r="5" fill="#C9856A" opacity="0.75" />
        <circle cx="5" cy="3.5" r="5" fill="#A85463" opacity="0.72" />
        <circle cx="-5" cy="3.5" r="5" fill="#A85463" opacity="0.72" />
        <circle cx="0" cy="0" r="3" fill="#FAF4EB" />
        <circle cx="0" cy="0" r="1.5" fill="#D9B97A" />
      </g>

      <g transform="translate(48, 134)">
        <circle cx="-3.5" cy="-5" r="5" fill="#C9856A" opacity="0.75" />
        <circle cx="3.5" cy="-5" r="5" fill="#C9856A" opacity="0.75" />
        <circle cx="3.5" cy="5" r="5" fill="#A85463" opacity="0.72" />
        <circle cx="-3.5" cy="5" r="5" fill="#A85463" opacity="0.72" />
        <circle cx="0" cy="0" r="3" fill="#FAF4EB" />
        <circle cx="0" cy="0" r="1.5" fill="#D9B97A" />
      </g>

      {/* Champagne gold buds & berry accents */}
      <circle cx="102" cy="32" r="3.8" fill="#D9B97A" opacity="0.85" />
      <circle cx="102" cy="32" r="1.5" fill="#8E3B4B" opacity="0.6" />
      <circle cx="32" cy="102" r="3.8" fill="#D9B97A" opacity="0.85" />
      <circle cx="32" cy="102" r="1.5" fill="#8E3B4B" opacity="0.6" />
      <circle cx="152" cy="72" r="2.6" fill="#A85463" opacity="0.65" />
      <circle cx="158" cy="66" r="2" fill="#D9B97A" opacity="0.8" />
      <circle cx="72" cy="152" r="2.6" fill="#A85463" opacity="0.65" />
      <circle cx="66" cy="158" r="2" fill="#D9B97A" opacity="0.8" />
    </svg>
  )
}

export function FloatingPetals({ count = 8 }: { count?: number }) {
  const petalStyles = [
    { top: '10%', left: '8%', size: 15, color: '#A85463', delay: '0s', duration: '7s' },
    { top: '15%', right: '12%', size: 13, color: '#C9856A', delay: '1.5s', duration: '9s' },
    { top: '40%', left: '5%', size: 16, color: '#D9B97A', delay: '3s', duration: '8s' },
    { top: '65%', right: '8%', size: 14, color: '#8E3B4B', delay: '0.8s', duration: '10s' },
    { top: '80%', left: '15%', size: 12, color: '#D9B97A', delay: '4s', duration: '7.5s' },
    { top: '85%', right: '18%', size: 15, color: '#C9856A', delay: '2s', duration: '8.5s' },
  ]

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {petalStyles.slice(0, count).map((p, i) => (
        <div
          key={i}
          className="absolute animate-breathe opacity-55"
          style={{
            top: p.top,
            left: p.left,
            right: p.right,
            width: `${p.size}px`,
            height: `${p.size * 1.5}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        >
          <svg viewBox="0 0 20 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M 10 0 C 20 10, 18 25, 10 30 C 2 25, 0 10, 10 0 Z" fill={p.color} opacity="0.65" />
          </svg>
        </div>
      ))}
    </div>
  )
}
