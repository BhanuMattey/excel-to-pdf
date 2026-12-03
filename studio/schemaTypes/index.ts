import { author } from './documents/author'
import { category } from './documents/category'
import { post } from './documents/post'
import { blockContent } from './objects/block-content'
import { codeBlock } from './objects/code-block'
import { table, tableRow } from './objects/table'

export const schemaTypes = [post, author, category, blockContent, codeBlock, table, tableRow]
