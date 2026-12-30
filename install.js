export function setupInstall(show) {
  const button = document.querySelector('#install')
  const standalone = matchMedia('(display-mode: standalone)')
  let promptEvent,
    installed = false
  const refresh = () => {
    button.hidden =
      installed || standalone.matches || navigator.standalone === true
  }
  standalone.addEventListener('change', refresh)
  refresh()
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    promptEvent = e
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    promptEvent = null
    refresh()
  })
  button.onclick = async () => {
    if (promptEvent) {
      const event = promptEvent
      promptEvent = null
      try {
        await event.prompt()
        return
      } catch {}
    }
    const apple =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const instructions = apple
      ? 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
      : /Android/.test(navigator.userAgent)
        ? 'Open the browser menu ⋮ and choose Add to Home screen or Install app. Confirm Install.'
        : 'Use the install icon in the address bar or the Install option in your browser menu. In Safari on Mac, choose File → Add to Dock.'
    show(
      '<h2>Install Ogats!</h2><p>' +
        instructions +
        '</p><p>Practice works offline once the game has downloaded. Play Now and friend rooms need a connection.</p>',
    )
  }
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .catch((err) => console.warn('Offline setup failed', err))
  }
}
