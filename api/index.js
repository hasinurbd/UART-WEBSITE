/* The only function on Vercel. vercel.json sends /api, /uploads and every page here. */
import { handle } from '../server/app.js'

export const GET = handle
export const HEAD = handle
export const POST = handle
export const PUT = handle
export const PATCH = handle
export const DELETE = handle
