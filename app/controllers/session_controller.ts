import User from '#models/user'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import env from '#start/env'

/**
 * SessionController handles user authentication and session management.
 * It provides methods for displaying the login page, authenticating users,
 * and logging out.
 */
export default class SessionController {
  /**
   * Display the login page
   */
  async create({ view }: HttpContext) {
    return view.render('pages/auth/login')
  }

  /**
   * Authenticate user credentials and create a new session
   */
  async store({ request, auth, response, session }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const normalizedEmail = email.trim().toLowerCase()
    const user = await User.verifyCredentials(normalizedEmail, password)
    const configuredAdminEmail = env.get('ADMIN_EMAIL')?.trim().toLowerCase()
    const isConfiguredAdmin = configuredAdminEmail === user.email.trim().toLowerCase()

    if (!isConfiguredAdmin) {
      session.flash('error', 'Cet espace est réservé à l’équipe de l’église.')
      return response.redirect().toRoute('session.create')
    }

    await auth.use('web').login(user)
    response.redirect().toRoute('dashboard')
  }

  /**
   * Log out the current user and destroy their session
   */
  async destroy({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.redirect().toRoute('session.create')
  }
}
