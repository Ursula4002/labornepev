import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

function credentials() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  const key = process.env.CLOUDINARY_API_KEY
  const secret = process.env.CLOUDINARY_API_SECRET
  if (!cloud || !key || !secret) throw new Error('Cloudinary non configuré')
  return { cloud, key, secret }
}

export async function uploadMedia(path: string, resource: 'image' | 'video') {
  const { cloud, key, secret } = credentials()
  const params: Record<string, string> = {
    timestamp: String(Math.floor(Date.now() / 1000)),
    folder: resource === 'image' ? 'labornepev/covers' : 'labornepev/testimonials',
  }
  if (resource === 'video') params.type = 'authenticated'
  const signature = createHash('sha1')
    .update(Object.keys(params).sort().map((name) => `${name}=${params[name]}`).join('&') + secret)
    .digest('hex')
  const form = new FormData()
  for (const [name, value] of Object.entries(params)) form.append(name, value)
  form.append('api_key', key)
  form.append('signature', signature)
  form.append('file', new Blob([await readFile(path)]))
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${resource}/upload`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(120000),
  })
  if (!response.ok) throw new Error('Import Cloudinary impossible')
  const result = await response.json() as { secure_url: string; public_id: string; format: string }
  return result
}

export function authenticatedVideoUrl(id: string, format: string) {
  const { cloud, secret } = credentials()
  const source = `${id}.${format}`
  const signature = createHash('sha1').update(source + secret).digest('base64url').slice(0, 8)
  return `https://res.cloudinary.com/${cloud}/video/authenticated/s--${signature}--/${source}`
}
