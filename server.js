import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const app = express()
const port = process.env.PORT || 3001
const dataFile = path.join(process.cwd(), 'data', 'tcm.json')
const sessionDuration = 24 * 60 * 60 * 1000

app.use(cors())
app.use(express.json())

function passwordHash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

const demoSalt = 'dis-tcm-demo-salt'

const seed = {
  customers: [
    { id: 'CUS-001', name: 'Amina Mwangi', segment: 'Student / Scholar', email: 'amina@example.com', phone: '+254 712 555 101', stage: 'Active', owner: 'Sarah Kimani', status: 'Active' },
    { id: 'CUS-002', name: 'Safaricom Foundation', segment: 'Donor / Funder', email: 'partnerships@safaricom.co.ke', phone: '+254 722 000 200', stage: 'Lead', owner: 'David Otieno', status: 'Active' },
    { id: 'CUS-003', name: 'Nairobi Tech Hub', segment: 'Corporate / Industry', email: 'hello@nairobitechhub.co.ke', phone: '+254 700 111 333', stage: 'At risk', owner: 'Grace Wanjiru', status: 'Active' },
    { id: 'CUS-004', name: 'Dr. James Njoroge', segment: 'Mentor / Faculty', email: 'j.njoroge@example.com', phone: '+254 733 444 555', stage: 'Active', owner: 'Sarah Kimani', status: 'Active' },
  ],
  tasks: [
    { id: 'TSK-101', title: 'Send admission document checklist', customerId: 'CUS-001', customerName: 'Amina Mwangi', owner: 'Sarah Kimani', status: 'To do', priority: 'High', dueDate: '2026-12-10', escalationLevel: 1 },
    { id: 'TSK-102', title: 'Prepare partnership proposal', customerId: 'CUS-002', customerName: 'Safaricom Foundation', owner: 'David Otieno', status: 'In progress', priority: 'Critical', dueDate: '2026-12-12', escalationLevel: 0 },
    { id: 'TSK-103', title: 'Confirm apprenticeship placement', customerId: 'CUS-003', customerName: 'Nairobi Tech Hub', owner: 'Grace Wanjiru', status: 'Blocked', priority: 'High', dueDate: '2026-12-07', escalationLevel: 2 },
    { id: 'TSK-104', title: 'Schedule curriculum review', customerId: 'CUS-004', customerName: 'Dr. James Njoroge', owner: 'Sarah Kimani', status: 'Done', priority: 'Medium', dueDate: '2026-12-08', escalationLevel: 0 },
  ],
  messages: [],
  users: [
    {
      id: 'USR-001',
      name: 'Sarah Kimani',
      email: 'admin@dis.co.ke',
      role: 'Department Manager',
      passwordSalt: demoSalt,
      passwordHash: passwordHash('Admin123!', demoSalt),
    },
  ],
  sessions: [],
}

function readData() {
  if (!fs.existsSync(dataFile)) {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true })
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2))
  }
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  let changed = false
  if (!data.users) {
    data.users = seed.users
    changed = true
  }
  if (!data.sessions) {
    data.sessions = []
    changed = true
  }
  if (!data.messages) {
    data.messages = []
    changed = true
  }
  if (changed) writeData(data)
  return data
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2))
}

function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Authentication required.' })

  const data = readData()
  const session = data.sessions.find((item) => item.token === token)
  if (!session || session.expiresAt < Date.now()) {
    return res.status(401).json({ error: 'Your session has expired.' })
  }
  const user = data.users.find((item) => item.id === session.userId)
  if (!user) return res.status(401).json({ error: 'User account not found.' })

  req.user = { id: user.id, name: user.name, email: user.email, role: user.role }
  next()
}

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const data = readData()
  const user = data.users.find((item) => item.email.toLowerCase() === email)
  if (!user || passwordHash(password, user.passwordSalt) !== user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password.' })
  }

  const token = crypto.randomBytes(32).toString('hex')
  data.sessions.push({ token, userId: user.id, expiresAt: Date.now() + sessionDuration })
  data.sessions = data.sessions.filter((session) => session.expiresAt > Date.now())
  writeData(data)
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  })
})

app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: req.user }))

app.post('/api/auth/logout', authenticate, (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  const data = readData()
  data.sessions = data.sessions.filter((session) => session.token !== token)
  writeData(data)
  res.status(204).end()
})

app.get('/api/dashboard', authenticate, (_, res) => {
  const data = readData()
  const open = data.tasks.filter((task) => task.status !== 'Done')
  res.json({
    openTasks: open.length,
    overdueTasks: open.filter((task) => task.dueDate && task.dueDate < '2026-12-09').length,
    escalatedTasks: open.filter((task) => task.escalationLevel > 0).length,
    customers: data.customers.length,
    recentTasks: data.tasks.slice(-5).reverse(),
  })
})

app.get('/api/customers', authenticate, (req, res) => {
  const data = readData()
  const search = (req.query.search || '').toLowerCase()
  const segment = req.query.segment
  const customers = data.customers.filter((customer) => (
    (!search || `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search)) &&
    (!segment || customer.segment === segment)
  ))
  res.json(customers)
})

app.post('/api/customers', authenticate, (req, res) => {
  const data = readData()
  const existing = data.customers.find((customer) =>
    customer.email?.toLowerCase() === req.body.email?.toLowerCase() ||
    customer.phone === req.body.phone
  )
  if (existing) return res.status(409).json({ error: 'A customer with this email or phone already exists.' })
  const customer = {
    id: `CUS-${String(data.customers.length + 1).padStart(3, '0')}`,
    name: req.body.name,
    segment: req.body.segment,
    email: req.body.email,
    phone: req.body.phone,
    stage: req.body.stage || 'Lead',
    owner: req.body.owner || 'Unassigned',
    status: 'Active',
  }
  data.customers.push(customer)
  writeData(data)
  res.status(201).json(customer)
})

app.get('/api/tasks', authenticate, (_, res) => res.json(readData().tasks))

app.post('/api/tasks', authenticate, (req, res) => {
  const data = readData()
  const customer = data.customers.find((item) => item.id === req.body.customerId)
  const task = {
    id: `TSK-${String(Date.now()).slice(-6)}`,
    title: req.body.title,
    customerId: req.body.customerId,
    customerName: customer?.name || 'No customer',
    owner: req.body.owner,
    status: req.body.status || 'To do',
    priority: req.body.priority || 'Medium',
    dueDate: req.body.dueDate,
    escalationLevel: 0,
  }
  data.tasks.push(task)
  writeData(data)
  res.status(201).json(task)
})

app.patch('/api/tasks/:id', authenticate, (req, res) => {
  const data = readData()
  const index = data.tasks.findIndex((task) => task.id === req.params.id)
  if (index === -1) return res.status(404).json({ error: 'Task not found.' })
  data.tasks[index] = { ...data.tasks[index], ...req.body }
  writeData(data)
  res.json(data.tasks[index])
})

app.listen(port, () => console.log(`TCM API listening on http://localhost:${port}`))
