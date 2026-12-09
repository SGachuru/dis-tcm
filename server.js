import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'

const app = express()
const port = process.env.PORT || 3001
const dataFile = path.join(process.cwd(), 'data', 'tcm.json')

app.use(cors())
app.use(express.json())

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
}

function readData() {
  if (!fs.existsSync(dataFile)) {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true })
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2))
  }
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'))
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2))
}

app.get('/api/dashboard', (_, res) => {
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

app.get('/api/customers', (req, res) => {
  const data = readData()
  const search = (req.query.search || '').toLowerCase()
  const segment = req.query.segment
  const customers = data.customers.filter((customer) => (
    (!search || `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search)) &&
    (!segment || customer.segment === segment)
  ))
  res.json(customers)
})

app.post('/api/customers', (req, res) => {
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

app.get('/api/tasks', (_, res) => res.json(readData().tasks))

app.post('/api/tasks', (req, res) => {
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

app.patch('/api/tasks/:id', (req, res) => {
  const data = readData()
  const index = data.tasks.findIndex((task) => task.id === req.params.id)
  if (index === -1) return res.status(404).json({ error: 'Task not found.' })
  data.tasks[index] = { ...data.tasks[index], ...req.body }
  writeData(data)
  res.json(data.tasks[index])
})

app.listen(port, () => console.log(`TCM API listening on http://localhost:${port}`))
