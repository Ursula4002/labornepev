import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'

const kinds = {
  teachings: { kind: 'teaching', label: 'Enseignements', singular: 'enseignement' },
  events: { kind: 'event', label: 'Événements', singular: 'événement' },
} as const

type ContentPage = keyof typeof kinds

const entryValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(180),
  description: vine.string().trim().maxLength(5000).optional(),
  speaker: vine.string().trim().maxLength(140).optional(),
  theme: vine.string().trim().maxLength(180).optional(),
  location: vine.string().trim().maxLength(240).optional(),
  video_url: vine.string().trim().maxLength(2048).optional(),
  image_url: vine.string().trim().maxLength(2048).optional(),
  starts_at: vine.string().trim().optional(),
  weekday: vine.string().trim().maxLength(24).optional(),
  start_time: vine.string().trim().maxLength(8).optional(),
  end_time: vine.string().trim().maxLength(8).optional(),
  display_order: vine.number().min(0).optional(),
})

function getPage(value: unknown): { page: ContentPage; kind: string; label: string; singular: string } | null {
  if (typeof value !== 'string' || !Object.hasOwn(kinds, value)) return null
  const page = value as ContentPage
  return { page, ...kinds[page] }
}

function nullable(value: string | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function validateOptionalUrl(value: string | undefined) {
  const url = nullable(value)
  if (!url) return { value: null, valid: true }
  try {
    const parsed = new URL(url)
    return { value: url, valid: parsed.protocol === 'http:' || parsed.protocol === 'https:' }
  } catch {
    return { value: url, valid: false }
  }
}

function formatDateTimeLocal(value: unknown): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 16)
}

export default class AdminContentController {
  async index({ params, view, response }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()

    const hasTable = await db.connection().schema.hasTable('content_entries')
    const entries = hasTable
      ? await db
          .from('content_entries')
          .where('kind', page.kind)
          .orderBy('display_order', 'asc')
          .orderBy('created_at', 'desc')
      : []

    return view.render('pages/admin/content_manager', {
      ...page,
      entries: entries.map((entry) => ({
        ...entry,
        startsAtInput: formatDateTimeLocal(entry.starts_at),
        start_time: entry.start_time ? String(entry.start_time).slice(0, 5) : '',
        end_time: entry.end_time ? String(entry.end_time).slice(0, 5) : '',
      })),
      databaseReady: hasTable,
    })
  }

  async store({ params, request, response, session }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()
    if (!(await db.connection().schema.hasTable('content_entries'))) {
      session.flash('error', 'La base doit être mise à jour avant de gérer les contenus.')
      return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
    }

    const data = await request.validateUsing(entryValidator)
    const video = validateOptionalUrl(data.video_url)
    const image = validateOptionalUrl(data.image_url)
    if (!video.valid || !image.valid) {
      session.flash('error', 'Les liens vidéo et image doivent commencer par https:// ou http://.')
      return response.redirect().back()
    }

    await db.table('content_entries').insert({
      kind: page.kind,
      title: data.title,
      description: nullable(data.description),
      speaker: nullable(data.speaker),
      theme: nullable(data.theme),
      location: nullable(data.location),
      video_url: video.value,
      image_url: image.value,
      starts_at: nullable(data.starts_at),
      weekday: nullable(data.weekday),
      start_time: nullable(data.start_time),
      end_time: nullable(data.end_time),
      display_order: data.display_order ?? 0,
      is_published: request.input('is_published') === 'on',
      created_at: new Date(),
    })

    session.flash('success', `${page.singular} ajouté${page.kind === 'event' ? '' : ''}.`)
    return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
  }

  async update({ params, request, response, session }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()
    if (!(await db.connection().schema.hasTable('content_entries'))) return response.notFound()

    const data = await request.validateUsing(entryValidator)
    const video = validateOptionalUrl(data.video_url)
    const image = validateOptionalUrl(data.image_url)
    if (!video.valid || !image.valid) {
      session.flash('error', 'Les liens vidéo et image doivent commencer par https:// ou http://.')
      return response.redirect().back()
    }

    const changed = await db
      .from('content_entries')
      .where('id', id)
      .where('kind', page.kind)
      .update({
        title: data.title,
        description: nullable(data.description),
        speaker: nullable(data.speaker),
        theme: nullable(data.theme),
        location: nullable(data.location),
        video_url: video.value,
        image_url: image.value,
        starts_at: nullable(data.starts_at),
        weekday: nullable(data.weekday),
        start_time: nullable(data.start_time),
        end_time: nullable(data.end_time),
        display_order: data.display_order ?? 0,
        is_published: request.input('is_published') === 'on',
        updated_at: new Date(),
      })

    session.flash(changed ? 'success' : 'error', changed ? 'Contenu mis à jour.' : 'Contenu introuvable.')
    return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
  }

  async destroy({ params, response, session }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()
    if (!(await db.connection().schema.hasTable('content_entries'))) return response.notFound()

    const deleted = await db.from('content_entries').where('id', id).where('kind', page.kind).delete()
    session.flash(deleted ? 'success' : 'error', deleted ? 'Contenu supprimé.' : 'Contenu introuvable.')
    return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
  }
}
