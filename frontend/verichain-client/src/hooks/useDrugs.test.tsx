import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useDrugs } from './useDrugs'
import type { Drug } from '../types/drug'

const DRUGS: Drug[] = [
  { drugId: 1, drugName: 'Amoxicillin', strength: '500mg', form: 'Capsule' },
  { drugId: 2, drugName: 'Ibuprofen',   strength: '400mg', form: 'Tablet'  },
]

function mockFetch(data: unknown, ok = true, status = 200) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => data,
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch(DRUGS))
})

afterEach(() => {
  vi.restoreAllMocks()
})

// ─ Initial fetch ────────────────────────────────────────────────────────────
describe('useDrugs – initial load', () => {
  it('loads drugs from /api/drugs', async () => {
    const { result } = renderHook(() => useDrugs())

    // Loading starts true
    expect(result.current.loading).toBe(true)

    // Wait for fetch to resolve
    await act(async () => {})

    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
    expect(result.current.drugs).toEqual(DRUGS)
  })

  it('sets error on server failure', async () => {
    vi.stubGlobal('fetch', mockFetch(null, false, 500))

    const { result } = renderHook(() => useDrugs())
    await act(async () => {})

    expect(result.current.error).toMatch(/500/)
    expect(result.current.drugs).toHaveLength(0)
  })
})

// ─ addDrug ──────────────────────────────────────────────────────────────────
describe('useDrugs – addDrug', () => {
  it('POSTs and appends the new drug to state', async () => {
    const newDrug: Drug = { drugId: 3, drugName: 'Metformin', strength: '850mg', form: 'Tablet' }

    // First call (GET) returns the initial list; second call (POST) returns the new drug
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => DRUGS })
        .mockResolvedValueOnce({ ok: true, status: 201, json: async () => newDrug }),
    )

    const { result } = renderHook(() => useDrugs())
    await act(async () => {})
    expect(result.current.drugs).toHaveLength(2)

    await act(async () => {
      const res = await result.current.addDrug({ drugName: 'Metformin', strength: '850mg', form: 'Tablet' })
      expect(res.ok).toBe(true)
    })

    expect(result.current.drugs).toHaveLength(3)
    expect(result.current.drugs[2]).toEqual(newDrug)
  })

  it('returns an error when POST fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => DRUGS })
        .mockResolvedValueOnce({ ok: false, status: 409, json: async () => null }),
    )

    const { result } = renderHook(() => useDrugs())
    await act(async () => {})

    await act(async () => {
      const res = await result.current.addDrug({ drugName: 'Duplicate' })
      expect(res.ok).toBe(false)
      expect(res.error).toMatch(/409/)
    })

    // State unchanged
    expect(result.current.drugs).toHaveLength(2)
  })
})

// ─ deleteDrug ───────────────────────────────────────────────────────────────
describe('useDrugs – deleteDrug', () => {
  it('removes the drug from state after successful DELETE', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => DRUGS })
        .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null }),
    )

    const { result } = renderHook(() => useDrugs())
    await act(async () => {})

    await act(async () => {
      const res = await result.current.deleteDrug(1)
      expect(res.ok).toBe(true)
    })

    expect(result.current.drugs).toHaveLength(1)
    expect(result.current.drugs[0].drugId).toBe(2)
  })
})
