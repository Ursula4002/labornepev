import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'testimonial_submissions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('display_name', 120).nullable()
      table.string('phone', 32).nullable()
      table.text('testimony').notNullable()
      table.boolean('is_anonymous').notNullable().defaultTo(false)
      table.boolean('publication_consent').notNullable().defaultTo(false)
      table.string('status', 20).notNullable().defaultTo('pending')
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.timestamp('updated_at').nullable()
      table.index(['status', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
