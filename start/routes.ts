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
const AdminContentController = () => import('#controllers/admin_content_controller')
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
    const contentTableExists = await db.connection().schema.hasTable('content_entries')
    const [dailyVerse, testimony, latestTeaching, upcomingEvent] = await Promise.all([
      getDailyVerse(),
      testimonialsTableExists
        ? db
            .from('testimonial_submissions')
            .select('display_name', 'testimony', 'is_anonymous')
            .where('status', 'published')
            .orderBy('created_at', 'desc')
            .first()
        : null,
      contentTableExists
        ? db
            .from('content_entries')
            .where('kind', 'teaching')
            .where('is_published', true)
            .orderBy('starts_at', 'desc')
            .orderBy('created_at', 'desc')
            .first()
        : null,
      contentTableExists
        ? db
            .from('content_entries')
            .where('kind', 'event')
            .where('is_published', true)
            .whereNotNull('starts_at')
            .where('starts_at', '>=', new Date())
            .orderBy('starts_at', 'asc')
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
    return view.render('pages/home', {
      dailyVerse,
      featuredTestimonial,
      contentConfigured: contentTableExists,
      latestTeaching: latestTeaching
        ? {
            ...latestTeaching,
            publishedDate: latestTeaching.starts_at
              ? new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
              : '',
            publishedDateLabel: latestTeaching.starts_at
              ? new Date(new Date(latestTeaching.starts_at).toISOString().slice(0, 10))
                  .toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
              : '',
          }
        : null,
      upcomingEvent: upcomingEvent
        ? (() => {
            const startsAt = new Date(upcomingEvent.starts_at)
            const isoDate = startsAt.toISOString()
            return {
              ...upcomingEvent,
              eventDate: isoDate.slice(0, 10),
              eventDay: isoDate.slice(8, 10),
              eventMonth: new Date(`${isoDate.slice(0, 10)}T00:00:00Z`)
                .toLocaleDateString('fr-FR', { month: 'short', timeZone: 'UTC' })
                .replace('.', '')
                .toUpperCase(),
              eventTime: isoDate.slice(11, 16),
            }
          })()
        : null,
    })
  })
  .as('home')
router.on('/a-propos').render('pages/about').as('about')
router
  .get('/enseignements', async ({ view }) => {
    const tableExists = await db.connection().schema.hasTable('content_entries')
    const teachings = tableExists
      ? await db
          .from('content_entries')
          .where('kind', 'teaching')
          .where('is_published', true)
          .orderBy('starts_at', 'desc')
          .orderBy('created_at', 'desc')
      : []
    const latestTeaching = teachings[0] || null
    return view.render('pages/teachings', {
      contentConfigured: tableExists,
      teachings: teachings.slice(1).map((teaching) => ({
        ...teaching,
        publishedDateLabel: teaching.starts_at
          ? new Date(teaching.starts_at).toLocaleDateString('fr-FR', {
              day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
            })
          : '',
      })),
      latestTeaching: latestTeaching
        ? {
            ...latestTeaching,
            publishedDate: latestTeaching.starts_at
              ? new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
              : '',
            publishedDateLabel: latestTeaching.starts_at
              ? new Date(new Date(latestTeaching.starts_at).toISOString().slice(0, 10))
                  .toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
              : '',
          }
        : null,
    })
  })
  .as('teachings')
router
  .get('/programme', async ({ view }) => {
    const tableExists = await db.connection().schema.hasTable('content_entries')
    const events = tableExists
      ? await db
            .from('content_entries')
            .where('kind', 'event')
            .where('is_published', true)
            .where((query) => query.whereNull('starts_at').orWhere('starts_at', '>=', new Date()))
            .orderBy('starts_at', 'asc')
            .orderBy('display_order', 'asc')
      : []
    return view.render('pages/programme', {
      contentConfigured: tableExists,
      events: events.map((event) => {
        const startsAt = event.starts_at ? new Date(event.starts_at) : null
        const isoDate = startsAt?.toISOString()
        return {
          ...event,
          eventDate: isoDate ? isoDate.slice(0, 10) : '',
          eventDay: isoDate ? isoDate.slice(8, 10) : '',
          eventMonth: isoDate
            ? new Date(`${isoDate.slice(0, 10)}T00:00:00Z`)
                .toLocaleDateString('fr-FR', { month: 'short', timeZone: 'UTC' })
                .replace('.', '')
                .toUpperCase()
            : '',
          eventTime: isoDate ? isoDate.slice(11, 16) : '',
        }
      }),
    })
  })
  .as('programme')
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
      .get('/dashboard/content/:kind', [AdminContentController, 'index'])
      .as('dashboard.content.index')
    router
      .post('/dashboard/content/:kind', [AdminContentController, 'store'])
      .as('dashboard.content.store')
    router
      .put('/dashboard/content/:kind/:id', [AdminContentController, 'update'])
      .as('dashboard.content.update')
    router
      .delete('/dashboard/content/:kind/:id', [AdminContentController, 'destroy'])
      .as('dashboard.content.destroy')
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
