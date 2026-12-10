'use client'

import React from 'react'

export interface LrrTabOption<T extends string = string> {
  id: T
  label: string
  icon?: React.ReactNode
  badge?: number | string
}

export interface LrrTabsProps<T extends string = string> {
  tabs: LrrTabOption<T>[]
  activeId: T
  onChange: (id: T) => void
  variant?: 'pills' | 'grid'
  style?: React.CSSProperties
}

export function LrrTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  variant = 'pills',
  style,
}: LrrTabsProps<T>) {
  return (
    <div
      className={variant === 'grid' ? 'subtabs-grid-mobile' : 'hub-subtabs-bar'}
      role="tablist"
      style={style}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onChange(tab.id)}
            style={{ fontWeight: isActive ? 800 : 600, whiteSpace: 'nowrap' }}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && Number(tab.badge) !== 0 && (
              <span
                className="tabular-nums"
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--badge-primary-bg)',
                  color: isActive ? '#FFFFFF' : 'var(--badge-primary-text)',
                }}
              >
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
