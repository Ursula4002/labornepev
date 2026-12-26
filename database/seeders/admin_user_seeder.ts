import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { Prompt } from '@poppinss/prompts'
import env from '#start/env'
import User from '#models/user'

const ADMIN_EMAIL = 'labornepev@gmail.com'

export default class AdminUserSeeder extends BaseSeeder {
  async run() {
    if (env.get('ADMIN_EMAIL')?.toLowerCase() !== ADMIN_EMAIL) {
      throw new Error(`Set ADMIN_EMAIL=${ADMIN_EMAIL} in your .env before running this seeder.`)
    }

    const existingUser = await User.findBy('email', ADMIN_EMAIL)
    if (existingUser) {
      console.info(`Admin account ${ADMIN_EMAIL} already exists; no changes were made.`)
      return
    }

    if (!process.stdin.isTTY) {
      throw new Error('Run this seeder in an interactive terminal so you can enter the password securely.')
    }

    const prompt = new Prompt()
    const password = await prompt.secure('Choose a password for the admin account (minimum 12 characters)', {
      validate(value) {
        return value.length >= 12 ? true : 'Use at least 12 characters.'
      },
    })
    const passwordConfirmation = await prompt.secure('Confirm the admin password')

    if (password !== passwordConfirmation) {
      throw new Error('The passwords do not match. Run the seeder again.')
    }

    await User.create({
      email: ADMIN_EMAIL,
      fullName: 'Administration LABORNEPEV',
      password,
    })

    console.info(`Admin account ${ADMIN_EMAIL} created.`)
  }
}
