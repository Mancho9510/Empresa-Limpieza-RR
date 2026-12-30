import React from 'react'

export interface LrrListProps {
  as?: 'ul' | 'ol'
  variant?: 'plain' | 'divided' | 'compact' | 'cards'
  gap?: string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}

export const LrrList: React.FC<LrrListProps> = ({
  as = 'ul',
  variant = 'plain',
  gap,
  className = '',
  style,
  children,
}) => {
  const Component = as
  const resolvedGap =
    gap ?? (variant === 'compact' ? '4px' : variant === 'cards' ? '10px' : '8px')

  return (
    <Component
      className={className}
      data-variant={variant}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: resolvedGap,
        listStyle: 'none',
        margin: 0,
        padding: 0,
        ...style,
      }}
    >
      {children}
    </Component>
  )
}

export interface LrrListItemProps {
  left?: React.ReactNode
  title?: React.ReactNode
  subtitle?: React.ReactNode
  right?: React.ReactNode
  tabularRight?: boolean
  bordered?: boolean
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
}

export const LrrListItem: React.FC<LrrListItemProps> = ({
  left,
  title,
  subtitle,
  right,
  tabularRight = true,
  bordered = false,
  className = '',
  style,
  children,
}) => {
  const hasStructured = title !== undefined || subtitle !== undefined || left !== undefined || right !== undefined

  return (
    <li
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        ...(bordered
          ? {
              padding: '8px 0',
              borderBottom: '1px solid var(--border-subtle)',
            }
          : {}),
        ...style,
      }}
    >
      {hasStructured ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
            {left}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
              {title && (
                <span style={{ color: 'var(--text-primary)', fontSize: 'var(--text-sm)', lineHeight: 1.35 }}>
                  {title}
                </span>
              )}
              {subtitle && (
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)', lineHeight: 1.3 }}>
                  {subtitle}
                </span>
              )}
              {children}
            </div>
          </div>
          {right !== undefined && (
            <span
              className={tabularRight ? 'tabular-nums' : undefined}
              style={{ flexShrink: 0, color: 'var(--text-secondary)', fontWeight: 600, fontSize: 'var(--text-sm)' }}
            >
              {right}
            </span>
          )}
        </>
      ) : (
        children
      )}
    </li>
  )
}
