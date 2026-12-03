import { defineField, defineType } from 'sanity'
import { TagIcon } from '@sanity/icons/Tag'

export const category = defineType({
  name: 'category', type: 'document', icon: TagIcon,
  fields: [
    defineField({ name: 'name', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name', maxLength: 160 }, validation: rule => rule.required().custom(value => !value?.current || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.current) || 'Use lowercase letters, numbers and hyphens.') }),
  ],
  preview: { select: { title: 'name' } },
})
