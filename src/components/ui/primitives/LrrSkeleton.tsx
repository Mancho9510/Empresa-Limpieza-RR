import React from 'react'

export interface LrrSkeletonProps {
  width?: string
  height?: string
  radius?: string
  count?: number
  gap?: string
  className?: string
  style?: React.CSSProperties
}

export const LrrSkeleton: React.FC<LrrSkeletonProps> = ({
  width = '100%',
  height = '18px',
  radius = 'var(--radius-md)',
  count = 1,
  gap = '10px',
  className = '',
  style,
}) => {
  if (count <= 1) {
    return (
      <div
        aria-hidden="true"
        className={['skeleton', className].filter(Boolean).join(' ')}
        style={{ width, height, borderRadius: radius, ...style }}
      />
    )
  }

  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap, width }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={['skeleton', className].filter(Boolean).join(' ')}
          style={{ width: '100%', height, borderRadius: radius, ...style }}
        />
      ))}
    </div>
  )
}
