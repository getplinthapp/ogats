import { networkInterfaces } from 'node:os'
const interfaces = networkInterfaces()
const ip = [
  ...(interfaces.en0 || []),
  ...Object.values(interfaces).flat(),
].find((n) => n.family === 'IPv4' && !n.internal)?.address
export default {
  define: { __LAN_IP__: JSON.stringify(ip || '') },
  plugins: [
    {
      name: 'local-room-signaling',
      configureServer({ ws }) {
        const clients = new Map()
        ws.on('orbit:signal', (msg, client) => {
          if (!/^[A-Z0-9]{6}$/.test(msg?.code) || !/^\d+-\d+$/.test(msg.from))
            return
          if (!clients.has(client)) {
            client.socket.once('close', () => clients.delete(client))
            clients.set(client, new Map())
          }
          const subscriptions = clients.get(client)
          if (msg.leave) {
            subscriptions.delete(msg.code)
            return
          }
          subscriptions.set(msg.code, msg.from)
          for (const [other, p] of clients)
            if (
              other !== client &&
              p.has(msg.code) &&
              (!msg.to || msg.to === p.get(msg.code))
            )
              other.send('orbit:signal', msg)
        })
      },
    },
  ],
}
