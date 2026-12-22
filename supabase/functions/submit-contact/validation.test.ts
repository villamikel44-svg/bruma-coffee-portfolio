import { describe, expect, it } from 'vitest'
import { isTurnstileValid, readJsonBody, RequestBodyTooLargeError } from './validation'

describe('readJsonBody', () => {
  it('rejects bodies over the limit when Content-Length is absent', async () => {
    const request = new Request('https://example.test', { method: 'POST', body: JSON.stringify({ message: 'x'.repeat(100) }) })
    await expect(readJsonBody(request, 32)).rejects.toBeInstanceOf(RequestBodyTooLargeError)
  })
  it('parses JSON within the byte limit', async () => {
    const request = new Request('https://example.test', { method: 'POST', body: '{"ok":true}' })
    await expect(readJsonBody(request, 32)).resolves.toEqual({ ok: true })
  })
})

describe('isTurnstileValid', () => {
  const allowedHosts = ['bruma.example', 'localhost']
  it('requires success, an allowed hostname, and the expected action', () => {
    expect(isTurnstileValid({ success: true, hostname: 'bruma.example', action: 'contact' }, allowedHosts, 'contact')).toBe(true)
    expect(isTurnstileValid({ success: true, hostname: 'attacker.example', action: 'contact' }, allowedHosts, 'contact')).toBe(false)
    expect(isTurnstileValid({ success: true, hostname: 'bruma.example', action: 'login' }, allowedHosts, 'contact')).toBe(false)
    expect(isTurnstileValid({ success: false, hostname: 'bruma.example', action: 'contact' }, allowedHosts, 'contact')).toBe(false)
  })
})

describe('isAllowedOrigin', () => {
  it('accepts only configured exact origins', async () => {
    const { isAllowedOrigin } = await import('./validation')
    const allowed = ['https://portfolio.example', 'http://localhost:5173']
    expect(isAllowedOrigin('https://portfolio.example', allowed)).toBe(true)
    expect(isAllowedOrigin('https://evil.example', allowed)).toBe(false)
    expect(isAllowedOrigin('https://portfolio.example.attacker.test', allowed)).toBe(false)
    expect(isAllowedOrigin(null, allowed)).toBe(false)
  })
})
