export type FacilityType =
  | 'pharmacy'
  | 'warehouse'
  | 'manufacturing_site'
  | 'Pharmacy'
  | 'Warehouse'
  | 'Manufacturing'

export interface Facility {
  facilityId?: number
  pCompanyId: number
  name: string
  address?: string
  type: FacilityType
}
