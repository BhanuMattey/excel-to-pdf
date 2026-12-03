import { defineArrayMember, defineField, defineType } from 'sanity'
import { TextIcon } from '@sanity/icons/Text'

export const blockContent = defineType({
  name: 'blockContent', type: 'array', icon: TextIcon,
  of: [
    defineArrayMember({ type: 'block', styles: [
      { title: 'Normal', value: 'normal' }, { title: 'Heading 2', value: 'h2' },
      { title: 'Heading 3', value: 'h3' }, { title: 'Heading 4', value: 'h4' },
      { title: 'Quote', value: 'blockquote' },
    ], lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Numbered', value: 'number' }],
    marks: {
      decorators: [{ title: 'Strong', value: 'strong' }, { title: 'Emphasis', value: 'em' }, { title: 'Underline', value: 'underline' }, { title: 'Code', value: 'code' }],
      annotations: [defineArrayMember({ name: 'link', type: 'object', fields: [defineField({ name: 'href', type: 'url', validation: rule => rule.required().uri({ allowRelative: true, scheme: ['https', 'http', 'mailto', 'tel'] }) })] })],
    } }),
    defineArrayMember({ type: 'image', options: { hotspot: true }, fields: [
      defineField({ name: 'alt', title: 'Alternative text', type: 'string', validation: rule => rule.required() }),
      defineField({ name: 'caption', type: 'string' }),
    ] }),
    defineArrayMember({ type: 'codeBlock' }),
    defineArrayMember({ type: 'table' }),
  ],
})
