/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'
import { getDailyVerse } from '#services/youversion_service'
import TestimonialSubmissionsController from '#controllers/testimonial_submissions_controller'

router
  .get('/', async ({ view }) => {
    const dailyVerse = await getDailyVerse()
    return view.render('pages/home', { dailyVerse })
  })
  .as('home')
router.on('/a-propos').render('pages/about').as('about')
router.on('/enseignements').render('pages/teachings').as('teachings')
router.on('/programme').render('pages/programme').as('programme')
router.on('/equipe').render('pages/team').as('team')
router.on('/temoignages').render('pages/testimonials').as('testimonials')
router
  .post('/temoignages', [TestimonialSubmissionsController, 'store'])
  .as('testimonials.store')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.on('/dashboard').render('pages/dashboard').as('dashboard')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())
