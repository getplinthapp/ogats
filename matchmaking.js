import { connect } from './network.js'

// Announce openings, never gameplay, on the shared discovery topic. The player
// keeps their own match until the other host confirms a seat with a full map.
export function discover(id, local, hello, receive, accept) {
  const created = Date.now(),
    retries = new Map()
  let candidate,
    closed = false
  const pool = connect(
    'FIND03',
    id,
    (from, ad) => {
      const self = local()
      if (
        closed ||
        !self?.fresh ||
        candidate ||
        !ad.open ||
        !Number.isSafeInteger(ad.created) ||
        !/^[A-Z0-9]{6}$/.test(ad.code) ||
        ad.code === 'FIND03' ||
        ad.code === self.code ||
        (retries.get(ad.code) || 0) > Date.now()
      )
        return
      if (ad.created > created || (ad.created === created && from > id)) return
      let joined = false
      const link = connect(
        ad.code,
        id,
        (source, packet) => {
          if (closed) return
          if (joined) return receive(source, packet)
          if (
            source !== from ||
            !packet.state?.items ||
            !packet.roster?.[id] ||
            !packet.state.players?.some((p) => p.id === id)
          )
            return
          if (!local()?.fresh || candidate?.link !== link) return
          joined = true
          candidate = null
          accept(link, from, ad.code, packet)
        },
        () => {},
      )
      candidate = { link, code: ad.code, until: Date.now() + 8500 }
    },
    () => {},
  )
  const timer = setInterval(() => {
    const self = local()
    if (candidate) {
      if (!self?.fresh || Date.now() > candidate.until) {
        candidate.link.send({ leave: true })
        candidate.link.close()
        retries.set(candidate.code, Date.now() + 1000)
        candidate = null
      } else candidate.link.send(hello())
    }
    if (self?.open && !candidate)
      pool.send({ created, open: true, code: self.code })
  }, 350)
  return {
    close() {
      if (closed) return
      closed = true
      clearInterval(timer)
      candidate?.link.close()
      pool.close()
    },
  }
}
