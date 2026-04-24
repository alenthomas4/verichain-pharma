export type ShipmentStatus = 'PENDING' | 'IN_TRANSIT' | 'DELIVERED' | 'DELAYED' | 'CANCELLED'

export interface Shipment {
  shipmentId: number
  senderFacilityId: number
  receiverFacilityId: number
  shipmentStatus: ShipmentStatus
  shipTimestamp: string | null
  receiveTimestamp: string | null
  senderName: string | null
  receiverName: string | null
}
