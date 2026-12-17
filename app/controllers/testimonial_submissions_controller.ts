import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { testimonialSubmissionValidator } from '#validators/testimonial'

export default class TestimonialSubmissionsController {
  async index({ view }: HttpContext) {
    const tableExists = await db.connection().schema.hasTable('testimonial_submissions')
    const publishedTestimonials = tableExists
      ? await db
          .from('testimonial_submissions')
          .select('id', 'display_name', 'testimony', 'is_anonymous', 'created_at')
          .where('status', 'published')
          .orderBy('created_at', 'desc')
      : []

    return view.render('pages/testimonials', { publishedTestimonials })
  }

  async store({ request, response, session }: HttpContext) {
    const submission = await request.validateUsing(testimonialSubmissionValidator)

    if (!(await db.connection().schema.hasTable('testimonial_submissions'))) {
      session.flash('error', 'Le formulaire sera disponible après la mise à jour de la base de données.')
      return response.redirect().toRoute('testimonials')
    }

    // Silently ignore the hidden honeypot field used to filter basic bot submissions.
    if (submission.website) return response.redirect().toRoute('testimonials')

    if (submission.publication === 'named' && !submission.name) {
      session.flash('error', 'Indique le nom que tu souhaites voir apparaître avec ton témoignage.')
      return response.redirect().back()
    }

    await db.table('testimonial_submissions').insert({
      display_name: submission.publication === 'anonymous' ? null : submission.name,
      phone: submission.publication === 'anonymous' ? null : submission.phone || null,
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
