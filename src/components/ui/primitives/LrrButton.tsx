'use client'

import React from 'react'
import { Loader2 } from 'lucide-react'

export type LrrButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'whatsapp'
  | 'save'
  | 'danger'
  | 'warning'
  | 'ghost'

export type LrrButtonSize = 'sm' | 'md' | 'lg'

export interface LrrButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: LrrButtonVariant
  size?: LrrButtonSize
  loading?: boolean
  fullWidth?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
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

const SIZE_CLASSES: Record<LrrButtonSize, string> = {
  sm: 'btn-sm',
  md: '',
  lg: 'btn-lg',
}

export const LrrButton: React.FC<LrrButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  children,
  className = '',
  style,
  disabled,
  type = 'button',
  ...rest
}) => {
  const classes = ['btn', VARIANT_CLASSES[variant], SIZE_CLASSES[size], className]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      style={{
        ...(fullWidth ? { width: '100%' } : {}),
        ...style,
      }}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="animate-spin" style={{ flexShrink: 0 }} /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
}
