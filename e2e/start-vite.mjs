import { createServer } from 'vite'

export default async function startVite(config) {
  const endpoint = new URL(config.projects[0].use.baseURL)
  const server = await createServer({
    server: { host: endpoint.hostname, port: Number(endpoint.port), strictPort: true },
  })
  try {
    await server.listen()
    return () => server.close()
  } catch (error) {
    await server.close()
    throw error
  }
}
