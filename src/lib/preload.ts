/**
 * Loads and decodes images before they're needed, so a reveal never shows a half-loaded card.
 * Retries a couple of times with a short backoff, and gives up on a single image after a timeout
 * rather than hanging the whole pack. The browser's own HTTP cache keeps the files afterwards
 * (the image host marks them immutable), so no extra caching layer is needed.
 */
export interface PreloadResult {
  failed: string[]
}

function loadOnce(url: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const timer = setTimeout(() => {
      img.src = ''
      reject(new Error('timeout'))
    }, timeoutMs)
    img.onload = () => {
      clearTimeout(timer)
      img.decode().then(() => resolve(), () => resolve())
    }
    img.onerror = () => {
      clearTimeout(timer)
      reject(new Error('error'))
    }
    img.src = url
  })
}

export async function preloadImage(url: string, retries = 2, timeoutMs = 12000): Promise<boolean> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      await loadOnce(url, timeoutMs)
      return true
    } catch {
      if (attempt < retries) await new Promise((r) => setTimeout(r, 400 * (attempt + 1)))
    }
  }
  return false
}

export async function preloadImages(urls: string[], onProgress?: (done: number, total: number) => void): Promise<PreloadResult> {
  let done = 0
  const failed: string[] = []
  await Promise.all(
    urls.map(async (u) => {
      if (!(await preloadImage(u))) failed.push(u)
      onProgress?.(++done, urls.length)
    }),
  )
  return { failed }
}
