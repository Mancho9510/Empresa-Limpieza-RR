import React from 'react'
import { LrrCard } from './LrrCard'

export interface LrrTableProps {
  children: React.ReactNode
  tableClassName?: string
  containerClassName?: string
  cardClassName?: string
  tableStyle?: React.CSSProperties
  style?: React.CSSProperties
}

export const LrrTable: React.FC<LrrTableProps> = ({
  children,
  tableClassName = '',
  containerClassName = '',
  cardClassName = '',
  tableStyle,
  style,
}) => {
  return (
    <LrrCard
      className={[containerClassName, cardClassName].filter(Boolean).join(' ')}
      padding="0"
      style={{ overflowX: 'auto', ...style }}
    >
      <table className={tableClassName} style={tableStyle}>
        {children}
      </table>
    </LrrCard>
  )
}
