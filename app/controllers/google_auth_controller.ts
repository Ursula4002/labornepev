import User from '#models/user'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'

export default class GoogleAuthController {
  async redirect({ ally, response, session }: HttpContext) {
    const clientId = env.get('GOOGLE_CLIENT_ID')
    const clientSecret = env.get('GOOGLE_CLIENT_SECRET')?.release()
    const configuredAdminEmail = env.get('ADMIN_EMAIL')?.trim()

    if (!clientId || !clientSecret || !configuredAdminEmail) {
      session.flash('error', 'La connexion Google n’est pas encore configurée.')
      return response.redirect().toPath('/login')
    }

    session.put('redirect.previousUrl', '/login')
    return ally.use('google').redirect((request) => {
      request.param('prompt', 'select_account')
    })
  }

  async callback({ ally, auth, response, session }: HttpContext) {
    const google = ally.use('google')

    if (google.accessDenied()) {
      session.flash('error', 'La connexion Google a été annulée.')
      return response.redirect().toPath('/login')
    }

    const googleUser = await google.user()
    const email = googleUser.email?.trim().toLowerCase()
    const configuredAdminEmail = env.get('ADMIN_EMAIL')?.trim().toLowerCase()

    if (
      !email ||
      googleUser.emailVerificationState !== 'verified' ||
      !configuredAdminEmail ||
      email !== configuredAdminEmail
    ) {
      session.flash('error', 'Ce compte Google n’est pas autorisé à accéder au tableau de bord.')
      return response.redirect().toPath('/login')
    }

    const user = await User.query().whereRaw('LOWER(email) = ?', [email]).first()

    if (!user) {
      session.flash('error', 'Aucun compte d’équipe existant ne correspond à cette adresse.')
      return response.redirect().toPath('/login')
    }

    await auth.use('web').login(user)
    return response.redirect().toPath('/dashboard')
  }
}
