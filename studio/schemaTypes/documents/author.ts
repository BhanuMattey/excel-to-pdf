import { defineField, defineType } from 'sanity'
import { UserIcon } from '@sanity/icons/User'

export const author = defineType({
  name: 'author', type: 'document', icon: UserIcon,
  fields: [
    defineField({ name: 'name', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'bio', type: 'text', rows: 3 }),
    defineField({ name: 'picture', type: 'image', options: { hotspot: true } }),
  ],
  preview: { select: { title: 'name', media: 'picture' } },
})
