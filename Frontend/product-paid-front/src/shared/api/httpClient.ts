import { env } from '../config/env.ts'

/** A response with an error status. Network failures are not wrapped: `fetch` rejects as usual. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string | null
  readonly details: Record<string, unknown>

  constructor(status: number, details: Record<string, unknown> = {}) {
    super(`Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.code = typeof details.code === 'string' ? details.code : null
    this.details = details
  }
}

async function readErrorBody(response: Response): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? { ...body } : {}
  } catch {
    // A proxy or a server that is down may answer with something that is not JSON.
    return {}
  }
}

async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, init)
  if (!response.ok) throw new ApiError(response.status, await readErrorBody(response))
  return (await response.json()) as T
}

export function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  return requestJson<T>(path, { headers: { Accept: 'application/json' }, signal })
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
