import { createHmac } from 'crypto'

type HeaderBag = Record<string, string | string[] | undefined>

interface RequestLike {
  headers: HeaderBag
  socket?: { remoteAddress?: string | null }
}

interface ParsedIp {
  version: 4 | 6
  value: bigint
}

// Cloudflare's published edge ranges (https://www.cloudflare.com/ips/).
const CLOUDFLARE_RANGES = [
  '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22',
  '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20',
  '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13',
  '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32',
  '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32',
]

function firstHeader(headers: HeaderBag, name: string): string | null {
  const raw = headers[name]
  const value = Array.isArray(raw) ? raw[0] : raw
  return value?.split(',')[0]?.trim() || null
}

function parseV4(addr: string): bigint | null {
  const parts = addr.split('.')
  if (parts.length !== 4) return null
  let value = 0n
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) return null
    value = (value << 8n) | BigInt(part)
  }
  return value
}

/** Parses an IPv4 or IPv6 address (IPv4-mapped IPv6 counts as IPv4). */
export function parseIp(ip: string): ParsedIp | null {
  const addr = ip.trim().replace(/^\[|\]$/g, '').split('%')[0].toLowerCase()
  const mapped = addr.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/)
  const v4 = parseV4(mapped ? mapped[1] : addr)
  if (v4 !== null) return { version: 4, value: v4 }
  if (!addr.includes(':')) return null

  // An IPv6 address may end in a dotted IPv4 part, worth two groups.
  let text = addr
  const tail = text.match(/(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (tail) {
    const n = parseV4(tail[1])
    if (n === null) return null
    text = `${text.slice(0, -tail[1].length)}${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`
  }

  const halves = text.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  const missing = 8 - head.length - rest.length
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null
  const groups = [...head, ...Array<string>(Math.max(0, missing)).fill('0'), ...rest]

  let value = 0n
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null
    value = (value << 16n) | BigInt(parseInt(group, 16))
  }
  return { version: 6, value }
}

function inRange(ip: ParsedIp, cidr: string): boolean {
  const [base, prefixText] = cidr.split('/')
  const range = parseIp(base)
  if (!range || range.version !== ip.version) return false
  const shift = BigInt((ip.version === 4 ? 32 : 128) - Number(prefixText))
  return ip.value >> shift === range.value >> shift
}

export function isCloudflareIp(ip: string): boolean {
  const parsed = parseIp(ip)
  return !!parsed && CLOUDFLARE_RANGES.some((cidr) => inRange(parsed, cidr))
}

/**
 * The caller's IP address. On Vercel, x-real-ip / x-forwarded-for are set by
 * Vercel's edge and can't be spoofed by the client. If that address belongs to
 * Cloudflare, the site is being served through Cloudflare's proxy and the
 * visitor's address is in cf-connecting-ip, which Cloudflare sets. The header
 * is only trusted then, so a visitor can't fake it on a direct request.
 */
export function clientIp(req: RequestLike): string | null {
  const edge =
    firstHeader(req.headers, 'x-real-ip') ??
    firstHeader(req.headers, 'x-forwarded-for') ??
    req.socket?.remoteAddress ??
    null
  if (edge && isCloudflareIp(edge)) {
    const visitor = firstHeader(req.headers, 'cf-connecting-ip')
    if (visitor && parseIp(visitor)) return visitor
  }
  return edge
}

/**
 * Groups addresses one person controls: an IPv4 address as is, an IPv6
 * address by its /64 prefix (one connection can rotate through a whole /64).
 */
export function ipGroup(ip: string): string {
  const parsed = parseIp(ip)
  if (!parsed) return ip.trim().toLowerCase()
  if (parsed.version === 4) {
    const v = parsed.value
    return [24n, 16n, 8n, 0n].map((s) => ((v >> s) & 0xffn).toString()).join('.')
  }
  const prefix = parsed.value >> 64n
  const groups = [48n, 32n, 16n, 0n].map((s) => ((prefix >> s) & 0xffffn).toString(16))
  return `${groups.join(':')}::/64`
}

/**
 * A salted hash of the caller's IP group (keyed with INTERNAL_API_SECRET), used
 * to count signed-out conversions without storing IP addresses.
 */
export function guestKey(req: RequestLike): string {
  const ip = clientIp(req)
  return createHmac('sha256', process.env.INTERNAL_API_SECRET || '')
    .update(ip ? ipGroup(ip) : 'unknown')
    .digest('hex')
    .slice(0, 32)
}
