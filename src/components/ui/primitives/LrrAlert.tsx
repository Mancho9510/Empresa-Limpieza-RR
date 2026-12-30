import React from 'react'

export type LrrAlertVariant = 'info' | 'warning' | 'success' | 'danger'

export interface LrrAlertProps {
  variant?: LrrAlertVariant
  title?: React.ReactNode
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}

const ALERT_VARS: Record<LrrAlertVariant, { bg: string; border: string; color: string }> = {
  info: {
    bg: 'var(--badge-info-bg)',
    border: 'var(--badge-info-border)',
    color: 'var(--badge-info-text)',
  },
  warning: {
    bg: 'var(--badge-warning-bg)',
    border: 'var(--badge-warning-border)',
    color: 'var(--badge-warning-text)',
  },
  success: {
    bg: 'var(--badge-success-bg)',
    border: 'var(--badge-success-border)',
    color: 'var(--badge-success-text)',
  },
  danger: {
    bg: 'var(--badge-danger-bg)',
    border: 'var(--badge-danger-border)',
    color: 'var(--badge-danger-text)',
  },
}

export const LrrAlert: React.FC<LrrAlertProps> = ({
  variant = 'info',
  title,
  icon,
  action,
  className = '',
  style,
  children,
}) => {
  const palette = ALERT_VARS[variant]

  return (
    <div
      role="status"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.color,
        fontSize: 'var(--text-sm)',
        lineHeight: 1.5,
        textAlign: 'left',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1, minWidth: 0 }}>
        {icon && (
          <span style={{ display: 'inline-flex', flexShrink: 0, marginTop: '2px' }}>
            {icon}
          </span>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
          {title && <strong style={{ fontWeight: 700 }}>{title}</strong>}
          <div>{children}</div>
        </div>
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  )
}
