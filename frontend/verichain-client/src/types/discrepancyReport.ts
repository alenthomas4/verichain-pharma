export type DiscrepancyType =
  | 'QUANTITY_MISMATCH'
  | 'DAMAGED_GOODS'
  | 'MISSING_BATCH'
  | 'WRONG_DRUG'
  | 'EXPIRED_DRUG'
  | 'OTHER'

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED'

export interface DiscrepancyReport {
  reportId?: number
  facilityId: number
  drugId?: number | null
  batchNo?: string | null
  shipmentId?: number | null
  discrepancyType: DiscrepancyType
  severityLevel: SeverityLevel
  status: ReportStatus | string
  createdTimestamp?: string | null
}
