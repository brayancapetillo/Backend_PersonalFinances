import { z } from 'zod'

/**
 * Only real picture formats: an SVG can carry scripts. The size stays under the
 * 100 KB express accepts in a body; the client sends it already reduced.
 */
export const updatePhotoSchema = z.object({
  photo: z.string({ required_error: 'photo is required' })
    .max(95000, 'photo is too large')
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'photo must be a jpeg, png or webp image')
    .nullable()
})
