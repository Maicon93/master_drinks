import type { GalleryPhoto } from '#shared/types/content'
import { sampleLikes } from '~/utils/sampleLikes'

const STORAGE_KEY = 'liked-photos'

// Storage can be blocked or hold anything, and a like is never worth an error.
function readLikedPhotos(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []
  }
  catch {
    return []
  }
}

function saveLikedPhotos(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
  }
  catch {
    // The like still counts until the page is closed.
  }
}

/**
 * Likes of the gallery photos, shared by the mosaic and the lightbox.
 * Only this file knows where they are kept, so an API can replace the browser storage later.
 */
export function usePhotoLikes() {
  const likedPhotos = useState<string[]>('liked-photos', () => [])

  /** Must run after hydration, because the server does not know what the visitor liked. */
  function loadLikes() {
    likedPhotos.value = readLikedPhotos()
  }

  function isLiked(photo: GalleryPhoto) {
    return likedPhotos.value.includes(photo.image.id)
  }

  function countLikes(photo: GalleryPhoto) {
    const savedLikes = import.meta.dev ? sampleLikes[photo.image.id] ?? 0 : 0
    return savedLikes + (isLiked(photo) ? 1 : 0)
  }

  function toggleLike(photo: GalleryPhoto) {
    likedPhotos.value = isLiked(photo)
      ? likedPhotos.value.filter(id => id !== photo.image.id)
      : [...likedPhotos.value, photo.image.id]
    saveLikedPhotos(likedPhotos.value)
  }

  return { loadLikes, isLiked, countLikes, toggleLike }
}
