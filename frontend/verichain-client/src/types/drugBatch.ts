export interface DrugBatch {
  batchNo: string           // unique identifier
  drugId: number
  expiryDate?: string       // ISO date e.g. "2028-06-30"
  manufactureDate?: string  // ISO date
  initialQtyProduced?: number
}
