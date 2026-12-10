'use client'

import { useSyncExternalStore } from 'react'
import type { Contract, Profile } from './types'
import { buildDemoContracts, DEMO_PROFILE } from './demo-data'

const STORAGE_KEY = 'easycontract:v1'

export interface AppState {
  ready: boolean
  profile: Profile | null
  contracts: Contract[]
}

const SERVER_STATE: AppState = { ready: false, profile: null, contracts: [] }
let state: AppState = SERVER_STATE
let initStarted = false
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile: state.profile, contracts: state.contracts }))
  } catch (err) {
    console.error('[EasyContract] Failed to persist state', err)
  }
}

function setState(next: Partial<AppState>) {
  state = { ...state, ...next }
  persist()
  emit()
}

async function init() {
  if (initStarted || typeof window === 'undefined') return
  initStarted = true
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { profile: Profile | null; contracts: Contract[] }
      state = { ready: true, profile: parsed.profile, contracts: parsed.contracts ?? [] }
      emit()
      return
    }
  } catch {
    // corrupt storage — fall through to reseed
  }
  const contracts = await buildDemoContracts()
  state = { ready: true, profile: null, contracts }
  persist()
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  void init()
  return () => listeners.delete(listener)
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE)
}

export function useContract(id: string | undefined) {
  const s = useAppState()
  return { ready: s.ready, contract: s.contracts.find((c) => c.id === id) ?? null, profile: s.profile }
}

export const store = {
  getState: () => state,
  signIn(profile: Profile) {
    setState({ profile })
  },
  demoLogin() {
    setState({ profile: { ...DEMO_PROFILE, createdAt: new Date().toISOString() } })
  },
  signOut() {
    setState({ profile: null })
  },
  updateProfile(patch: Partial<Profile>) {
    if (!state.profile) return
    setState({ profile: { ...state.profile, ...patch } })
  },
  upsertContract(contract: Contract) {
    const exists = state.contracts.some((c) => c.id === contract.id)
    setState({
      contracts: exists
        ? state.contracts.map((c) => (c.id === contract.id ? contract : c))
        : [contract, ...state.contracts],
    })
  },
  getContract(id: string) {
    return state.contracts.find((c) => c.id === id) ?? null
  },
  async resetDemo() {
    const contracts = await buildDemoContracts()
    setState({ contracts })
  },
}

export function generateContractId(existing: Contract[]): string {
  const year = new Date().getFullYear()
  for (;;) {
    const n = 1000 + Math.floor(Math.random() * 9000)
    const id = `EC-${year}-${n}`
    if (!existing.some((c) => c.id === id)) return id
  }
}
