'use client'

import React from 'react'
import { TrendingDown, TrendingUp } from 'lucide-react'

export type LrrStatAccent = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'accent'

export interface LrrStatCardProps {
  label: string
  value: React.ReactNode
  subtitle?: React.ReactNode
  icon?: React.ReactNode
  trend?: number
  trendLabel?: string
  accent?: LrrStatAccent
  style?: React.CSSProperties
}

const ACCENT_COLORS: Record<LrrStatAccent, string> = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-error)',
  info: 'var(--color-info)',
  accent: 'var(--color-accent)',
}

export const LrrStatCard: React.FC<LrrStatCardProps> = ({
  label,
  value,
  subtitle,
  icon,
  trend,
  trendLabel,
  accent = 'primary',
  style,
}) => {
  const color = ACCENT_COLORS[accent]
  const hasTrend = trend !== undefined
  const isPositive = (trend ?? 0) >= 0

  return (
    <div
      className="lrr-card"
      style={{
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        position: 'relative',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: color,
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}
        >
          {label}
        </span>
        {icon && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '30px',
              height: '30px',
              borderRadius: '9px',
              background: 'var(--bg-tertiary)',
              color,
            }}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className="tabular-nums"
        style={{
          fontSize: '1.4rem',
          fontWeight: 800,
          fontFamily: 'var(--font-display-stack)',
          color: 'var(--text-primary)',
          lineHeight: 1.15,
        }}
      >
        {value}
      </div>
      {(subtitle || hasTrend) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          {(subtitle || trendLabel) && (
            <span style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)' }}>
              {subtitle ?? trendLabel}
            </span>
          )}
          {hasTrend && (
            <span
              className="tabular-nums"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: '9999px',
                background: isPositive ? 'var(--badge-success-bg)' : 'var(--badge-danger-bg)',
                color: isPositive ? 'var(--badge-success-text)' : 'var(--badge-danger-text)',
              }}
            >
              {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {Math.abs(trend!)}%
            </span>
          )}
        </div>
      )}
    </div>
  )
}
