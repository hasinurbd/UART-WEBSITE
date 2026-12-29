/** Works out how a video address should be played: 'youtube', 'file', 'link', or null when empty. */
export function parseVideo(url = '') {
  if (!url) return null
  if (/\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)) return { kind: 'file', url }
  const id = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(url)?.[1]
  return id ? { kind: 'youtube', id, url } : { kind: 'link', url }
}
