import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class TestimonialModerationController {
  async publish({ params, response, session }: HttpContext) {
    const id = Number(params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.notFound()

    const changed = await db
      .from('testimonial_submissions')
      .where('id', id)
      .where('status', 'pending')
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
