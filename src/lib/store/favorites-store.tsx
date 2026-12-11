'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Favorites Store — Limpieza RR
 * Persiste IDs de productos favoritos en localStorage de forma segura para SSR.
 */

const STORAGE_KEY = 'lrr_favorites'
const EMPTY_FAVS: string[] = []

let listeners: Array<() => void> = []
let state: string[] = EMPTY_FAVS

function getSnapshot(): string[] {
  return state
}

function getServerSnapshot(): string[] {
  return EMPTY_FAVS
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
        state = parsed.filter((item): item is string => typeof item === 'string')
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
      state = state.filter((f) => f !== safeId)
    } else {
      state = [...state, safeId]
    }
    emitChange()
    return !exists
  }, [])

  const clearFavorites = useCallback(() => {
    state = EMPTY_FAVS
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
