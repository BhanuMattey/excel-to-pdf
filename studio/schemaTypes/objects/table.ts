import { defineArrayMember, defineField, defineType } from 'sanity'
import { ThListIcon } from '@sanity/icons/ThList'

export const tableRow = defineType({
  name: 'tableRow', type: 'object', icon: ThListIcon,
  fields: [defineField({ name: 'cells', type: 'array', of: [defineArrayMember({ type: 'string' })], validation: rule => rule.required().min(1) })],
  preview: { select: { cells: 'cells' }, prepare: ({ cells }) => ({ title: Array.isArray(cells) ? cells.join(' | ') : 'Row' }) },
})

export const table = defineType({
  name: 'table', type: 'object', icon: ThListIcon,
  fields: [
    defineField({ name: 'hasHeader', title: 'Use the first row as column headings', type: 'boolean', initialValue: true }),
    defineField({ name: 'rows', type: 'array', of: [defineArrayMember({ type: 'tableRow' })], validation: rule => rule.required().min(1) }),
  ],
  preview: { prepare: () => ({ title: 'Table' }) },
})
