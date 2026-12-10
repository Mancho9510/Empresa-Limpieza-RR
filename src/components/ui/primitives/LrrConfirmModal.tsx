'use client'

import React from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { LrrModal } from './LrrModal'
import { LrrButton } from './LrrButton'

export interface LrrConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  message: React.ReactNode
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'primary'
  loading?: boolean
}

export const LrrConfirmModal: React.FC<LrrConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger',
  loading = false,
}) => {
  const borderColor =
    variant === 'danger'
      ? 'var(--badge-danger-border)'
      : variant === 'warning'
      ? 'var(--badge-warning-border)'
      : 'var(--border-active)'

  return (
    <LrrModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="440px"
      borderColor={borderColor}
      zIndex={1500}
      title={title}
      icon={
        variant === 'danger' ? (
          <Trash2 size={18} />
        ) : (
          <AlertTriangle size={18} />
        )
      }
      footer={
        <>
          <LrrButton variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelText}
          </LrrButton>
          <LrrButton
            variant={variant === 'danger' ? 'danger' : variant === 'warning' ? 'warning' : 'primary'}
            size="sm"
            loading={loading}
            onClick={async () => {
              await onConfirm()
              onClose()
            }}
          >
            {confirmText}
          </LrrButton>
        </>
      }
    >
      <div style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
        {message}
      </div>
    </LrrModal>
  )
}
