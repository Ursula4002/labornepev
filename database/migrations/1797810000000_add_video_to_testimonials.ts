import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('testimonial_submissions', (table) => {
      table.string('video_url', 2048).nullable()
    })
  }

  async down() {
    this.schema.alterTable('testimonial_submissions', (table) => {
      table.dropColumn('video_url')
    })
  }
}
