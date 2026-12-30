'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Favorites Store — Limpieza RR
 * Maneja productos favoritos con persistencia en localStorage (SSR-safe).
 */

const STORAGE_KEY = 'lrr_favorites'
const EMPTY_FAVORITES: string[] = []

let listeners: Array<() => void> = []
let state: string[] = EMPTY_FAVORITES

function getSnapshot(): string[] {
  return state
}

function getServerSnapshot(): string[] {
  return EMPTY_FAVORITES
}

function subscribe(listener: () => void) {
  listeners.push(listener)
  return () => {
    listeners = listeners.filter((l) => l !== listener)
  }
}

function emitChange() {
  for (const listener of listeners) {
    listener()
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        state = parsed.filter((id): id is string => typeof id === 'string')
      }
    }
  } catch {
    /* ignore */
  }
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const isFavorite = useCallback(
    (id: string) => favorites.includes(String(id)),
    [favorites]
  )

  const toggleFavorite = useCallback((id: string): boolean => {
    const safeId = String(id)
    const exists = state.includes(safeId)
    if (exists) {
      state = state.filter((item) => item !== safeId)
    } else {
      state = [...state, safeId]
    }
    emitChange()
    return !exists
  }, [])

  const clearFavorites = useCallback(() => {
    state = EMPTY_FAVORITES
    emitChange()
  }, [])

  return {
    favorites,
    count: favorites.length,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  }
}
