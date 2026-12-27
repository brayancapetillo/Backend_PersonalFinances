import { z } from 'zod'

/**
 * Push services of the browsers. The server sends requests to this address, so
 * it cannot be any address a caller chooses.
 */
const PUSH_HOSTS: RegExp = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/

const isPushAddress = (value: string): boolean => {
  try {
    const { protocol, hostname, port } = new URL(value)

    return protocol === 'https:' && port === '' && PUSH_HOSTS.test(hostname)
  } catch {
    return false
  }
}

const endpoint = z.string({ required_error: 'endpoint is required' }).max(800, 'endpoint is too long').refine(isPushAddress, { message: 'endpoint is not a push service' })

/**
 * Schema to validate a browser that accepts the notices.
 */
export const pushSubscriptionSchema = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{80,100}=*$/, 'p256dh is not valid'),
    auth: z.string().regex(/^[\w-]{20,30}=*$/, 'auth is not valid')
  }),
  language: z.enum(['es', 'en']),
  currency: z.enum(['MXN', 'USD', 'EUR'])
})

/**
 * Schema to validate a browser that no longer wants them.
 */
export const removeSubscriptionSchema = z.object({ endpoint })
