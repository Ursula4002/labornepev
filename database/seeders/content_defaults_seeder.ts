import { BaseSeeder } from '@adonisjs/lucid/seeders'
import db from '@adonisjs/lucid/services/db'

export default class ContentDefaultsSeeder extends BaseSeeder {
  async run() {
    const hasTable = await db.connection().schema.hasTable('content_entries')
    if (!hasTable) {
      throw new Error('Run node ace migration:run before seeding the initial public content.')
    }

    const now = new Date()
    const defaultEntries = [
      {
        kind: 'program',
        title: 'Étude biblique',
        description: 'Un temps pour découvrir les Écritures, poser ses questions et avancer ensemble dans la foi.',
        weekday: 'Mercredi',
        start_time: '17:30',
        end_time: '19:30',
        display_order: 1,
        is_published: true,
      },
      {
        kind: 'program',
        title: 'Culte d’intercession',
        description: 'Un rendez-vous pour chercher Dieu, porter les familles et prier pour notre communauté.',
        weekday: 'Vendredi',
        start_time: '17:30',
        end_time: '19:30',
        display_order: 2,
        is_published: true,
      },
      {
        kind: 'program',
        title: 'Rencontre jeunesse',
        description: 'Un espace pour se retrouver, grandir dans la foi et avancer ensemble.',
        weekday: 'Samedi',
        start_time: '17:00',
        end_time: '19:00',
        display_order: 3,
        is_published: true,
      },
      {
        kind: 'program',
        title: 'Célébration & Ecodim',
        description: 'Un culte de célébration pour toute la famille, avec un temps adapté aux enfants à l’Ecodim.',
        weekday: 'Dimanche',
        start_time: '08:00',
        end_time: '10:30',
        display_order: 4,
        is_published: true,
      },
      {
        kind: 'teaching',
        title: 'La foi qui ouvre un chemin',
        description: 'Un enseignement pour garder le cap dans les saisons d’attente et avancer avec confiance.',
        speaker: 'Pasteur LABORNEPEV',
        theme: 'Foi & persévérance',
        location: 'Centre Évangélique Parole Esprit et Vie · 02 Bis, Avenue Cibimbi, Mbudi · CPA Mushie',
        starts_at: '2026-12-06 08:00:00',
        is_published: true,
      },
      {
        kind: 'event',
        title: 'Une soirée pour raviver la foi',
        description: 'Un temps de louange, de prière et de partage pour toute la communauté.',
        speaker: 'Pasteur LABORNEPEV',
        theme: 'Raviver la foi',
        location: '02 Bis, Avenue Cibimbi, Mbudi · CPA Mushie',
        starts_at: '2027-01-17 16:00:00',
        is_published: true,
      },
    ].map((entry) => ({ ...entry, created_at: now }))

    for (const kind of ['program', 'teaching', 'event']) {
      const existing = await db.from('content_entries').where('kind', kind).first()
      if (existing) continue
      await db.table('content_entries').insert(defaultEntries.filter((entry) => entry.kind === kind))
    }

    console.info('Initial programs, teaching, and event content is ready to edit in the dashboard.')
  }
}
