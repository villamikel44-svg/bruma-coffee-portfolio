import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2'
import { isAllowedOrigin, isTurnstileValid, readJsonBody, RequestBodyTooLargeError } from './validation.ts'

const MAX_BODY_BYTES = 8192
const EXPECTED_ACTION = 'contact'

Deno.serve(async (request: Request) => {
  const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((value) => value.trim()).filter(Boolean)
  const origin = request.headers.get('origin')
  const originAllowed = isAllowedOrigin(origin, allowedOrigins)
  const corsHeaders: Record<string, string> = {
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }
  if (origin && originAllowed) corsHeaders['Access-Control-Allow-Origin'] = new URL(origin).origin
  if (request.method === 'OPTIONS') return json({ ok: true }, originAllowed ? 200 : 403, corsHeaders)
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, corsHeaders)
  if (!originAllowed) return json({ error: 'Origin not allowed' }, 403, corsHeaders)

  try {
    const body = await readJsonBody(request, MAX_BODY_BYTES)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request' }, 400, corsHeaders)
    const input = body as Record<string, unknown>
    if (typeof input.website === 'string' && input.website.trim()) return json({ ok: true }, 200, corsHeaders)
    const name = typeof input.name === 'string' ? input.name.trim() : ''
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
    const message = typeof input.message === 'string' ? input.message.trim() : ''
    const token = typeof input.turnstileToken === 'string' ? input.turnstileToken : ''

    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || message.length < 10 || message.length > 2000 || !token) {
      return json({ error: 'Invalid form data' }, 400, corsHeaders)
    }

    const secret = Deno.env.get('TURNSTILE_SECRET_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const allowedHostnames = (Deno.env.get('TURNSTILE_ALLOWED_HOSTNAMES') ?? '').split(',').map((value) => value.trim()).filter(Boolean)
    if (!secret || !supabaseUrl || !serviceKey || allowedHostnames.length === 0) return json({ error: 'Service is not configured' }, 503, corsHeaders)

    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    })
    if (!verification.ok) return json({ error: 'Spam verification unavailable' }, 503, corsHeaders)
    const challenge = await verification.json()
    if (!isTurnstileValid(challenge, allowedHostnames, EXPECTED_ACTION)) return json({ error: 'Spam verification failed' }, 400, corsHeaders)

    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const { error } = await supabase.from('contact_messages').insert({ name, email, message })
    if (error) return json({ error: 'Could not save message' }, 500, corsHeaders)
    return json({ ok: true }, 200, corsHeaders)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return json({ error: 'Request too large' }, 413, corsHeaders)
    if (error instanceof SyntaxError) return json({ error: 'Invalid request' }, 400, corsHeaders)
    return json({ error: 'Request could not be processed' }, 400, corsHeaders)
  }
})

function json(payload: Record<string, string | boolean>, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(payload), { status, headers: { ...headers, 'content-type': 'application/json' } })
}
