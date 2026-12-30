'use client'

import React from 'react'
import type { LrrButtonVariant } from './LrrButton'

export interface LrrIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: LrrButtonVariant
  size?: 'sm' | 'md'
  label: string
}

const VARIANT_CLASSES: Record<LrrButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  accent: 'btn-accent',
  whatsapp: 'btn-whatsapp',
  save: 'btn-save',
  danger: 'btn-danger',
  warning: 'btn-warning',
  ghost: 'btn-ghost',
}

export const LrrIconButton: React.FC<LrrIconButtonProps> = ({
  variant = 'secondary',
  size = 'sm',
  label,
  className = '',
  style,
  type = 'button',
  children,
  ...rest
}) => {
  const classes = ['btn', 'btn-icon', VARIANT_CLASSES[variant], size === 'sm' ? 'btn-sm' : '', className]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      aria-label={label}
      title={rest.title || label}
      className={classes}
      style={style}
      {...rest}
    >
      {children}
    </button>
  )
}
