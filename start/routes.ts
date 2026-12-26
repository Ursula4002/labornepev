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
import {
  videoCover,
  videoEmbed,
  publicAppointment,
  nextWeeklyMeeting,
  isCurrentAppointment,
} from '#services/public_content'
import { DateTime } from 'luxon'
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
    const testimonialsTableExists = await db.connection().schema.hasTable('testimonial_submissions')
    const contentTableExists = await db.connection().schema.hasTable('content_entries')
    const [
      dailyVerse,
      testimony,
      latestTeaching,
      nextScheduledAppointment,
      upcomingPrograms,
      upcomingEvent,
    ] = await Promise.all([
      getDailyVerse(),
      testimonialsTableExists
        ? db
            .from('testimonial_submissions')
            .select('id', 'display_name', 'testimony', 'is_anonymous', 'video_url')
            .where('status', 'published')
            .orderBy('created_at', 'asc')
            .orderBy('id', 'asc')
            .first()
        : null,
      contentTableExists
        ? db
            .from('content_entries')
            .where('kind', 'teaching')
            .where('is_published', true)
            .orderBy('created_at', 'desc')
            .orderBy('id', 'desc')
            .first()
        : null,
      contentTableExists
        ? db
            .from('content_entries')
            .whereIn('kind', ['event', 'program'])
            .where('is_published', true)
            .whereNotNull('starts_at')
            .where('starts_at', '>=', DateTime.now().minus({ days: 2 }).toJSDate())
            .orderBy('starts_at', 'asc')
            .orderBy('id', 'asc')
            .then((rows) => rows.find((entry) => isCurrentAppointment(entry)) || null)
        : null,
      contentTableExists
        ? db
            .from('content_entries')
            .where('kind', 'program')
            .where('is_published', true)
            .whereNotNull('starts_at')
            .where('starts_at', '>=', DateTime.now().minus({ days: 2 }).toJSDate())
            .orderBy('starts_at', 'asc')
            .then((rows) => rows.filter((entry) => isCurrentAppointment(entry)))
        : [],
      contentTableExists
        ? db
            .from('content_entries')
            .where('kind', 'event')
            .where('is_published', true)
            .whereNotNull('starts_at')
            .where('starts_at', '>=', DateTime.now().minus({ days: 2 }).toJSDate())
            .orderBy('starts_at', 'asc')
            .orderBy('id', 'asc')
            .then((rows) => rows.find((entry) => isCurrentAppointment(entry)) || null)
        : null,
    ])
    const weekly = nextWeeklyMeeting()
    const scheduled = nextScheduledAppointment
    const nextAppointment =
      scheduled && new Date(scheduled.starts_at).getTime() <= weekly.startsAtMillis
        ? {
            title: scheduled.title,
            dateLabel: DateTime.fromJSDate(new Date(scheduled.starts_at))
              .setZone('Africa/Kinshasa')
              .setLocale('fr')
              .toFormat('cccc d LLLL'),
            timeLabel: DateTime.fromJSDate(new Date(scheduled.starts_at))
              .setZone('Africa/Kinshasa')
              .toFormat('HH:mm')
              .replace(':', 'h'),
            href:
              scheduled.kind === 'event'
                ? '/programme#evenements'
                : '/programme#programmes-a-venir',
          }
        : { ...weekly, href: '/programme#rencontres' }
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
      nextAppointment,
      contentConfigured: contentTableExists,
      latestTeaching: latestTeaching
        ? {
            ...latestTeaching,
            coverUrl: await videoCover(latestTeaching.image_url, latestTeaching.video_url),
            embedUrl: videoEmbed(latestTeaching.video_url),
            publishedDate: latestTeaching.starts_at
              ? new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
              : '',
            publishedDateLabel: latestTeaching.starts_at
              ? new Date(
                  new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
                ).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })
              : '',
          }
        : null,
      upcomingEvent: scheduled ? publicAppointment(scheduled) : null,
      upcomingPrograms: upcomingPrograms.map(publicAppointment),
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
          .orderBy('created_at', 'desc')
          .orderBy('id', 'desc')
      : []
    const latestTeaching = teachings[0] || null
    return view.render('pages/teachings', {
      contentConfigured: tableExists,
      teachings: await Promise.all(
        teachings.slice(1).map(async (teaching) => ({
          ...teaching,
          coverUrl: await videoCover(teaching.image_url, teaching.video_url),
          embedUrl: videoEmbed(teaching.video_url),
          publishedDateLabel: teaching.starts_at
            ? new Date(teaching.starts_at).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              })
            : '',
        }))
      ),
      latestTeaching: latestTeaching
        ? {
            ...latestTeaching,
            coverUrl: await videoCover(latestTeaching.image_url, latestTeaching.video_url),
            embedUrl: videoEmbed(latestTeaching.video_url),
            publishedDate: latestTeaching.starts_at
              ? new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
              : '',
            publishedDateLabel: latestTeaching.starts_at
              ? new Date(
                  new Date(latestTeaching.starts_at).toISOString().slice(0, 10)
                ).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })
              : '',
          }
        : null,
    })
  })
  .as('teachings')
router
  .get('/programme', async ({ view }) => {
    const tableExists = await db.connection().schema.hasTable('content_entries')
    const entries = tableExists
      ? await db
          .from('content_entries')
          .whereIn('kind', ['event', 'program'])
          .where('is_published', true)
          .whereNotNull('starts_at')
          .where('starts_at', '>=', DateTime.now().minus({ days: 2 }).toJSDate())
          .orderBy('starts_at', 'asc')
          .orderBy('id', 'asc')
          .then((rows) => rows.filter((entry) => isCurrentAppointment(entry)))
      : []
    const weekly = nextWeeklyMeeting()
    const weeklyStart = DateTime.fromMillis(weekly.startsAtMillis).setZone('Africa/Kinshasa')
    const weeklyImages: Record<string, string> = {
      'Étude biblique': '/images/etude-biblique.jpg',
      'Culte d’intercession': '/images/intercession.jpg',
      'Rencontre jeunesse': '/images/jeunesse.jpg',
      'Culte dominical': '/images/culte-dominical.jpg',
      'Ecodim': '/images/ecodim.jpg',
    }
    const weeklyDescriptions: Record<string, string> = {
      'Étude biblique':
        'Approfondissons ensemble la Parole de Dieu et découvrons comment vivre les Écritures au quotidien.',
      'Culte d’intercession':
        'Prions ensemble pour nos familles, notre église et tous ceux qui ont besoin de soutien.',
      'Rencontre jeunesse': 'Un temps pour grandir dans la foi et avancer ensemble avec Christ.',
      'Culte dominical':
        'Retrouvons-nous pour célébrer Dieu, recevoir sa Parole et partager un moment de communion.',
      'Ecodim': 'Un temps adapté aux enfants pour découvrir la Bible et grandir dans la foi.',
    }
    const weeklyAppointment = publicAppointment({
      kind: 'weekly',
      title: weekly.title,
      starts_at: weeklyStart.toJSDate(),
      start_time: weeklyStart.toFormat('HH:mm'),
      image_url: weeklyImages[weekly.title] || '/images/worship-crowd.jpg',
      description: weeklyDescriptions[weekly.title] || '',
      location: '',
      speaker: '',
      theme: '',
    })
    const nextScheduled = entries[0] ? publicAppointment(entries[0]) : null
    const upcomingAppointment =
      nextScheduled && new Date(nextScheduled.starts_at).getTime() < weekly.startsAtMillis
        ? nextScheduled
        : weeklyAppointment
    const featuredProgramInNext = upcomingAppointment.kind === 'program'
    return view.render('pages/programme', {
      contentConfigured: tableExists,
      events: upcomingAppointment ? [upcomingAppointment] : [],
      featuredProgramInNext,
      programs: entries
        .filter(
          (entry) =>
            entry.kind === 'program' &&
            (!featuredProgramInNext || entry.id !== upcomingAppointment.id)
        )
        .map(publicAppointment),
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
      .get('/dashboard/temoignages', [AdminDashboardController, 'testimonials'])
      .as('dashboard.testimonials.index')
    router
      .post('/dashboard/temoignages/video', [TestimonialModerationController, 'storeVideo'])
      .as('dashboard.testimonials.video')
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
      .post('/dashboard/content/:kind/:id/edit', [AdminContentController, 'update'])
      .as('dashboard.content.edit')
    router
      .delete('/dashboard/content/:kind/:id', [AdminContentController, 'destroy'])
      .as('dashboard.content.destroy')
    router
      .post('/dashboard/content/:kind/:id/workflow', [AdminContentController, 'workflow'])
      .as('dashboard.content.workflow')
    router
      .post('/dashboard/testimonials/:id/workflow', [TestimonialModerationController, 'workflow'])
      .as('dashboard.testimonials.workflow')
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
