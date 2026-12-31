/* Makes text smaller on its way to the browser. Vercel does this by itself; other hosts need it from us. */
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'

/** 'br', 'gzip' or '' for something of this type and size, going to a browser that accepts `accepts`. */
export function readable(type = '', size = 0, accepts = '') {
  if (size < 1000 || !/^text\/|json|xml|svg/.test(type)) return ''
  return /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : ''
}

/** `once`: the result is kept, so it may take longer to get it smaller. */
export const pack = (bytes, how, once = false) => (how === 'br'
  ? promisify(brotliCompress)(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: once ? 11 : 4 } })
  : promisify(gzip)(bytes))
