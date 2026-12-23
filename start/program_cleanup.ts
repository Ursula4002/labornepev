import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import { deleteExpiredPrograms } from '#services/expired_programs'

if (app.getEnvironment() === 'web') {
  const cleanup = () => {
    deleteExpiredPrograms().catch((error) => logger.error({ err: error }, 'Nettoyage des programmes impossible'))
  }
  app.ready(() => {
    cleanup()
    const timer = setInterval(cleanup, 60 * 60 * 1000)
    timer.unref()
  })
}
