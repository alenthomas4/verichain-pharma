import { describe, it, expect } from 'vitest'
import { formatDate, getExpiryStatus, drugLabel } from './DrugRegistryPage'
import type { Drug } from '../types/drug'

// ─ formatDate ───────────────────────────────────────────────────────────────
describe('formatDate', () => {
  it('returns em-dash for null', () => {
    expect(formatDate(null)).toBe('—')
  })

  it('returns em-dash for undefined', () => {
    expect(formatDate(undefined)).toBe('—')
  })

  it('formats an ISO date string', () => {
    // Use a fixed date and verify it contains the year
    const result = formatDate('2028-06-30')
    expect(result).toContain('2028')
    expect(result).toContain('Jun')
    expect(result).toContain('30')
  })
})

// ─ getExpiryStatus ──────────────────────────────────────────────────────────
describe('getExpiryStatus', () => {
  it('returns UNKNOWN when no expiry date', () => {
    expect(getExpiryStatus(undefined)).toBe('UNKNOWN')
    expect(getExpiryStatus('')).toBe('UNKNOWN')
  })

  it('returns EXPIRED for a past date', () => {
    expect(getExpiryStatus('2000-01-01')).toBe('EXPIRED')
  })

  it('returns VALID for a date far in the future', () => {
    expect(getExpiryStatus('2099-12-31')).toBe('VALID')
  })

  it('returns EXPIRING_SOON for a date within 30 days', () => {
    const soon = new Date()
    soon.setDate(soon.getDate() + 10)
    const isoSoon = soon.toISOString().split('T')[0]
    expect(getExpiryStatus(isoSoon)).toBe('EXPIRING_SOON')
  })
})

// ─ drugLabel ────────────────────────────────────────────────────────────────
describe('drugLabel', () => {
  it('returns just the name when no strength', () => {
    const drug: Drug = { drugId: 1, drugName: 'Ibuprofen' }
    expect(drugLabel(drug)).toBe('Ibuprofen')
  })

  it('combines name and strength', () => {
    const drug: Drug = { drugId: 2, drugName: 'Amoxicillin', strength: '500mg' }
    expect(drugLabel(drug)).toBe('Amoxicillin 500mg')
  })

  it('handles empty strength string', () => {
    const drug: Drug = { drugId: 3, drugName: 'Metformin', strength: '' }
    expect(drugLabel(drug)).toBe('Metformin')
  })
})
