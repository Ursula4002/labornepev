/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { getDailyVerse } from '#services/youversion_service'
const SessionController = () => import('#controllers/session_controller')
const GoogleAuthController = () => import('#controllers/google_auth_controller')
const AdminDashboardController = () => import('#controllers/admin_dashboard_controller')
const TestimonialSubmissionsController = () =>
  import('#controllers/testimonial_submissions_controller')
const TestimonialModerationController = () =>
  import('#controllers/testimonial_moderation_controller')
import db from '@adonisjs/lucid/services/db'

router
  .get('/', async ({ view }) => {
    const testimonialsTableExists = await db
      .connection()
      .schema.hasTable('testimonial_submissions')
    const [dailyVerse, testimony] = await Promise.all([
      getDailyVerse(),
      testimonialsTableExists
        ? db
            .from('testimonial_submissions')
            .select('display_name', 'testimony', 'is_anonymous')
            .where('status', 'published')
            .orderBy('created_at', 'desc')
            .first()
        : null,
    ])
    const featuredTestimonial = testimony
      ? {
          ...testimony,
          excerpt:
            testimony.testimony.length > 240
              ? `${testimony.testimony.slice(0, 240).trim()}…`
              : testimony.testimony,
        }
      : null
    return view.render('pages/home', { dailyVerse, featuredTestimonial })
  })
  .as('home')
router.on('/a-propos').render('pages/about').as('about')
router.on('/enseignements').render('pages/teachings').as('teachings')
router.on('/programme').render('pages/programme').as('programme')
router.on('/equipe').render('pages/team').as('team')
router.get('/temoignages', [TestimonialSubmissionsController, 'index']).as('testimonials')
router.post('/temoignages', [TestimonialSubmissionsController, 'store']).as('testimonials.store')

router
  .group(() => {
    router.get('/login', [SessionController, 'create']).as('session.create')
    router.post('/login', [SessionController, 'store']).as('session.store')
    router.get('/oauth/google/redirect', [GoogleAuthController, 'redirect']).as('google.redirect')
    router.get('/oauth/google/callback', [GoogleAuthController, 'callback']).as('google.callback')
  })
  .use(middleware.guest())

router
  .group(() => {
    router.get('/dashboard', [AdminDashboardController, 'index']).as('dashboard')
    router
      .post('/dashboard/testimonials/:id/publish', [TestimonialModerationController, 'publish'])
      .as('dashboard.testimonials.publish')
    router
      .post('/dashboard/testimonials/:id/reject', [TestimonialModerationController, 'reject'])
      .as('dashboard.testimonials.reject')
    router.post('/logout', [SessionController, 'destroy']).as('session.destroy')
  })
  .use(middleware.auth())
  .use(middleware.admin())
