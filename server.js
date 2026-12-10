import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const app = express()
const port = process.env.PORT || 3001
const dataFile = path.join(process.cwd(), 'data', 'tcm.json')
const backupDirectory = path.join(process.cwd(), 'data', 'backups')
const sessionDuration = 24 * 60 * 60 * 1000
const demoSalt = 'dis-tcm-demo-salt'

app.use(cors())
app.use(express.json())

function passwordHash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

const seed = {
  customers: [
    { id: 'CUS-001', name: 'Amina Mwangi', segment: 'Student / Scholar', email: 'amina@example.com', phone: '+254 712 555 101', stage: 'Active', owner: 'Sarah Kimani', status: 'Active', consent: { email: true, sms: true, whatsapp: true, updatedAt: '2026-12-01T08:00:00.000Z' } },
    { id: 'CUS-002', name: 'Safaricom Foundation', segment: 'Donor / Funder', email: 'partnerships@safaricom.co.ke', phone: '+254 722 000 200', stage: 'Lead', owner: 'David Otieno', status: 'Active', consent: { email: true, sms: false, whatsapp: false, updatedAt: '2026-12-01T08:00:00.000Z' } },
    { id: 'CUS-003', name: 'Nairobi Tech Hub', segment: 'Corporate / Industry', email: 'hello@nairobitechhub.co.ke', phone: '+254 700 111 333', stage: 'At risk', owner: 'Grace Wanjiru', status: 'Active', consent: { email: true, sms: true, whatsapp: true, updatedAt: '2026-12-01T08:00:00.000Z' } },
    { id: 'CUS-004', name: 'Dr. James Njoroge', segment: 'Mentor / Faculty', email: 'j.njoroge@example.com', phone: '+254 733 444 555', stage: 'Active', owner: 'Sarah Kimani', status: 'Active', consent: { email: true, sms: false, whatsapp: false, updatedAt: '2026-12-01T08:00:00.000Z' } },
  ],
  tasks: [
    { id: 'TSK-101', title: 'Send admission document checklist', customerId: 'CUS-001', customerName: 'Amina Mwangi', owner: 'Sarah Kimani', status: 'To do', priority: 'High', dueDate: '2026-12-10', escalationLevel: 1, createdAt: '2026-12-09T08:00:00.000Z', statusHistory: [{ status: 'To do', at: '2026-12-09T08:00:00.000Z', actor: 'Sarah Kimani' }] },
    { id: 'TSK-102', title: 'Prepare partnership proposal', customerId: 'CUS-002', customerName: 'Safaricom Foundation', owner: 'David Otieno', status: 'In progress', priority: 'Critical', dueDate: '2026-12-12', escalationLevel: 0, createdAt: '2026-12-09T09:00:00.000Z', statusHistory: [{ status: 'To do', at: '2026-12-09T09:00:00.000Z', actor: 'Sarah Kimani' }, { status: 'In progress', at: '2026-12-09T10:00:00.000Z', actor: 'David Otieno' }] },
    { id: 'TSK-103', title: 'Confirm apprenticeship placement', customerId: 'CUS-003', customerName: 'Nairobi Tech Hub', owner: 'Grace Wanjiru', status: 'Blocked', priority: 'High', dueDate: '2026-12-07', escalationLevel: 2, blockedReason: 'Awaiting host organisation confirmation', createdAt: '2026-12-05T08:00:00.000Z', statusHistory: [{ status: 'To do', at: '2026-12-05T08:00:00.000Z', actor: 'Sarah Kimani' }, { status: 'Blocked', at: '2026-12-06T10:00:00.000Z', actor: 'Grace Wanjiru', reason: 'Awaiting host organisation confirmation' }] },
    { id: 'TSK-104', title: 'Schedule curriculum review', customerId: 'CUS-004', customerName: 'Dr. James Njoroge', owner: 'Sarah Kimani', status: 'Done', priority: 'Medium', dueDate: '2026-12-08', escalationLevel: 0, createdAt: '2026-12-05T08:00:00.000Z', completedAt: '2026-12-08T12:00:00.000Z', statusHistory: [{ status: 'To do', at: '2026-12-05T08:00:00.000Z', actor: 'Sarah Kimani' }, { status: 'Done', at: '2026-12-08T12:00:00.000Z', actor: 'Sarah Kimani' }] },
  ],
  messages: [],
  notifications: [],
  audit: [],
  settings: {
    escalation: { level1Days: 0, level2Days: 2, level3Days: 5 },
    reminderHourNairobi: 7,
  },
  users: [
    { id: 'USR-001', name: 'Sarah Kimani', email: 'admin@dis.co.ke', role: 'Department Manager', passwordSalt: demoSalt, passwordHash: passwordHash('Admin123!', demoSalt) },
    { id: 'USR-002', name: 'David Otieno', email: 'staff@dis.co.ke', role: 'Staff Officer', passwordSalt: demoSalt, passwordHash: passwordHash('Admin123!', demoSalt) },
    { id: 'USR-003', name: 'Grace Wanjiru', email: 'executive@dis.co.ke', role: 'Executive', passwordSalt: demoSalt, passwordHash: passwordHash('Admin123!', demoSalt) },
    { id: 'USR-004', name: 'Admin User', email: 'system@dis.co.ke', role: 'Administrator', passwordSalt: demoSalt, passwordHash: passwordHash('Admin123!', demoSalt) },
    { id: 'USR-005', name: 'Compliance Auditor', email: 'auditor@dis.co.ke', role: 'Auditor', passwordSalt: demoSalt, passwordHash: passwordHash('Admin123!', demoSalt) },
  ],
  sessions: [],
}

function writeData(data) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true })
  const temporaryFile = `${dataFile}.tmp`
  fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2))
  fs.renameSync(temporaryFile, dataFile)
}

function readData() {
  if (!fs.existsSync(dataFile)) {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true })
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2))
  }
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  let changed = false
  for (const key of ['users', 'sessions', 'messages', 'notifications', 'audit', 'settings']) {
    if (!data[key]) {
      data[key] = seed[key]
      changed = true
    }
  }
  for (const seedUser of seed.users) {
    if (!data.users.find((user) => user.id === seedUser.id)) {
      data.users.push(seedUser)
      changed = true
    }
  }
  if (!data.settings.escalation) {
    data.settings.escalation = seed.settings.escalation
    changed = true
  }
  for (const customer of data.customers || []) {
    if (!customer.consent) {
      const seedCustomer = seed.customers.find((item) => item.id === customer.id)
      customer.consent = seedCustomer?.consent || { email: false, sms: false, whatsapp: false, updatedAt: nowIso() }
      changed = true
    }
  }
  if (changed) writeData(data)
  return data
}

function nowIso() {
  return new Date().toISOString()
}

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '')
}

function addAudit(data, actor, action, entityType, entityId, details) {
  data.audit.push({
    id: `AUD-${String(Date.now()).slice(-8)}-${data.audit.length + 1}`,
    timestamp: nowIso(),
    actor: actor?.name || 'System',
    actorRole: actor?.role || 'System',
    action,
    entityType,
    entityId,
    details,
  })
}

function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ error: 'Authentication required.' })
  const data = readData()
  const session = data.sessions.find((item) => item.token === token)
  if (!session || session.expiresAt < Date.now()) return res.status(401).json({ error: 'Your session has expired.' })
  const user = data.users.find((item) => item.id === session.userId)
  if (!user) return res.status(401).json({ error: 'User account not found.' })
  req.user = { id: user.id, name: user.name, email: user.email, role: user.role }
  next()
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'This action is not authorised for your role.' })
    next()
  }
}

function canChangeTaskStatus(role) {
  return ['Staff Officer', 'Department Manager', 'Executive', 'Administrator'].includes(role)
}

function daysOverdue(dueDate) {
  if (!dueDate) return -1
  const due = new Date(`${dueDate}T23:59:59.999Z`)
  return Math.max(0, Math.floor((Date.now() - due.getTime()) / 86400000))
}

function escalationLevelForTask(task, settings) {
  if (!task.dueDate || task.status === 'Done') return 0
  if (task.dueDate < todayIso()) {
    const overdue = daysOverdue(task.dueDate)
    if (overdue >= settings.level3Days) return 3
    if (overdue >= settings.level2Days) return 2
    return 1
  }
  return 0
}

function runEscalationCheck() {
  const data = readData()
  let changed = false
  for (const task of data.tasks) {
    if (task.status === 'Done') continue
    const level = escalationLevelForTask(task, data.settings.escalation)
    if (level > (task.escalationLevel || 0)) {
      task.escalationLevel = level
      task.escalationHistory = task.escalationHistory || []
      task.escalationHistory.push({ level, at: nowIso(), actor: 'System' })
      data.notifications.push({
        id: `NOT-${String(Date.now()).slice(-8)}-${data.notifications.length + 1}`,
        type: 'Escalation',
        taskId: task.id,
        level,
        recipient: level === 1 ? 'Department Manager' : 'Executive',
        message: `${task.title} escalated to Level ${level}`,
        createdAt: nowIso(),
        read: false,
      })
      addAudit(data, { name: 'System', role: 'System' }, 'Task escalated', 'Task', task.id, `Escalation level changed to ${level}`)
      changed = true
    }
  }
  if (changed) writeData(data)
  return changed
}

function dispatchQueuedMessages() {
  const data = readData()
  let changed = false
  for (const message of data.messages) {
    if (message.status !== 'Queued') continue
    message.status = 'Sent'
    message.deliveryStatus = 'Delivered'
    message.sentAt = nowIso()
    addAudit(data, { name: 'System', role: 'System' }, 'Message dispatched', 'Message', message.id, `${message.channel} message delivered`)
    changed = true
  }
  if (changed) writeData(data)
}

function backupDatabase() {
  const data = readData()
  const date = todayIso()
  if (data.lastBackupDate === date) return
  fs.mkdirSync(backupDirectory, { recursive: true })
  fs.writeFileSync(path.join(backupDirectory, `tcm-${date}.json`), JSON.stringify(data, null, 2))
  data.lastBackupDate = date
  addAudit(data, { name: 'System', role: 'System' }, 'Database backup created', 'System', 'backup', `Backup stored for ${date}`)
  writeData(data)
}

function sendMorningReminders() {
  const data = readData()
  const nairobiHour = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date()))
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date())
  if (nairobiHour !== data.settings.reminderHourNairobi || data.lastReminderDate === date) return
  const dueSoon = data.tasks.filter((task) => task.status !== 'Done' && task.dueDate && task.dueDate >= date && task.dueDate <= new Date(new Date(`${date}T00:00:00Z`).getTime() + 86400000 * 2).toISOString().slice(0, 10))
  const overdue = data.tasks.filter((task) => task.status !== 'Done' && task.dueDate && task.dueDate < date)
  for (const task of [...dueSoon, ...overdue]) {
    data.notifications.push({ id: `REM-${String(Date.now()).slice(-8)}-${data.notifications.length + 1}`, type: 'Reminder', taskId: task.id, recipient: task.owner, message: overdue.includes(task) ? `${task.title} is overdue` : `${task.title} is due soon`, createdAt: nowIso(), read: false })
  }
  data.lastReminderDate = date
  addAudit(data, { name: 'System', role: 'System' }, 'Morning reminders generated', 'System', 'reminders', `${dueSoon.length} due-soon and ${overdue.length} overdue tasks`)
  writeData(data)
}

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const data = readData()
  const user = data.users.find((item) => item.email.toLowerCase() === email)
  if (!user || passwordHash(password, user.passwordSalt) !== user.passwordHash) return res.status(401).json({ error: 'Invalid email or password.' })
  const token = crypto.randomBytes(32).toString('hex')
  data.sessions.push({ token, userId: user.id, expiresAt: Date.now() + sessionDuration })
  data.sessions = data.sessions.filter((session) => session.expiresAt > Date.now())
  writeData(data)
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } })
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
  const workload = {}
  for (const task of open) workload[task.owner] = (workload[task.owner] || 0) + 1
  const segments = {}
  for (const customer of data.customers) segments[customer.segment] = (segments[customer.segment] || 0) + 1
  res.json({
    openTasks: open.length,
    overdueTasks: open.filter((task) => task.dueDate && task.dueDate < todayIso()).length,
    escalatedTasks: open.filter((task) => task.escalationLevel > 0).length,
    customers: data.customers.length,
    workload,
    segments,
    recentTasks: data.tasks.slice(-5).reverse(),
  })
})

app.get('/api/customers', authenticate, (req, res) => {
  const data = readData()
  const search = String(req.query.search || '').toLowerCase()
  const segment = req.query.segment
  res.json(data.customers.filter((customer) => (
    (!search || `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search)) &&
    (!segment || customer.segment === segment)
  )))
})

app.post('/api/customers', authenticate, (req, res) => {
  const data = readData()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = normalizePhone(req.body.phone)
  const existing = data.customers.find((customer) =>
    customer.email?.toLowerCase() === email || normalizePhone(customer.phone) === phone
  )
  if (existing) return res.status(409).json({ error: 'A customer with this email or phone already exists.' })
  const customer = {
    id: `CUS-${String(data.customers.length + 1).padStart(3, '0')}`,
    name: String(req.body.name || '').trim(),
    segment: req.body.segment,
    email,
    phone: String(req.body.phone || '').trim(),
    stage: req.body.stage || 'Lead',
    owner: req.body.owner || 'Unassigned',
    status: 'Active',
    consent: { email: req.body.emailConsent === 'true', sms: req.body.smsConsent === 'true', whatsapp: req.body.whatsappConsent === 'true', updatedAt: nowIso() },
  }
  data.customers.push(customer)
  addAudit(data, req.user, 'Customer created', 'Customer', customer.id, `Customer ${customer.name} recorded`)
  writeData(data)
  res.status(201).json(customer)
})

app.get('/api/customers/:id/profile', authenticate, (req, res) => {
  const data = readData()
  const customer = data.customers.find((item) => item.id === req.params.id)
  if (!customer) return res.status(404).json({ error: 'Customer not found.' })
  res.json({
    customer,
    tasks: data.tasks.filter((task) => task.customerId === customer.id),
    messages: data.messages.filter((message) => message.customerId === customer.id),
    audit: data.audit.filter((entry) => entry.entityId === customer.id),
  })
})

app.get('/api/tasks', authenticate, (_, res) => res.json(readData().tasks))

app.post('/api/tasks', authenticate, (req, res) => {
  const data = readData()
  const customer = data.customers.find((item) => item.id === req.body.customerId)
  if (!customer) return res.status(400).json({ error: 'A valid customer is required.' })
  const task = {
    id: `TSK-${String(Date.now()).slice(-6)}`,
    title: String(req.body.title || '').trim(),
    customerId: customer.id,
    customerName: customer.name,
    owner: req.body.owner || 'Unassigned',
    status: 'To do',
    priority: req.body.priority || 'Medium',
    dueDate: req.body.dueDate,
    escalationLevel: 0,
    createdAt: nowIso(),
    statusHistory: [{ status: 'To do', at: nowIso(), actor: req.user.name }],
  }
  data.tasks.push(task)
  data.notifications.push({ id: `NOT-${String(Date.now()).slice(-8)}-${data.notifications.length + 1}`, type: 'Task assigned', taskId: task.id, recipient: task.owner, message: `${task.title} was assigned to you`, createdAt: nowIso(), read: false })
  addAudit(data, req.user, 'Task created', 'Task', task.id, `Task created for ${customer.name}`)
  writeData(data)
  res.status(201).json(task)
})

app.patch('/api/tasks/:id', authenticate, (req, res) => {
  if (!canChangeTaskStatus(req.user.role)) return res.status(403).json({ error: 'Your role cannot change task status.' })
  const data = readData()
  const task = data.tasks.find((item) => item.id === req.params.id)
  if (!task) return res.status(404).json({ error: 'Task not found.' })
  const previousStatus = task.status
  const status = req.body.status
  if (status && status !== previousStatus) {
    if (status === 'Blocked' && !String(req.body.reason || '').trim()) return res.status(400).json({ error: 'A blocked reason is required.' })
    if (previousStatus === 'Done' && status !== 'To do') return res.status(400).json({ error: 'Completed tasks can only be reopened to To do.' })
    if (status === 'Done' && task.escalationLevel >= 3 && !String(req.body.incidentNote || '').trim()) return res.status(400).json({ error: 'An incident note is required before closing a Level 3 task.' })
    task.status = status
    task.statusHistory = task.statusHistory || []
    task.statusHistory.push({ status, at: nowIso(), actor: req.user.name, reason: req.body.reason || undefined })
    if (status === 'Blocked') task.blockedReason = req.body.reason
    if (status === 'Done') task.completedAt = nowIso()
    if (previousStatus === 'Done' && status === 'To do') {
      task.reopenedAt = nowIso()
      task.completedAt = null
    }
    addAudit(data, req.user, 'Task status changed', 'Task', task.id, `${previousStatus} -> ${status}${req.body.reason ? `: ${req.body.reason}` : ''}`)
  }
  if (req.body.owner && req.body.owner !== task.owner) {
    addAudit(data, req.user, 'Task reassigned', 'Task', task.id, `${task.owner} -> ${req.body.owner}`)
    task.owner = req.body.owner
  }
  if (req.body.priority) task.priority = req.body.priority
  if (req.body.dueDate) task.dueDate = req.body.dueDate
  if (req.body.note) {
    task.notes = task.notes || []
    task.notes.push({ note: req.body.note, at: nowIso(), actor: req.user.name })
    addAudit(data, req.user, 'Task note added', 'Task', task.id, req.body.note)
  }
  writeData(data)
  res.json(task)
})

app.post('/api/tasks/:id/escalate', authenticate, authorize('Department Manager', 'Executive', 'Administrator'), (req, res) => {
  const data = readData()
  const task = data.tasks.find((item) => item.id === req.params.id)
  if (!task || task.status === 'Done') return res.status(404).json({ error: 'Open task not found.' })
  const level = req.user.role === 'Department Manager' ? Math.max(1, task.escalationLevel || 0) : Math.min(3, Math.max(2, task.escalationLevel || 0))
  task.escalationLevel = level
  task.escalationHistory = task.escalationHistory || []
  task.escalationHistory.push({ level, at: nowIso(), actor: req.user.name })
  addAudit(data, req.user, 'Task manually escalated', 'Task', task.id, `Escalated to Level ${level}`)
  writeData(data)
  res.json(task)
})

app.post('/api/messages', authenticate, (req, res) => {
  const data = readData()
  const customer = data.customers.find((item) => item.id === req.body.customerId)
  if (!customer) return res.status(400).json({ error: 'A valid customer is required.' })
  const channel = req.body.channel
  const consentKey = channel === 'SMS' ? 'sms' : channel === 'WhatsApp' ? 'whatsapp' : 'email'
  if (!customer.consent?.[consentKey]) return res.status(403).json({ error: `Customer consent for ${channel} is not recorded.` })
  const message = {
    id: `MSG-${String(Date.now()).slice(-8)}`,
    customerId: customer.id,
    customerName: customer.name,
    channel,
    body: String(req.body.body || '').trim(),
    status: 'Queued',
    deliveryStatus: 'Pending',
    createdAt: nowIso(),
    createdBy: req.user.name,
  }
  data.messages.push(message)
  addAudit(data, req.user, 'Message queued', 'Message', message.id, `${channel} message queued for ${customer.name}`)
  writeData(data)
  res.status(201).json(message)
})

app.get('/api/messages', authenticate, (_, res) => res.json(readData().messages))

app.get('/api/audit', authenticate, authorize('Auditor', 'Administrator', 'Executive'), (_, res) => res.json(readData().audit.slice().reverse()))

app.get('/api/settings/escalation', authenticate, authorize('Administrator'), (_, res) => res.json(readData().settings.escalation))

app.patch('/api/settings/escalation', authenticate, authorize('Administrator'), (req, res) => {
  const data = readData()
  data.settings.escalation = {
    level1Days: Number(req.body.level1Days ?? data.settings.escalation.level1Days),
    level2Days: Number(req.body.level2Days ?? data.settings.escalation.level2Days),
    level3Days: Number(req.body.level3Days ?? data.settings.escalation.level3Days),
  }
  addAudit(data, req.user, 'Escalation rules updated', 'Settings', 'escalation', JSON.stringify(data.settings.escalation))
  writeData(data)
  res.json(data.settings.escalation)
})

app.post('/api/operations/run-escalation', authenticate, authorize('Administrator', 'Department Manager'), (_, res) => {
  const changed = runEscalationCheck()
  res.json({ ok: true, changed })
})

app.listen(port, '127.0.0.1', () => {
  console.log(`TCM API listening on http://127.0.0.1:${port}`)
  runEscalationCheck()
  dispatchQueuedMessages()
  backupDatabase()
  sendMorningReminders()
  setInterval(runEscalationCheck, 15 * 60 * 1000)
  setInterval(dispatchQueuedMessages, 60 * 1000)
  setInterval(sendMorningReminders, 60 * 60 * 1000)
  setInterval(backupDatabase, 24 * 60 * 60 * 1000)
})
