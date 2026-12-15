import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { testimonialSubmissionValidator } from '#validators/testimonial'

export default class TestimonialSubmissionsController {
  async store({ request, response, session }: HttpContext) {
    const submission = await request.validateUsing(testimonialSubmissionValidator)

    // Silently ignore the hidden honeypot field used to filter basic bot submissions.
    if (submission.website) return response.redirect().toRoute('testimonials')

    if (submission.publication === 'named' && !submission.name) {
      session.flash('error', 'Indique le nom que tu souhaites voir apparaître avec ton témoignage.')
      return response.redirect().back()
    }

    await db.table('testimonial_submissions').insert({
      display_name: submission.publication === 'anonymous' ? null : submission.name,
      phone: submission.phone || null,
      testimony: submission.message,
      is_anonymous: submission.publication === 'anonymous',
      publication_consent: true,
      status: 'pending',
      created_at: DateTime.now().toSQL({ includeOffset: false }),
    })

    session.flash('success', 'Ton témoignage a bien été reçu. L’équipe le relira avant toute publication.')
    return response.redirect().toRoute('testimonials')
  }
}
