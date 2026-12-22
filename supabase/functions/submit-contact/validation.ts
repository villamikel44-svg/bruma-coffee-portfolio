export class RequestBodyTooLargeError extends Error {
  constructor() {
    super('Request body exceeds the allowed size')
    this.name = 'RequestBodyTooLargeError'
  }
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const declaredLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) throw new RequestBodyTooLargeError()
  if (!request.body) throw new SyntaxError('Request body is empty')

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      received += value.byteLength
      if (received > maxBytes) {
        await reader.cancel()
        throw new RequestBodyTooLargeError()
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return JSON.parse(new TextDecoder().decode(bytes))
}

export function isTurnstileValid(
  result: { success?: unknown; hostname?: unknown; action?: unknown },
  allowedHostnames: string[],
  expectedAction: string,
): boolean {
  return result.success === true
    && typeof result.hostname === 'string'
    && allowedHostnames.some((hostname) => hostname.toLowerCase() === result.hostname!.toLowerCase())
    && result.action === expectedAction
}

export function isAllowedOrigin(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin) return false
  try {
    const normalized = new URL(origin).origin
    return allowedOrigins.some((allowed) => {
      try { return new URL(allowed).origin === normalized } catch { return false }
    })
  } catch {
    return false
  }
}

