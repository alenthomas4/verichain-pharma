export type UserRole = 'ADMIN' | 'PHARMACIST' | 'MANUFACTURER' | 'AUDITOR' | 'WAREHOUSE_MGR'

export interface User {
  userId: number
  username: string
  fullName: string
  email: string
  roles: UserRole[]
  facilityId: number | null
  accountStatus: string
}
