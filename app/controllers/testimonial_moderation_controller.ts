import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class TestimonialModerationController {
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
    return response.redirect().toRoute('dashboard.testimonials.index', {}, { qs: { status } })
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
