import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { authenticatedVideoUrl, uploadMedia } from '#services/cloudinary_media'

export default class TestimonialModerationController {
  async storeVideo({ request, response, session }: HttpContext) {
    const name = String(request.input('display_name') || '').trim().slice(0, 120)
    const testimony = String(request.input('testimony') || '').trim().slice(0, 5000)
    const file = request.file('video', { size: '20mb', extnames: ['mp4', 'mov', 'webm'] })
    if (!file?.isValid || !file.tmpPath || !name || !request.input('consent')) {
      session.flash('error', 'Indique un nom, une vidéo valide et confirme le consentement.')
      return response.redirect().toRoute('dashboard.testimonials.index')
    }
    let videoUrl: string
    try {
      const result = await uploadMedia(file.tmpPath, 'video')
      videoUrl = authenticatedVideoUrl(result.public_id, result.format)
    } catch {
      session.flash('error', 'Import impossible. Vérifie Cloudinary et la taille du fichier.')
      return response.redirect().toRoute('dashboard.testimonials.index')
    }
    await db.table('testimonial_submissions').insert({
      display_name: name,
      testimony: testimony || 'Témoignage vidéo',
      video_url: videoUrl,
      is_anonymous: false,
      publication_consent: true,
      status: 'pending',
      created_at: new Date(),
    })
    session.flash('video_uploaded', 'Le fichier vidéo a bien été importé.')
    return response.redirect().toRoute('dashboard.testimonials.index')
  }

  async workflow({ params, request, response, session }: HttpContext) {
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()
    const action = request.input('action')
    const transition = action === 'hold' ? { from: ['pending'], status: 'held' }
      : action === 'approve' ? { from: ['pending', 'held'], status: 'approved' }
      : action === 'publish' ? { from: ['approved'], status: 'published' }
      : action === 'unpublish' ? { from: ['published'], status: 'approved' }
      : action === 'reject' ? { from: ['pending', 'held', 'approved'], status: 'rejected' }
      : action === 'withdraw' ? { from: ['pending', 'held', 'approved', 'published'], status: 'withdrawn' }
      : null
    if (!transition) return response.badRequest()
    const changed = await db.from('testimonial_submissions').where('id', id)
      .whereIn('status', transition.from)
      .if(action === 'publish' || action === 'approve', (query) => query.where('publication_consent', true))
      .update({ status: transition.status, updated_at: new Date(),
        ...(action === 'withdraw' ? { publication_consent: false } : {}) })
    session.flash(changed ? 'success' : 'error', changed ? 'Témoignage mis à jour.' : 'Action indisponible pour ce statut.')
    const requestedStatus = String(request.input('return_status') || 'pending')
    const allowedStatuses = ['pending', 'held', 'approved', 'published', 'rejected', 'withdrawn', 'all']
    const status = allowedStatuses.includes(requestedStatus) ? requestedStatus : 'pending'
    const type = request.input('return_type') === 'video' ? 'video' : 'all'
    return response.redirect().toRoute('dashboard.testimonials.index', {}, { qs: { status, type } })
  }
  async publish({ params, response, session }: HttpContext) {
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()

    const changed = await db
      .from('testimonial_submissions')
      .where('id', id)
      .where('status', 'approved')
      .where('publication_consent', true)
      .update({ status: 'published', updated_at: new Date() })

    session.flash(changed ? 'success' : 'error', changed ? 'Le témoignage est publié.' : 'Ce témoignage ne peut pas être publié.')
    return response.redirect().toRoute('dashboard')
  }

  async reject({ params, response, session }: HttpContext) {
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()

    const changed = await db
      .from('testimonial_submissions')
      .where('id', id)
      .where('status', 'pending')
      .update({ status: 'rejected', updated_at: new Date() })

    session.flash(changed ? 'success' : 'error', changed ? 'Le témoignage a été écarté.' : 'Ce témoignage est introuvable ou déjà traité.')
    return response.redirect().toRoute('dashboard')
  }
}
