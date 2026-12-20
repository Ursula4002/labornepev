import env from '#start/env'
import { DateTime } from 'luxon'

type BibleVersion = {
  id: number
  abbreviation: string
  title: string
  localized_title: string
  copyright: string | null
  language_tag: string
}

type DailySelection = { passage_id: string }
type BiblePassage = { content: string; reference: string }

export type DailyVerse = {
  content: string
  reference: string
  version: string
  copyright?: string
}

let versionRequest: Promise<BibleVersion | null> | null = null
let dailyVerseRequest: { date: string; request: Promise<DailyVerse | null>; retryAfter: number } | null = null

async function youVersionRequest<T>(path: string): Promise<T> {
  const appKey = env.get('YVP_APP_KEY')

  const response = await fetch(`https://api.youversion.com/v1${path}`, {
    headers: { 'X-YVP-App-Key': appKey ? appKey.release() : '' },
    signal: AbortSignal.timeout(8000),
  })

  if (!response.ok) throw new Error(`YouVersion API returned ${response.status}`)
  return response.json() as Promise<T>
}

async function getSemeurVersion(): Promise<BibleVersion | null> {
  if (!versionRequest) {
    versionRequest = (async () => {
      let pageToken: string | undefined

      do {
        const query = new URLSearchParams({ 'language_ranges[]': 'fr', 'page_size': '99' })
        if (pageToken) query.set('page_token', pageToken)

        const collection = await youVersionRequest<{
          data: BibleVersion[]
          next_page_token?: string
        }>(`/bibles?${query.toString()}`)

        const semeur = collection.data.find((bible) => {
          const title = `${bible.title} ${bible.localized_title}`.toLowerCase()
          return bible.abbreviation.toUpperCase() === 'BDS' || title.includes('semeur')
        })

        if (semeur) return semeur
        pageToken = collection.next_page_token
      } while (pageToken)

      return null
    })().catch(() => null).then((version) => {
      if (!version) versionRequest = null
      return version
    })
  }

  return versionRequest
}

async function loadDailyVerse(): Promise<DailyVerse | null> {
  const appKey = env.get('YVP_APP_KEY')
  if (!appKey) return null

  try {
    const today = DateTime.now().setZone('Africa/Lagos')
    const [selection, version] = await Promise.all([
      youVersionRequest<DailySelection>(`/verse-of-the-days/${today.ordinal}`),
      getSemeurVersion(),
    ])

    if (!version) return null

    const passage = await youVersionRequest<BiblePassage>(
      `/bibles/${version.id}/passages/${encodeURIComponent(selection.passage_id)}?format=text`
    )

    const cleanContent = passage.content
      .replace(/[＊*╵]+/gu, ' ')
      .replace(/\s+/gu, ' ')
      .trim()

    return {
      content: cleanContent,
      reference: passage.reference,
      version: version.localized_title || version.title,
      copyright: version.copyright || undefined,
    }
  } catch {
    return null
  }
}

export function getDailyVerse(): Promise<DailyVerse | null> {
  const today = DateTime.now().setZone('Africa/Lagos').toISODate()!

  if (!dailyVerseRequest || dailyVerseRequest.date !== today || Date.now() >= dailyVerseRequest.retryAfter) {
    const entry = { date: today, request: loadDailyVerse(), retryAfter: Number.POSITIVE_INFINITY }
    entry.request = entry.request.then((verse) => {
      if (!verse) entry.retryAfter = Date.now() + 60_000
      return verse
    })
    dailyVerseRequest = entry
  }

  return dailyVerseRequest.request
}
