import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
})

export const uploadDocument = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res.data
}

export const buildGraph = async (text) => {
  const res = await api.post('/build-graph', { text })
  return res.data
}

export const queryGraph = async (query, conversationId = 'default') => {
  const res = await api.post('/query', { query, conversation_id: conversationId })
  return res.data
}

export const getGraphData = async () => {
  const res = await api.get('/graph-data')
  return res.data
}

export const getHealth = async () => {
  const res = await axios.get('/health')
  return res.data
}

export const clearGraph = async () => {
  const res = await api.delete('/graph')
  return res.data
}