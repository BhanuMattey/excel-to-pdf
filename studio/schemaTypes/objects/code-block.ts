import { defineField, defineType } from 'sanity'
import { CodeIcon } from '@sanity/icons/Code'

export const codeBlock = defineType({
  name: 'codeBlock', type: 'object', icon: CodeIcon,
  fields: [
    defineField({ name: 'code', type: 'text', validation: rule => rule.required() }),
    defineField({ name: 'language', type: 'string', description: 'Optional language label, for example Excel or JavaScript.' }),
  ],
  preview: { select: { title: 'language', subtitle: 'code' }, prepare: ({ title, subtitle }) => ({ title: title || 'Code', subtitle }) },
})
