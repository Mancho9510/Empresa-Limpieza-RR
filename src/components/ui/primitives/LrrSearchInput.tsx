'use client'

import React from 'react'
import { Search, X } from 'lucide-react'

export interface LrrSearchInputProps {
  value: string
  onChange: (value: string) => void
  onEnter?: () => void
  placeholder?: string
  label?: string
  compact?: boolean
  id?: string
  className?: string
  style?: React.CSSProperties
  inputStyle?: React.CSSProperties
  ariaLabel?: string
}

export const LrrSearchInput: React.FC<LrrSearchInputProps> = ({
  value,
  onChange,
  onEnter,
  placeholder = 'Buscar...',
  label,
  compact = false,
  id,
  className = '',
  style,
  inputStyle,
  ariaLabel,
}) => {
  return (
    <div className={className} style={{ position: 'relative', ...style }}>
      {label && (
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Search size={12} color="var(--color-primary)" />
          <span>{label}</span>
        </label>
      )}
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type="text"
          className="form-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault()
              onEnter()
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel || label || placeholder}
          style={{
            paddingLeft: '38px',
            paddingRight: value ? '34px' : '12px',
            minHeight: compact ? '40px' : '44px',
            fontSize: '0.9rem',
            ...inputStyle,
          }}
        />
        <Search
          size={16}
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-tertiary)',
            pointerEvents: 'none',
          }}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Limpiar búsqueda"
            aria-label="Limpiar búsqueda"
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'var(--text-tertiary)',
              cursor: 'pointer',
              padding: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
