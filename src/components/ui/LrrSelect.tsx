'use client'

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Search, Check, X } from 'lucide-react'

export interface LrrSelectOption {
  value: string
  label: string
  subtitle?: string
  badge?: string
  disabled?: boolean
  group?: string
}

export interface LrrSelectProps {
  value: string
  onChange: (value: string) => void
  options: LrrSelectOption[]
  label?: React.ReactNode
  placeholder?: string
  searchable?: boolean
  searchPlaceholder?: string
  disabled?: boolean
  id?: string
  name?: string
  ariaLabel?: string
  className?: string
  style?: React.CSSProperties
  compact?: boolean
  emptyMessage?: string
}

interface PopoverPosition {
  top: number
  left: number
  width: number
  maxHeight: number
  openUpward: boolean
}

export const LrrSelect: React.FC<LrrSelectProps> = ({
  value,
  onChange,
  options,
  label,
  placeholder = 'Seleccionar...',
  searchable,
  searchPlaceholder = 'Buscar opción...',
  disabled = false,
  id,
  name,
  ariaLabel,
  className = '',
  style,
  compact = false,
  emptyMessage = 'Sin coincidencias',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [pos, setPos] = useState<PopoverPosition | null>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const showSearch = searchable !== undefined ? searchable : options.length > 6

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)),
    [options, value]
  )

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.subtitle || ''} ${opt.group || ''} ${opt.badge || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [options, query])

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const margin = 8

    const spaceBelow = viewportH - rect.bottom - margin
    const spaceAbove = rect.top - margin
    const desiredHeight = Math.min(280, Math.max(120, options.length * 46 + (showSearch ? 54 : 12)))

    const openUpward = spaceBelow < Math.min(desiredHeight, 200) && spaceAbove > spaceBelow
    const availableSpace = openUpward ? spaceAbove : spaceBelow
    const maxHeight = Math.max(140, Math.min(300, availableSpace - 8))

    const minWidth = Math.min(viewportW - margin * 2, Math.max(rect.width, 200))
    let left = rect.left
    if (left + minWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - minWidth)
    }

    const top = openUpward
      ? Math.max(margin, rect.top - Math.min(maxHeight, desiredHeight) - 6)
      : rect.bottom + 6

    setPos({
      top,
      left,
      width: minWidth,
      maxHeight,
      openUpward,
    })
  }, [options.length, showSearch])

  useEffect(() => {
    if (!isOpen) return
    updatePosition()

    if (showSearch) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus()
      })
    }

    const handleOutside = (ev: MouseEvent | TouchEvent) => {
      const target = ev.target as Node | null
      if (!target) return
      if (triggerRef.current?.contains(target)) return
      if (popoverRef.current?.contains(target)) return
      setIsOpen(false)
      setQuery('')
    }

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' || ev.key === 'Tab') {
        setIsOpen(false)
        setQuery('')
        if (ev.key === 'Escape') triggerRef.current?.focus()
      }
    }

    const handleScrollOrResize = (ev: Event) => {
      if (ev.type === 'scroll' && popoverRef.current?.contains(ev.target as Node)) {
        return
      }
      updatePosition()
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside, { passive: true })
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('scroll', handleScrollOrResize, true)

    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, true)
    }
  }, [isOpen, showSearch, updatePosition])

  const groupedItems = useMemo(() => {
    const groups: { name: string | null; items: LrrSelectOption[] }[] = []
    const map = new Map<string | null, LrrSelectOption[]>()
    for (const opt of filteredOptions) {
      const key = opt.group || null
      if (!map.has(key)) {
        const list: LrrSelectOption[] = []
        map.set(key, list)
        groups.push({ name: key, items: list })
      }
      map.get(key)!.push(opt)
    }
    return groups
  }, [filteredOptions])

  const popoverNode =
    isOpen && pos && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            className="lrr-select-popover"
            role="listbox"
            aria-label={ariaLabel || placeholder}
            style={{
              position: 'fixed',
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${pos.width}px`,
              maxHeight: `${pos.maxHeight}px`,
              zIndex: 100000,
            }}
          >
            {showSearch && (
              <div className="lrr-select-search-wrap">
                <Search size={14} className="lrr-select-search-icon" />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="lrr-select-search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
                {query && (
                  <button
                    type="button"
                    className="lrr-select-search-clear"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}

            <div className="lrr-select-list">
              {filteredOptions.length === 0 ? (
                <div className="lrr-select-empty">{emptyMessage}</div>
              ) : (
                groupedItems.map((grp, gIdx) => (
                  <React.Fragment key={grp.name ?? `grp-${gIdx}`}>
                    {grp.name && <div className="lrr-select-group-label">{grp.name}</div>}
                    {grp.items.map((opt) => {
                      const isSelected = String(opt.value) === String(value)
                      return (
                        <button
                          key={`${opt.value}-${opt.label}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={opt.disabled}
                          className={`lrr-select-option${isSelected ? ' is-selected' : ''}${opt.disabled ? ' is-disabled' : ''}`}
                          onClick={() => {
                            if (opt.disabled) return
                            onChange(opt.value)
                            setIsOpen(false)
                            setQuery('')
                          }}
                        >
                          <div className="lrr-select-option-body">
                            <span className="lrr-select-option-label">{opt.label}</span>
                            {opt.subtitle && (
                              <span className="lrr-select-option-subtitle">{opt.subtitle}</span>
                            )}
                          </div>
                          <div className="lrr-select-option-right">
                            {opt.badge && <span className="lrr-select-option-badge">{opt.badge}</span>}
                            {isSelected && <Check size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />}
                          </div>
                        </button>
                      )
                    })}
                  </React.Fragment>
                ))
              )}
            </div>
          </div>,
          document.body
        )
      : null

  return (
    <div>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={id}
        name={name}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return
          if (isOpen) setQuery('')
          setIsOpen((prev) => !prev)
        }}
        className={`lrr-select-trigger${compact ? ' is-compact' : ''}${isOpen ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
        style={style}
      >
        <span className={`lrr-select-trigger-text${!selectedOption ? ' is-placeholder' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className="lrr-select-chevron"
          style={{
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>
      {popoverNode}
    </div>
  )
}
