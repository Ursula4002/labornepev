import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { appointmentEnd } from '#services/public_content'

// Programs without an end time end at their scheduled start.
export async function deleteExpiredPrograms(now = DateTime.now()) {
  if (!(await db.connection().schema.hasTable('content_entries'))) return 0
  const entries = await db.from('content_entries')
    .select('id', 'starts_at', 'end_time')
    .where('kind', 'program')
    .whereNotNull('starts_at')
    .where('starts_at', '<', now.minus({ hours: 24 }).toJSDate())

  const ids = entries.filter((entry) => {
    const end = appointmentEnd(entry)
    return end.isValid && end.plus({ hours: 24 }).toMillis() <= now.toMillis()
  }).map((entry) => entry.id)
  if (!ids.length) return 0
  return db.from('content_entries').where('kind', 'program').whereIn('id', ids).delete()
}
