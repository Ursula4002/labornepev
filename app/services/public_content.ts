import { DateTime } from 'luxon'

export function videoEmbed(video: string | null): string {
  try {
    const url = new URL(video || '')
    const host = url.hostname.toLowerCase()
    let id = ''
    if (host === 'youtu.be') id = url.pathname.split('/')[1] || ''
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      const parts = url.pathname.split('/')
      id = url.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[1]) ? parts[2] : '') || ''
    }
    if (/^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`
    if (['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com'].includes(host)) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.href)}&show_text=false`
    }
  } catch {}
  return ''
}

const facebookCovers = new Map<string, { url: string; expires: number }>()

export async function videoCover(image: string | null, video: string | null): Promise<string> {
  const cover = teachingCover(image, video)
  if (!video || !videoEmbed(video).includes('facebook.com/plugins/')) return cover
  const cached = facebookCovers.get(video)
  if (cached && cached.expires > Date.now()) return cached.url || image || ''
  let thumbnail = ''
  try {
    const response = await fetch(video, {
      signal: AbortSignal.timeout(3500),
      redirect: 'error',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChurchWebsite/1.0)' },
    })
    if (response.ok) {
      const html = await response.text()
      const tags = html.match(/<meta\b[^>]*>/gi) || []
      const tag = tags.find((item) => /(?:property|name)=["']og:image["']/i.test(item))
      thumbnail = (tag?.match(/content=["']([^"']+)["']/i)?.[1] || '').replace(/&amp;/g, '&')
      if (!thumbnail.startsWith('https://')) thumbnail = ''
    }
  } catch {}
  if (facebookCovers.size > 200) facebookCovers.clear()
  facebookCovers.set(video, { url: thumbnail, expires: Date.now() + (thumbnail ? 300000 : 30000) })
  return thumbnail || image || ''
}

// YouTube provides public thumbnail URLs for video IDs.
export function teachingCover(image: string | null, video: string | null): string {
  try {
    const url = new URL(video || '')
    const host = url.hostname.toLowerCase()
    let id = ''
    if (host === 'youtu.be') id = url.pathname.split('/')[1] || ''
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      const parts = url.pathname.split('/')
      id = url.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[1]) ? parts[2] : '') || ''
    }
    if (/^[\w-]{11}$/.test(id)) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  } catch {}
  return image || ''
}

export function publicAppointment<T extends Record<string, any>>(
  entry: T
): T & { eventDate: string; eventDay: string; eventMonth: string; eventTime: string } {
  const date = entry.starts_at ? DateTime.fromJSDate(new Date(entry.starts_at)).setZone('Africa/Kinshasa') : null
  return {
    ...entry,
    eventDate: date?.isValid ? date.toFormat('yyyy-MM-dd') : '',
    eventDay: date?.isValid ? date.toFormat('dd') : '',
    eventMonth: date?.isValid ? date.setLocale('fr').toFormat('LLL').replace('.', '').toUpperCase() : '',
    eventTime: date?.isValid ? date.toFormat('HH:mm') : '',
  }
}

export function appointmentEnd(entry: Record<string, any>) {
  let end = DateTime.fromJSDate(new Date(entry.starts_at)).setZone('Africa/Kinshasa')
  const time = String(entry.end_time || '').match(/^(\d{2}):(\d{2})/)
  if (time && Number(time[1]) < 24 && Number(time[2]) < 60) {
    end = end.set({ hour: Number(time[1]), minute: Number(time[2]), second: 0, millisecond: 0 })
    if (end.toMillis() < new Date(entry.starts_at).getTime()) end = end.plus({ days: 1 })
  }
  return end
}

export function isCurrentAppointment(entry: Record<string, any>, now = DateTime.now()) {
  return !!entry.starts_at && appointmentEnd(entry).toMillis() >= now.toMillis()
}

// Weekly meetings are fixed. Only their next occurrence is calculated here.
export function nextWeeklyMeeting(now = DateTime.now()) {
  const local = now.setZone('Africa/Kinshasa')
  const meetings = [
    { weekday: 3, title: 'Étude biblique', start: '17:30', end: '19:30' },
    { weekday: 5, title: 'Culte d’intercession', start: '17:30', end: '19:30' },
    { weekday: 6, title: 'Rencontre jeunesse', start: '17:00', end: '19:00' },
    { weekday: 7, title: 'Culte dominical', start: '08:00', end: '10:30' },
    { weekday: 7, title: 'Ecodim', start: '08:00', end: '10:30' },
  ]
  return meetings.map((meeting) => {
    const [hour, minute] = meeting.start.split(':').map(Number)
    let date = local.startOf('day').plus({ days: (meeting.weekday - local.weekday + 7) % 7 })
      .set({ hour, minute })
    if (date < local) date = date.plus({ weeks: 1 })
    return {
      title: meeting.title,
      startsAtMillis: date.toMillis(),
      dateLabel: date.setLocale('fr').toFormat('cccc d LLLL'),
      timeLabel: `${meeting.start.replace(':', 'h')}–${meeting.end.replace(':', 'h')}`,
    }
  }).sort((a, b) => a.startsAtMillis - b.startsAtMillis)[0]
}
