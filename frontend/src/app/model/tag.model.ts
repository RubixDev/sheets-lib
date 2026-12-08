import * as z from 'zod'

export const TAG_CATEGORIES = ['LearnStatus', 'Book', 'Media'] as const
export const TagCategory = z.enum(TAG_CATEGORIES)
export type TagCategory = z.infer<typeof TagCategory>

export const Tag = z.object({
  category: TagCategory,
  name: z.string(),
  color: z.tuple([z.int().min(0).max(255), z.int().min(0).max(255), z.int().min(0).max(255)]),
  sort: z.int().nonnegative(),
})
export type Tag = z.infer<typeof Tag>

export const TagMap = z.record(z.string(), Tag)
export type TagMap = z.infer<typeof TagMap>

export const TAG_ICONS: Record<TagCategory, string> = {
  LearnStatus: 'school',
  Book: 'menu_book',
  Media: 'movie',
}
