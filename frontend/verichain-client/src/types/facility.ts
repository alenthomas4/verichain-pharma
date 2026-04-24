export type FacilityType = 'pharmacy' | 'warehouse' | 'manufacturing_site'

export interface Facility {
  facilityId?: number
  pCompanyId: number
  name: string
  address?: string
  type: FacilityType
}
