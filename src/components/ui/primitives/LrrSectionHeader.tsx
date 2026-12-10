'use client'

import React from 'react'

export interface LrrSectionHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  icon?: React.ReactNode
  actions?: React.ReactNode
  style?: React.CSSProperties
}

export const LrrSectionHeader: React.FC<LrrSectionHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
  style,
}) => {
  return (
    <div className="section-header" style={style}>
      <div style={{ minWidth: 0 }}>
        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display-stack)',
            fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)',
            fontWeight: 800,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          {icon && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                background: 'var(--brand-gradient-subtle)',
                color: 'var(--color-primary)',
                border: '1px solid var(--border-default)',
                flexShrink: 0,
              }}
            >
              {icon}
            </span>
          )}
          <span>{title}</span>
        </h1>
        {subtitle && (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
            {subtitle}
          </div>
        )}
      </div>
      {actions && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {actions}
        </div>
      )}
    </div>
  )
}
