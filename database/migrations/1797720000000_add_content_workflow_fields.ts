import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('content_entries', (table) => {
      table.boolean('is_archived').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable('content_entries', (table) => {
      table.dropColumn('is_archived')
    })
  }
}
