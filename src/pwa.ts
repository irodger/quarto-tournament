import { writable } from 'svelte/store'

export const updateAvailable = writable(false)

let registration: ServiceWorkerRegistration | undefined
let reloadAfterActivation = false

export async function registerPwa(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  try {
    const appScope = new URL('.', document.baseURI)
    registration = await navigator.serviceWorker.register(new URL('sw.js', appScope), {
      scope: appScope.href,
      updateViaCache: 'none',
    })

    const revealUpdate = () => {
      if (registration?.waiting && navigator.serviceWorker.controller) updateAvailable.set(true)
    }

    revealUpdate()
    registration.addEventListener('updatefound', () => {
      const installing = registration?.installing
      installing?.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) revealUpdate()
      })
    })

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reloadAfterActivation) return
      reloadAfterActivation = false
      window.location.reload()
    })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void registration?.update().catch(() => undefined)
    })
  } catch {
    // Installation is optional; the game remains available as a normal website.
  }
}

export function applyPwaUpdate(): void {
  const waiting = registration?.waiting
  if (!waiting) return
  reloadAfterActivation = true
  waiting.postMessage({ type: 'SKIP_WAITING' })
}
