'use client'

import React from 'react'

export interface LrrSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: React.ReactNode
  description?: string
  disabled?: boolean
  style?: React.CSSProperties
}

export const LrrSwitch: React.FC<LrrSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  style,
}) => {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '10px 14px',
        borderRadius: '12px',
        background: checked ? 'var(--badge-primary-bg)' : 'var(--bg-tertiary)',
        border: `1px solid ${checked ? 'var(--border-active)' : 'var(--border-default)'}`,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        ...style,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{label}</div>
        {description && (
          <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', marginTop: '2px' }}>
            {description}
          </div>
        )}
      </div>
      <span
        role="switch"
        aria-checked={checked}
        tabIndex={0}
        onClick={(e) => {
          e.preventDefault()
          if (!disabled) onChange(!checked)
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault()
            onChange(!checked)
          }
        }}
        style={{
          width: '44px',
          height: '24px',
          borderRadius: '9999px',
          background: checked ? 'var(--color-primary)' : 'var(--border-strong)',
          position: 'relative',
          transition: 'background 0.18s ease',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '3px',
            left: checked ? '23px' : '3px',
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            background: '#FFFFFF',
            transition: 'left 0.18s ease',
            boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
          }}
        />
      </span>
    </label>
  )
}
