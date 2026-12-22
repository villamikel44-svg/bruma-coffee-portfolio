export type ContactInput = { name: string; email: string; message: string }

export function validateContact(input: ContactInput) {
  const data = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    message: input.message.trim(),
  }

  if (data.name.length < 2 || data.name.length > 80) return { ok: false as const, field: 'name' }
  if (data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return { ok: false as const, field: 'email' }
  if (data.message.length < 10 || data.message.length > 2000) return { ok: false as const, field: 'message' }
  return { ok: true as const, data }
}
