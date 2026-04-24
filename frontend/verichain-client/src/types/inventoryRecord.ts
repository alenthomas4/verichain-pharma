export interface InventoryRecord {
  storageLocation: string
  drugId: number
  batchNo: string
  actualQty: number
  expectedQty: number
  lastCountTimestamp: string | null
}
