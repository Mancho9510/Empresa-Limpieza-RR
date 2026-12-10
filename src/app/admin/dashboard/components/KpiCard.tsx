'use client'

import React from 'react'
import { LrrStatCard, type LrrStatAccent } from '@/components/ui'

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
  trend?: number
  trendLabel?: string
  accent?: 'teal' | 'green' | 'amber' | 'red' | 'purple' | 'blue'
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps['accent']>, LrrStatAccent> = {
  teal: 'primary',
  green: 'success',
  amber: 'warning',
  red: 'danger',
  purple: 'accent',
  blue: 'info',
}

export default function KpiCard({
  icon,
  label,
  value,
  sub,
  trend,
  trendLabel,
  accent = 'teal',
}: KpiCardProps) {
  return (
    <LrrStatCard
      icon={icon}
      label={label}
      value={value}
      subtitle={sub}
      trend={trend}
      trendLabel={trendLabel}
      accent={ACCENT_MAP[accent]}
    />
  )
}
