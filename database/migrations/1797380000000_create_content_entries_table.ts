import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'content_entries'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('kind', 24).notNullable()
      table.string('title', 180).notNullable()
      table.text('description').nullable()
      table.string('speaker', 140).nullable()
      table.string('theme', 180).nullable()
      table.string('location', 240).nullable()
      table.string('video_url', 2048).nullable()
      table.string('image_url', 2048).nullable()
      table.timestamp('starts_at').nullable()
      table.string('weekday', 24).nullable()
      table.string('start_time', 8).nullable()
      table.string('end_time', 8).nullable()
      table.integer('display_order').notNullable().defaultTo(0)
      table.boolean('is_published').notNullable().defaultTo(false)
      table.timestamp('created_at').notNullable().defaultTo(this.now())
      table.timestamp('updated_at').nullable()
      table.index(['kind', 'is_published', 'starts_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
