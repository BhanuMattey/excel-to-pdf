import { defineArrayMember, defineField, defineType } from 'sanity'
import { DocumentTextIcon } from '@sanity/icons/DocumentText'

export const post = defineType({
  name: 'post', type: 'document', icon: DocumentTextIcon,
  groups: [{ name: 'content', default: true }, { name: 'seo', title: 'SEO' }],
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: rule => rule.required() }),
    defineField({ name: 'slug', type: 'slug', group: 'content', options: { source: 'title', maxLength: 160 }, validation: rule => rule.required().custom(value => !value?.current || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.current) || 'Use lowercase letters, numbers and hyphens.') }),
    defineField({ name: 'excerpt', type: 'text', rows: 3, group: 'content', validation: rule => rule.required().max(400) }),
    defineField({ name: 'coverImage', type: 'image', group: 'content', options: { hotspot: true }, fields: [
      defineField({ name: 'alt', title: 'Alternative text', type: 'string', validation: rule => rule.required() }),
    ] }),
    defineField({ name: 'body', type: 'blockContent', group: 'content', validation: rule => rule.required().min(1) }),
    defineField({ name: 'author', type: 'reference', to: [{ type: 'author' }], group: 'content' }),
    defineField({ name: 'categories', type: 'array', group: 'content', of: [defineArrayMember({ type: 'reference', to: [{ type: 'category' }] })], validation: rule => rule.unique().max(20) }),
    defineField({ name: 'publishedAt', type: 'datetime', group: 'content', initialValue: () => new Date().toISOString(), description: 'Display date and sort order. Use the Publish button to make the post visible.', validation: rule => rule.required() }),
    defineField({ name: 'readingTime', title: 'Reading time (minutes)', type: 'number', group: 'content', description: 'Optional; estimated from the article when omitted.', validation: rule => rule.integer().min(1) }),
    defineField({ name: 'seoTitle', title: 'SEO title', type: 'string', group: 'seo', validation: rule => rule.max(70).warning() }),
    defineField({ name: 'seoDescription', title: 'SEO description', type: 'text', rows: 3, group: 'seo', validation: rule => rule.max(170).warning() }),
  ],
  orderings: [{ title: 'Publication date, newest first', name: 'publishedAtDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'author.name', media: 'coverImage' } },
})
