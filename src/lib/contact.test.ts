import { describe, expect, it } from 'vitest'
import { validateContact } from './contact'

describe('validateContact', () => {
  it('accepts a valid contact message and trims its fields', () => {
    expect(validateContact({ name: '  Ana Ruiz ', email: ' ana@example.com ', message: ' Hola, me gustaría reservar una mesa. ' })).toEqual({
      ok: true,
      data: { name: 'Ana Ruiz', email: 'ana@example.com', message: 'Hola, me gustaría reservar una mesa.' },
    })
  })

  it('rejects an invalid email address', () => {
    expect(validateContact({ name: 'Ana', email: 'no-es-email', message: 'Hola, quisiera consultar el horario.' })).toEqual({ ok: false, field: 'email' })
  })

  it('rejects messages outside the allowed length', () => {
    expect(validateContact({ name: 'Ana', email: 'ana@example.com', message: 'hola' })).toEqual({ ok: false, field: 'message' })
    expect(validateContact({ name: 'Ana', email: 'ana@example.com', message: 'x'.repeat(2001) })).toEqual({ ok: false, field: 'message' })
  })
})
