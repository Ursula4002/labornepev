import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export default class AdminDashboardController {
  async index({ view }: HttpContext) {
    const tableExists = await db.connection().schema.hasTable('testimonial_submissions')
    const pendingSubmissions = tableExists
      ? await db
          .from('testimonial_submissions')
          .select('id', 'display_name', 'phone', 'testimony', 'is_anonymous', 'created_at')
          .where('status', 'pending')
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

    return view.render('pages/dashboard', {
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
      },
    })
  }
}
