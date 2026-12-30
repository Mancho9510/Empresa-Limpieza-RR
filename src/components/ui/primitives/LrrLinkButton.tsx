import React from 'react'
import Link from 'next/link'
import type { LrrButtonSize, LrrButtonVariant } from './LrrButton'

export interface LrrLinkButtonProps {
  href: string
  external?: boolean
  variant?: LrrButtonVariant
  size?: LrrButtonSize
  fullWidth?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  className?: string
  style?: React.CSSProperties
  id?: string
  title?: string
  'aria-label'?: string
  onClick?: React.MouseEventHandler<HTMLAnchorElement>
  children?: React.ReactNode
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

export const LrrLinkButton: React.FC<LrrLinkButtonProps> = ({
  href,
  external = false,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  style,
  id,
  title,
  'aria-label': ariaLabel,
  onClick,
  children,
}) => {
  const classes = ['btn', VARIANT_CLASSES[variant], SIZE_CLASSES[size], className]
    .filter(Boolean)
    .join(' ')

  const mergedStyle: React.CSSProperties = {
    ...(fullWidth ? { width: '100%' } : {}),
    ...style,
  }

  const isNativeAnchor =
    external ||
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#')

  if (isNativeAnchor) {
    return (
      <a
        href={href}
        id={id}
        title={title}
        aria-label={ariaLabel}
        className={classes}
        style={mergedStyle}
        onClick={onClick}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </a>
    )
  }

  return (
    <Link
      href={href}
      id={id}
      title={title}
      aria-label={ariaLabel}
      className={classes}
      style={mergedStyle}
      onClick={onClick}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  )
}
