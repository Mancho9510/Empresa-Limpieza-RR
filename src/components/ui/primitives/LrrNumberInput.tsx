'use client'

import React from 'react'

export interface LrrNumberInputProps {
  value: number | null
  onChange: (value: number | null) => void
  label?: React.ReactNode
  unit?: string
  placeholder?: string
  min?: number
  max?: number
  step?: string | number
  required?: boolean
  disabled?: boolean
  allowNull?: boolean
  allowZeroDisplay?: boolean
  hint?: string
  id?: string
  className?: string
  style?: React.CSSProperties
  inputStyle?: React.CSSProperties
}

export const LrrNumberInput: React.FC<LrrNumberInputProps> = ({
  value,
  onChange,
  label,
  unit,
  placeholder = '0',
  min = 0,
  max,
  step = 'any',
  required = false,
  disabled = false,
  allowNull = false,
  allowZeroDisplay = false,
  hint,
  id,
  className = '',
  style,
  inputStyle,
}) => {
  const displayValue =
    value === null || value === undefined
      ? ''
      : !allowZeroDisplay && value === 0
      ? ''
      : value

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '') {
      onChange(allowNull ? null : 0)
      return
    }
    let parsed = parseFloat(raw)
    if (Number.isNaN(parsed)) parsed = 0
    if (min !== undefined && parsed < min) parsed = min
    if (max !== undefined && parsed > max) parsed = max
    onChange(parsed)
  }

  const inputEl = (
    <input
      id={id}
      type="number"
      min={min}
      max={max}
      step={step}
      required={required}
      disabled={disabled}
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      className={`form-input tabular-nums ${className}`.trim()}
      style={{
        ...(unit ? { paddingRight: '58px' } : {}),
        ...inputStyle,
      }}
    />
  )

  return (
    <div style={style}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      {unit ? (
        <div className="input-with-unit">
          {inputEl}
          <span className="input-unit-badge">{unit}</span>
        </div>
      ) : (
        inputEl
      )}
      {hint && (
        <div style={{ fontSize: '0.74rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
          {hint}
        </div>
      )}
    </div>
  )
}
