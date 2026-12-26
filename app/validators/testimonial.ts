import vine from '@vinejs/vine'

export const testimonialSubmissionValidator = vine.create({
  publication: vine.enum(['anonymous', 'named'] as const),
  name: vine.string().trim().maxLength(120).nullable().optional(),
  phone: vine.string().trim().maxLength(32).nullable().optional(),
  message: vine.string().trim().minLength(30).maxLength(5000),
  consent: vine.accepted(),
  website: vine.string().maxLength(200).nullable().optional(),
})
