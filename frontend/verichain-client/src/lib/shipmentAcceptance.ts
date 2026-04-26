import { authHeaders, handleUnauthorized } from './auth'

export type AcceptShipmentInput = {
  shipmentId: number
  actualByLine?: Record<number, number>
}

export type AcceptShipmentResult = {
  ok: boolean
  error?: string
  receiveTimestamp?: string
}

type Attempt = {
  endpoint: string
  method: 'POST' | 'PUT' | 'PATCH'
  body: Record<string, unknown>
}

export async function acceptShipment(input: AcceptShipmentInput): Promise<AcceptShipmentResult> {
  const receiveTimestamp = toLocalDateTimeString(new Date())

  const attempts: Attempt[] = [
    {
      endpoint: `/api/shipments/${input.shipmentId}/accept`,
      method: 'POST',
      body: {
        shipmentId: input.shipmentId,
        shipmentStatus: 'DELIVERED',
        receiveTimestamp,
        actualByLine: input.actualByLine ?? {},
      },
    },
    {
      endpoint: `/api/pharmacy/me/shipments/${input.shipmentId}/accept`,
      method: 'POST',
      body: {
        shipmentId: input.shipmentId,
        shipmentStatus: 'DELIVERED',
        receiveTimestamp,
        actualByLine: input.actualByLine ?? {},
      },
    },
    {
      endpoint: `/api/shipments/${input.shipmentId}`,
      method: 'PUT',
      body: {
        shipmentId: input.shipmentId,
        shipmentStatus: 'DELIVERED',
        receiveTimestamp,
      },
    },
    {
      endpoint: '/api/shipments',
      method: 'PUT',
      body: {
        shipmentId: input.shipmentId,
        shipmentStatus: 'DELIVERED',
        receiveTimestamp,
      },
    },
  ]

  const endpointErrors: string[] = []

  for (const attempt of attempts) {
    const res = await fetch(attempt.endpoint, {
      method: attempt.method,
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(attempt.body),
    })

    if (res.ok) {
      return { ok: true, receiveTimestamp }
    }

    if (res.status === 401) {
      handleUnauthorized()
      return { ok: false, error: 'Session expired. Please sign in again.' }
    }

    endpointErrors.push(`${attempt.method} ${attempt.endpoint} -> ${res.status}`)
  }

  return {
    ok: false,
    error: `No shipment accept/update endpoint is available yet. Tried: ${endpointErrors.join(' | ')}`,
  }
}

function toLocalDateTimeString(date: Date): string {
  // Spring LocalDateTime commonly expects YYYY-MM-DDTHH:mm:ss without timezone suffix.
  return date.toISOString().slice(0, 19)
}
