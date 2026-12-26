import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { Prompt } from '@poppinss/prompts'
import env from '#start/env'
import User from '#models/user'

export default class AdminUserSeeder extends BaseSeeder {
  async run() {
    const adminEmail = env.get('ADMIN_EMAIL')?.trim().toLowerCase()
    if (!adminEmail) {
      throw new Error('Set a valid ADMIN_EMAIL in your environment before running this seeder.')
    }

    const existingUser = await User.query().whereRaw('LOWER(email) = ?', [adminEmail]).first()
    if (existingUser) {
      console.info(`Admin account ${adminEmail} already exists; no changes were made.`)
      return
    }

    const anyExistingUser = await User.query().first()
    if (anyExistingUser) {
      throw new Error(
        `No account matches ADMIN_EMAIL=${adminEmail}, but the users table is not empty. Refusing to create a second account; update the existing admin account first.`
      )
    }

    if (!process.stdin.isTTY) {
      throw new Error(
        'Run this seeder in an interactive terminal so you can enter the password securely.'
      )
    }

    const prompt = new Prompt()
    const password = await prompt.secure(
      'Choose a password for the admin account (minimum 12 characters)',
      {
        validate(value) {
          return value.length >= 12 ? true : 'Use at least 12 characters.'
        },
      }
    )
    const passwordConfirmation = await prompt.secure('Confirm the admin password')

    if (password !== passwordConfirmation) {
      throw new Error('The passwords do not match. Run the seeder again.')
    }

    await User.create({
      email: adminEmail,
      fullName: 'Administration LABORNEPEV',
      password,
    })

    console.info(`Admin account ${adminEmail} created.`)
  }
}
