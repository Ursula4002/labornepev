import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import env from '#start/env'

export default class AdminMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn) {
    const userId = auth.user?.id
    if (!userId) return response.redirect('/login')

    const configuredAdminEmail = env.get('ADMIN_EMAIL')?.trim().toLowerCase()
    const currentEmail = auth.user?.email.trim().toLowerCase()
    if (!configuredAdminEmail || configuredAdminEmail !== currentEmail) {
      return response.forbidden('Accès réservé à l’équipe de l’église.')
    }

    return next()
  }
}
