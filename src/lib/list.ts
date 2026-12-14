import { useEffect, useState } from 'react'
import type { MediaType } from '../api/types'

const KEY = 'reel:list'

export interface ListItem {
  id: number
  type: MediaType
  title: string
  poster: string | null
  year: string
}

function load(): ListItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(raw) ? (raw as ListItem[]) : []
  } catch {
    return []
  }
}

let items: ListItem[] = load()
const subs = new Set<(v: ListItem[]) => void>()

function commit(next: ListItem[]) {
  items = next
  localStorage.setItem(KEY, JSON.stringify(next))
  subs.forEach((f) => f(next))
}

export function toggleItem(item: ListItem) {
  const exists = items.some((i) => i.id === item.id && i.type === item.type)
  commit(
    exists
      ? items.filter((i) => !(i.id === item.id && i.type === item.type))
      : [item, ...items],
  )
}

export function clearList() {
  commit([])
}

export function exportList(): void {
  const payload = {
    app: 'reel',
    exported: new Date().toISOString(),
    count: items.length,
    items,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'reel-my-list.json'
  a.click()
  URL.revokeObjectURL(url)
}

export function useList() {
  const [value, setValue] = useState<ListItem[]>(items)
  useEffect(() => {
    subs.add(setValue)
    setValue(items)
    return () => {
      subs.delete(setValue)
    }
  }, [])
  return {
    items: value,
    toggle: toggleItem,
    clear: clearList,
    has: (id: number, type: MediaType) =>
      value.some((i) => i.id === id && i.type === type),
  }
}
