import type { BlockContent } from '../sanity.types'

export interface BlogAsset {
  url: string
  width?: number | null
  height?: number | null
}

export interface BlogCategory {
  id: string
  name: string
  slug: string
}

export interface BlogAuthor {
  name: string
  bio?: string | null
  picture?: BlogAsset | null
}

export type BlogBodyBlock = BlockContent[number]
export type BlogImageBlock = Extract<BlogBodyBlock, { _type: 'image' }>
export type BlogCodeBlock = Extract<BlogBodyBlock, { _type: 'codeBlock' }>
export type BlogTableBlock = Extract<BlogBodyBlock, { _type: 'table' }>

export interface BlogPostSummary {
  id: string
  title: string
  slug: string
  excerpt: string
  publishedAt: string
  updatedAt: string
  coverImage?: BlogAsset | null
  coverImageAlt?: string | null
  readingTime?: number | null
  author?: BlogAuthor | null
  categories: BlogCategory[]
}

export interface BlogPost extends BlogPostSummary {
  body: BlogBodyBlock[]
  bodyText: string
  seoTitle?: string | null
  seoDescription?: string | null
}

export interface BlogListing {
  posts: BlogPostSummary[]
  categories: BlogCategory[]
  total: number
  page: number
  pageSize: number
  hasNextPage: boolean
}
