import React from 'react'

export interface LrrCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article'
  variant?: 'default' | 'highlight' | 'subtle'
  interactive?: boolean
  padding?: string
}

export const LrrCard: React.FC<LrrCardProps> = ({
  as = 'div',
  variant = 'default',
  interactive = false,
  padding = '20px',
  children,
  className = '',
  style,
  ...rest
}) => {
  const classes = [
    'lrr-card',
    interactive ? 'lrr-card-interactive' : '',
    variant === 'highlight' ? 'lrr-card-highlight' : '',
    variant === 'subtle' ? 'lrr-card-subtle' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const Component = as

  return (
    <Component
      className={classes}
      style={{
        padding,
        ...(interactive ? { cursor: 'pointer' } : {}),
        ...style,
      }}
      {...rest}
    >
      {children}
    </Component>
  )
}
