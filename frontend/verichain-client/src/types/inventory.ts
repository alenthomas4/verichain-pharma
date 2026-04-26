 

export interface inventory { 
    storageLocation: string 
    drugId: number
    batchNo: number
    actualQty: number 
    expectedQty: number 
    localDateTime: string | null 
}