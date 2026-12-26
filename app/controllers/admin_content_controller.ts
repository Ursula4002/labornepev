import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import { uploadMedia } from '#services/cloudinary_media'

const kinds = {
  teachings: { kind: 'teaching', label: 'Enseignements', singular: 'enseignement' },
  programs: { kind: 'program', label: 'Programmes', singular: 'programme' },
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

function programStart(date: string | undefined, time: string | undefined) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
  const parsed = DateTime.fromISO(`${date}T${time || '00:00'}`, { zone: 'Africa/Kinshasa' })
  return parsed.isValid ? parsed.toJSDate() : null
}

function validProgramTimes(start?: string, end?: string) {
  return [start, end].every((time) => !time || /^([01]\d|2[0-3]):[0-5]\d$/.test(time))
}

function validateOptionalUrl(value: string | undefined) {
  const url = nullable(value)
  if (!url) return { value: null, valid: true }
  if (/^\/images\/content\/[\w-]+\.(jpg|jpeg|png|webp)$/i.test(url)) return { value: url, valid: true }
  try {
    const parsed = new URL(url)
    return { value: url, valid: parsed.protocol === 'http:' || parsed.protocol === 'https:' }
  } catch {
    return { value: url, valid: false }
  }
}

async function saveCover(request: HttpContext['request']): Promise<string | null> {
  const file = request.file('cover', { size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
  if (!file) return null
  if (!file.isValid) throw new Error('Choisis une image JPG, PNG ou WebP de 5 Mo maximum.')
  if (!file.tmpPath) throw new Error('Fichier indisponible')
  const result = await uploadMedia(file.tmpPath, 'image')
  return result.secure_url
}

function formatDateTimeLocal(value: unknown): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 16)
}

export default class AdminContentController {
  async index({ params, request, view, response }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()

    const hasTable = await db.connection().schema.hasTable('content_entries')
    const search = String(request.qs().q || '').trim().slice(0, 180)
    const status = String(request.qs().status || 'all')
    const period = String(request.qs().period || 'all')
    const entries = hasTable
      ? await db
          .from('content_entries')
          .where('kind', page.kind)
          .if(search, (query) => query.where((group) => group
            .whereRaw('(LOWER(title) LIKE ? OR LOWER(speaker) LIKE ? OR LOWER(theme) LIKE ?)', Array(3).fill(`%${search.toLowerCase()}%`))))
          .if(status === 'archived', (query) => query.where('is_archived', true))
          .if(status === 'published', (query) => query.where('is_archived', false).where('is_published', true))
          .if(status === 'draft', (query) => query.where('is_archived', false).where('is_published', false))
          .if(period === 'upcoming' && page.kind === 'event', (query) => query.where('starts_at', '>=', new Date()))
          .if(period === 'past' && page.kind === 'event', (query) => query.where('starts_at', '<', new Date()))
          .orderBy('created_at', 'desc')
          .orderBy('id', 'desc')
      : []

    return view.render('pages/admin/content_manager', {
      ...page,
      entries: entries.map((entry) => ({
        ...entry,
        startsAtLabel: entry.starts_at
          ? DateTime.fromJSDate(new Date(entry.starts_at)).setLocale('fr').toFormat('dd LLL yyyy · HH:mm')
          : '',
        startsAtInput: page.kind === 'program' && entry.starts_at
          ? DateTime.fromJSDate(new Date(entry.starts_at)).setZone('Africa/Kinshasa').toFormat('yyyy-MM-dd')
          : formatDateTimeLocal(entry.starts_at),
        start_time: entry.start_time ? String(entry.start_time).slice(0, 5) : '',
        end_time: entry.end_time ? String(entry.end_time).slice(0, 5) : '',
      })),
      databaseReady: hasTable,
      filters: { search, status, period },
    })
  }

  async workflow({ params, request, response, session }: HttpContext) {
    const page = getPage(params.kind)
    const id = Number(params.id)
    if (!page || !Number.isSafeInteger(id) || id < 1) return response.notFound()
    const action = request.input('action')
    const updates = action === 'publish' ? { is_published: true, is_archived: false }
      : action === 'unpublish' ? { is_published: false, is_archived: false }
      : action === 'archive' ? { is_published: false, is_archived: true }
      : action === 'restore' ? { is_published: false, is_archived: false }
      : null
    if (!updates) return response.badRequest()
    const changed = await db.from('content_entries').where('kind', page.kind).where('id', id)
      .update({ ...updates, updated_at: new Date() })
    session.flash(changed ? 'success' : 'error', changed ? 'Statut mis à jour.' : 'Contenu introuvable.')
    return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
  }

  async store({ params, request, response, session }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()
    if (!(await db.connection().schema.hasTable('content_entries'))) {
      session.flash('error', 'La base doit être mise à jour avant de gérer les contenus.')
      return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
    }

    const data = await request.validateUsing(entryValidator)
    const startsAt = page.kind === 'program' ? programStart(data.starts_at, data.start_time) : nullable(data.starts_at)
    if (page.kind === 'program' && (!startsAt || !validProgramTimes(data.start_time, data.end_time))) {
      session.flash('error', 'Indique une date valide et des heures au format 00:00 à 23:59.')
      return response.redirect().back()
    }
    const video = validateOptionalUrl(data.video_url)
    const image = validateOptionalUrl(data.image_url)
    if (!video.valid || !image.valid) {
      session.flash('error', 'Les liens vidéo et image doivent commencer par https:// ou http://.')
      return response.redirect().back()
    }

    let cover: string | null
    try {
      cover = await saveCover(request)
    } catch {
      session.flash('error', 'Impossible d’importer l’image. Choisis un fichier JPG, PNG ou WebP de 5 Mo maximum.')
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
      image_url: cover || image.value,
      starts_at: startsAt,
      weekday: nullable(data.weekday),
      start_time: nullable(data.start_time),
      end_time: nullable(data.end_time),
      display_order: 0,
      is_published: request.input('intent') === 'publish',
      created_at: new Date(),
    })

    session.flash('success', request.input('intent') === 'publish' ? 'Contenu publié sur le site.' : 'Brouillon enregistré.')
    return response.redirect().toRoute('dashboard.content.index', { kind: page.page })
  }

  async update({ params, request, response, session }: HttpContext) {
    const page = getPage(params.kind)
    if (!page) return response.notFound()
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()
    if (!(await db.connection().schema.hasTable('content_entries'))) return response.notFound()

    const data = await request.validateUsing(entryValidator)
    const startsAt = page.kind === 'program' ? programStart(data.starts_at, data.start_time) : nullable(data.starts_at)
    if (page.kind === 'program' && (!startsAt || !validProgramTimes(data.start_time, data.end_time))) {
      session.flash('error', 'Indique une date valide et des heures au format 00:00 à 23:59.')
      return response.redirect().back()
    }
    const video = validateOptionalUrl(data.video_url)
    const image = validateOptionalUrl(data.image_url)
    if (!video.valid || !image.valid) {
      session.flash('error', 'Les liens vidéo et image doivent commencer par https:// ou http://.')
      return response.redirect().back()
    }

    let cover: string | null
    try {
      cover = await saveCover(request)
    } catch {
      session.flash('error', 'Impossible d’importer l’image. Choisis un fichier JPG, PNG ou WebP de 5 Mo maximum.')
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
        image_url: cover || image.value,
        starts_at: startsAt,
        weekday: nullable(data.weekday),
        start_time: nullable(data.start_time),
        end_time: nullable(data.end_time),
        is_published: request.input('is_published') === 'on',
        is_archived: false,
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
