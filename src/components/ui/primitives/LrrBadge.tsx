'use client'

import React from 'react'

export type LrrBadgeVariant =
  | 'neutral'
  | 'primary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'accent'

export interface LrrBadgeProps {
  children: React.ReactNode
  variant?: LrrBadgeVariant
  icon?: React.ReactNode
  style?: React.CSSProperties
  className?: string
}

const BADGE_VARS: Record<LrrBadgeVariant, { color: string; bg: string; border: string }> = {
  neutral: {
    color: 'var(--badge-neutral-text)',
    bg: 'var(--badge-neutral-bg)',
    border: 'var(--badge-neutral-border)',
  },
  primary: {
    color: 'var(--badge-primary-text)',
    bg: 'var(--badge-primary-bg)',
    border: 'var(--badge-primary-border)',
  },
  info: {
    color: 'var(--badge-info-text)',
    bg: 'var(--badge-info-bg)',
    border: 'var(--badge-info-border)',
  },
  success: {
    color: 'var(--badge-success-text)',
    bg: 'var(--badge-success-bg)',
    border: 'var(--badge-success-border)',
  },
  warning: {
    color: 'var(--badge-warning-text)',
    bg: 'var(--badge-warning-bg)',
    border: 'var(--badge-warning-border)',
  },
  danger: {
    color: 'var(--badge-danger-text)',
    bg: 'var(--badge-danger-bg)',
    border: 'var(--badge-danger-border)',
  },
  accent: {
    color: 'var(--badge-accent-text)',
    bg: 'var(--badge-accent-bg)',
    border: 'var(--badge-accent-border)',
  },
}

export const LrrBadge: React.FC<LrrBadgeProps> = ({
  children,
  variant = 'neutral',
  icon,
  style,
  className = '',
}) => {
  const palette = BADGE_VARS[variant]
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 10px',
        borderRadius: '9999px',
        fontSize: '0.72rem',
        fontWeight: 700,
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.color,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {icon}
      {children}
    </span>
  )
}
