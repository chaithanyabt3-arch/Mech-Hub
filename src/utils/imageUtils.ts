/**
 * Resizes and compresses an uploaded/pasted image File into a data URL
 * so multiple images can fit comfortably in browser localStorage.
 */
export function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'))
      return
    }

    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      // Keep tiny SVGs/GIFs or small files as-is
      if (file.type === 'image/svg+xml' || file.type === 'image/gif' || file.size < 80 * 1024) {
        resolve(dataUrl)
        return
      }

      const img = new Image()
      img.onerror = () => reject(new Error('Could not decode image.'))
      img.onload = () => {
        let { width, height } = img
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)

        // Use JPEG for opaque/large photos to save space, WebP where supported
        const targetType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
        let compressed = canvas.toDataURL(targetType, quality)
        if (!compressed.startsWith('data:image/')) {
          compressed = canvas.toDataURL('image/jpeg', quality)
        }
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl)
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}
