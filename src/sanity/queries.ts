import { defineQuery } from 'groq'

export const BLOG_TOPICS_QUERY = defineQuery(`{
  "categories": *[_type == "category" && defined(slug.current)] | order(name asc)[0...100] {
    "id": _id, name, "slug": slug.current
  },
  "categoryIds": *[_type == "category" && slug.current == $category]._id
}`)

export const BLOG_POSTS_QUERY = defineQuery(`{
  "posts": *[_type == "post" && defined(slug.current) && defined(publishedAt)
    && ($category == "" || references($categoryIds))
    && ($search == "" || title match $search || excerpt match $search)]
    | order(publishedAt desc, _id asc)[$start...$end] {
      "id": _id, title, "slug": slug.current, excerpt, publishedAt,
      "updatedAt": _updatedAt, readingTime, "coverImageAlt": coverImage.alt,
      coverImage { ..., "asset": asset->{_id, url, metadata { dimensions { width, height } }} },
      "author": author->{name, picture { ..., "asset": asset->{_id, url, metadata { dimensions { width, height } }} }},
      "categories": categories[]->{"id": _id, name, "slug": slug.current}
    },
  "total": count(*[_type == "post" && defined(slug.current) && defined(publishedAt)
    && ($category == "" || references($categoryIds))
    && ($search == "" || title match $search || excerpt match $search)])
}`)

export const BLOG_POST_QUERY = defineQuery(`*[_type == "post" && slug.current == $slug][0] {
  "id": _id, title, "slug": slug.current, excerpt, publishedAt,
  "updatedAt": _updatedAt, readingTime, "coverImageAlt": coverImage.alt,
  coverImage { ..., "asset": asset->{_id, url, metadata { dimensions { width, height } }} },
  "author": author->{name, bio, picture { ..., "asset": asset->{_id, url, metadata { dimensions { width, height } }} }},
  "categories": categories[]->{"id": _id, name, "slug": slug.current},
  body, "bodyText": pt::text(body), seoTitle, seoDescription
}`)
