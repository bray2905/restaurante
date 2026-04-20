const API_BASE = '../php/'

export async function apiFetch(endpoint, options = {}) {
  const url = API_BASE + endpoint
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      const text = await response.text()
      console.error('[apiFetch] response is not JSON:', text)
      throw new Error('El servidor devolvió HTML en lugar de JSON. Revisa los errores de PHP.')
    }

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || `Error ${response.status}`)
    }

    return data
  } catch (error) {
    console.error(`[apiFetch] Error calling ${endpoint}:`, error)
    throw error
  }
}
