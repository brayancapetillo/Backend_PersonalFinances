import { z } from 'zod'

/** The browser reduces the photo before sending it: this is a readable receipt with room to spare. */
const MAX_LENGTH: number = 700000

/**
 * Schema to validate the photo of a receipt.
 */
export const receiptSchema = z.object({
  image: z.string({ required_error: 'image is required' })
    .max(MAX_LENGTH, 'image is too large')
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, 'image must be a jpeg, png or webp image')
})
