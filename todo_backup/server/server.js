require('dotenv').config({ path: require('path').join(__dirname, '.env') })
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const crypto = require('crypto')
const Task = require('./models/Task')

const app = express()
const PORT = Number(process.env.PORT) || 5000
app.disable('x-powered-by')
app.use(cors())
app.use(express.json({ limit: '25kb' }))

const AUTH_TOKEN_TTL = 12 * 60 * 60
function configuredAuth() {
  return Boolean(process.env.TODO_LOGIN_EMAIL && process.env.TODO_LOGIN_PASSWORD && process.env.TODO_AUTH_SECRET)
}
function signToken(email) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + AUTH_TOKEN_TTL })).toString('base64url')
  const signature = crypto.createHmac('sha256', process.env.TODO_AUTH_SECRET).update(payload).digest('base64url')
  return `${payload}.${signature}`
}
function authenticated(req, res, next) {
  if (!configuredAuth()) return res.status(503).json({ message: 'Sign-in is not configured. Set TODO_LOGIN_EMAIL, TODO_LOGIN_PASSWORD, and TODO_AUTH_SECRET in todo/server/.env.' })
  const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '')
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return res.status(401).json({ message: 'Please sign in to continue.' })
  const expected = crypto.createHmac('sha256', process.env.TODO_AUTH_SECRET).update(payload).digest()
  let received
  try { received = Buffer.from(signature, 'base64url') } catch { return res.status(401).json({ message: 'Your session has expired. Please sign in again.' }) }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' })
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (!session.email || session.exp <= Date.now() / 1000) return res.status(401).json({ message: 'Your session has expired. Please sign in again.' })
    req.user = { email: session.email }
    next()
  } catch { return res.status(401).json({ message: 'Your session is invalid. Please sign in again.' }) }
}

app.get('/api/auth/status', (_req, res) => res.json({ configured: configuredAuth() }))
app.post('/api/auth/login', (req, res) => {
  if (!configuredAuth()) return res.status(503).json({ message: 'Sign-in is not configured. Set TODO_LOGIN_EMAIL, TODO_LOGIN_PASSWORD, and TODO_AUTH_SECRET in todo/server/.env.' })
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body.password === 'string' ? req.body.password : ''
  const expectedEmail = process.env.TODO_LOGIN_EMAIL.trim().toLowerCase()
  const emailMatches = email === expectedEmail
  const provided = Buffer.from(password)
  const expected = Buffer.from(process.env.TODO_LOGIN_PASSWORD)
  const passwordMatches = provided.length === expected.length && crypto.timingSafeEqual(provided, expected)
  if (!emailMatches || !passwordMatches) return res.status(401).json({ message: 'The email or password is incorrect.' })
  res.json({ token: signToken(expectedEmail), user: { email: expectedEmail } })
})
app.get('/api/auth/me', authenticated, (req, res) => res.json({ user: req.user }))

app.get('/api/health', (_req, res) => res.json({ database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))
app.use('/api/tasks', authenticated)
app.get('/api/tasks', async (_req, res, next) => {
  try { res.json({ tasks: await Task.find().sort({ createdAt: -1 }) }) } catch (error) { next(error) }
})
app.post('/api/tasks', async (req, res, next) => {
  try {
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : ''
    if (!title) return res.status(400).json({ message: 'A task title is required.' })
    const task = await Task.create({
      title,
      description: typeof req.body.description === 'string' ? req.body.description : '',
      dueAt: typeof req.body.dueAt === 'string' ? req.body.dueAt : '',
      priority: ['High', 'Medium', 'Low'].includes(req.body.priority) ? req.body.priority : 'Medium',
      completed: Boolean(req.body.completed),
      completedAt: req.body.completedAt || null,
    })
    res.status(201).json({ task })
  } catch (error) { next(error) }
})
app.patch('/api/tasks/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' })
    const allowed = ['title', 'description', 'dueAt', 'priority', 'completed', 'completedAt']
    const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)))
    if (typeof changes.title === 'string') changes.title = changes.title.trim()
    if (changes.priority && !['High', 'Medium', 'Low'].includes(changes.priority)) return res.status(400).json({ message: 'Invalid priority.' })
    if (!Object.keys(changes).length) return res.status(400).json({ message: 'Provide fields to update.' })
    if (!changes.title && Object.hasOwn(changes, 'title')) return res.status(400).json({ message: 'A task title cannot be empty.' })
    const task = await Task.findByIdAndUpdate(req.params.id, { $set: changes }, { new: true, runValidators: true })
    if (!task) return res.status(404).json({ message: 'Task not found.' })
    res.json({ task })
  } catch (error) { next(error) }
})
app.delete('/api/tasks/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' })
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) return res.status(404).json({ message: 'Task not found.' })
    res.json({ success: true })
  } catch (error) { next(error) }
})
app.post('/api/tasks/mark-all-done', async (_req, res, next) => {
  try {
    const completedAt = new Date()
    await Task.updateMany({ completed: false }, { $set: { completed: true, completedAt, updatedAt: completedAt } })
    res.json({ tasks: await Task.find().sort({ createdAt: -1 }) })
  } catch (error) { next(error) }
})
app.delete('/api/tasks/completed', async (_req, res, next) => {
  try {
    const result = await Task.deleteMany({ completed: true })
    res.json({ success: true, deletedCount: result.deletedCount })
  } catch (error) { next(error) }
})
app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(500).json({ message: 'Server error. Check the API and database connection.' })
})

async function start() {
  const uri = (process.env.MONGODB_URI || '').trim()
  if (!uri) throw new Error('MONGODB_URI is missing. Copy server/.env.example to server/.env and configure MongoDB.')
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  app.listen(PORT, () => console.log(`Todo API listening at http://localhost:${PORT}`))
}

if (require.main === module) start().catch((error) => { console.error(error.message); process.exit(1) })
module.exports = app

