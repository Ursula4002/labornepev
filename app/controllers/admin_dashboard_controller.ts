import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export default class AdminDashboardController {
  async index(ctx: HttpContext) {
    return this.renderDashboard(ctx, false)
  }

  async testimonials(ctx: HttpContext) {
    return this.renderDashboard(ctx, true)
  }

  private async renderDashboard({ view, request }: HttpContext, showTestimonials: boolean) {
    const tableExists = await db.connection().schema.hasTable('testimonial_submissions')
    const pendingSubmissions = tableExists
      ? await db
          .from('testimonial_submissions')
          .select('id', 'display_name', 'phone', 'testimony', 'is_anonymous', 'created_at')
          .where('status', 'pending')
          .orderBy('created_at', 'desc')
      : []
    const selectedStatus = String(request.qs().status || 'pending')
    const selectedType = request.qs().type === 'video' ? 'video' : 'all'
    const statuses = ['pending', 'held', 'approved', 'published', 'rejected', 'withdrawn']
    const submissions = showTestimonials && tableExists
      ? await db.from('testimonial_submissions').select('*')
          .if(statuses.includes(selectedStatus), (query) => query.where('status', selectedStatus))
          .if(selectedType === 'video', (query) => query.whereNotNull('video_url'))
          .orderBy('created_at', 'desc')
      : []

    const countForStatus = async (status: string) => {
      if (!tableExists) return 0
      const result = await db
        .from('testimonial_submissions')
        .where('status', status)
        .count('* as total')
        .first()

      return Number(result?.total || 0)
    }

    const [publishedCount, rejectedCount] = await Promise.all([
      countForStatus('published'),
      countForStatus('rejected'),
    ])
    const contentReady = await db.connection().schema.hasTable('content_entries')
    const upcoming = contentReady
      ? await db.from('content_entries')
          .select('id', 'title', 'kind', 'starts_at')
          .where('is_published', true)
          .whereIn('kind', ['program', 'event'])
          .where('starts_at', '>=', new Date())
          .orderBy('starts_at', 'asc')
          .limit(5)
      : []
    const publishedContent = contentReady
      ? await db.from('content_entries').where('is_published', true).count('* as total').first()
      : null

    return view.render(showTestimonials ? 'pages/admin/testimonials' : 'pages/dashboard', {
      pendingSubmissions: pendingSubmissions.map((submission) => ({
        ...submission,
        displayName: submission.is_anonymous ? 'Anonyme' : submission.display_name,
        submittedAt: DateTime.fromJSDate(new Date(submission.created_at))
          .setLocale('fr')
          .toFormat('dd LLL yyyy · HH:mm'),
      })),
      stats: {
        pending: pendingSubmissions.length,
        published: publishedCount,
        rejected: rejectedCount,
        content: Number(publishedContent?.total || 0),
      },
      upcoming: upcoming.map((entry) => ({
        ...entry,
        dateLabel: DateTime.fromJSDate(new Date(entry.starts_at))
          .setLocale('fr').toFormat('dd LLL yyyy · HH:mm'),
      })),
      selectedStatus,
      selectedType,
      submissions: submissions.map((entry) => ({
        ...entry,
        displayName: entry.is_anonymous ? 'Anonyme' : entry.display_name || 'Sans nom',
        submittedAt: DateTime.fromJSDate(new Date(entry.created_at)).setLocale('fr').toFormat('dd LLL yyyy · HH:mm'),
      })),
    })
  }
}
