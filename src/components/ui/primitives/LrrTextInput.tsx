'use client'

import React from 'react'

export interface LrrTextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: React.ReactNode
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: string
  containerStyle?: React.CSSProperties
}

export const LrrTextInput: React.FC<LrrTextInputProps> = ({
  label,
  value,
  onChange,
  error,
  hint,
  containerStyle,
  className = '',
  style,
  id,
  ...rest
}) => {
  return (
    <div style={containerStyle}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`form-input ${className}`.trim()}
        style={{
          ...(error ? { borderColor: 'var(--color-error)' } : {}),
          ...style,
        }}
        {...rest}
      />
      {error && (
        <div style={{ fontSize: '0.74rem', color: 'var(--color-error)', marginTop: '4px', fontWeight: 600 }}>
          {error}
        </div>
      )}
      {hint && !error && (
        <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
          {hint}
        </div>
      )}
    </div>
  )
}

export interface LrrTextAreaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  label?: React.ReactNode
  value: string
  onChange: (value: string) => void
  hint?: string
  containerStyle?: React.CSSProperties
}

export const LrrTextArea: React.FC<LrrTextAreaProps> = ({
  label,
  value,
  onChange,
  hint,
  containerStyle,
  className = '',
  style,
  rows = 3,
  id,
  ...rest
}) => {
  return (
    <div style={containerStyle}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`form-textarea ${className}`.trim()}
        style={style}
        {...rest}
      />
      {hint && (
        <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
          {hint}
        </div>
      )}
    </div>
  )
}
