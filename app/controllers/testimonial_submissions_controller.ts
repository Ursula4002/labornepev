import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { testimonialSubmissionValidator } from '#validators/testimonial'

export default class TestimonialSubmissionsController {
  async index({ view, request }: HttpContext) {
    const tableExists = await db.connection().schema.hasTable('testimonial_submissions')
    const page = Math.max(1, Math.min(100000, Math.floor(Number(request.qs().page) || 1)))
    const pageSize = String(request.qs().size) === '2' ? 2 : 4
    const base = () => db.from('testimonial_submissions')
      .where('status', 'published')
      .where('publication_consent', true)
    const written = () => base().whereNull('video_url')
    const videoRows = tableExists
      ? await base().whereNotNull('video_url')
          .select('id', 'display_name', 'testimony', 'is_anonymous', 'video_url')
          .orderBy('created_at', 'desc').orderBy('id', 'desc')
      : []
    const videos = videoRows.map((video, index) => ({ ...video, index }))
    const featuredTestimonial = tableExists
      ? await written().select('id', 'display_name', 'testimony', 'is_anonymous', 'video_url')
          .orderBy('created_at', 'asc').orderBy('id', 'asc').first()
      : null
    const total = tableExists ? Number((await written().count('* as total').first())?.total || 0) : 0
    const publishedTestimonials = tableExists
      ? await written()
          .select('id', 'display_name', 'testimony', 'is_anonymous', 'created_at', 'video_url')
          .orderBy('created_at', 'asc')
          .orderBy('id', 'asc')
          .limit(pageSize)
          .offset((page - 1) * pageSize)
      : []

    const featuredWords = featuredTestimonial?.testimony.trim().split(/\s+/u) || []
    const featuredIsLong = featuredWords.length > 45
    const sentences = featuredTestimonial?.testimony.match(/[^.!?…]+[.!?…]+(?:[»”"']|\s|$)*/gu) || []
    let featuredExcerpt = ''
    if (featuredIsLong) {
      for (const sentence of sentences) {
        if ((featuredExcerpt + sentence).trim().split(/\s+/u).length > 45) break
        featuredExcerpt += sentence
      }
      featuredExcerpt = featuredExcerpt.trim() || featuredWords.slice(0, 45).join(' ') + '…'
    } else {
      featuredExcerpt = featuredTestimonial?.testimony || ''
    }
    return view.render('pages/testimonials', {
      publishedTestimonials, videos, featuredTestimonial, featuredExcerpt, featuredIsLong, page, pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      pageNumbers: Array.from({ length: Math.max(1, Math.ceil(total / pageSize)) }, (_, index) => index + 1),
    })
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
