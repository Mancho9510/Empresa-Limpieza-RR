'use client'

import React from 'react'
import { Inbox } from 'lucide-react'

export interface LrrEmptyStateProps {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  style?: React.CSSProperties
}

export const LrrEmptyState: React.FC<LrrEmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  style,
}) => {
  return (
    <div
      className="lrr-card"
      style={{
        textAlign: 'center',
        padding: '44px 24px',
        color: 'var(--text-tertiary)',
        ...style,
      }}
    >
      <div
        style={{
          margin: '0 auto 12px',
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: 'var(--brand-gradient-subtle)',
          border: '1px solid var(--border-default)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-primary)',
        }}
      >
        {icon || <Inbox size={26} />}
      </div>
      <h3
        style={{
          color: 'var(--text-primary)',
          margin: '0 0 6px 0',
          fontSize: '1.08rem',
          fontWeight: 800,
        }}
      >
        {title}
      </h3>
      {description && (
        <p style={{ fontSize: '0.86rem', margin: '0 auto 18px', maxWidth: '440px', color: 'var(--text-secondary)' }}>
          {description}
        </p>
      )}
      {action && <div style={{ display: 'flex', justifyContent: 'center' }}>{action}</div>}
    </div>
  )
}
