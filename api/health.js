export default function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return response.status(405).json({ error: 'method_not_allowed' })
  }
  response.setHeader('Cache-Control', 'no-store')
  return response.status(200).json({ service: 'wonderland-creator', status: 'ok' })
}
