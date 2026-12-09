import { useEffect, useState } from 'react'
import {
  LayoutDashboard, Users, CheckSquare, MessageSquare, BarChart3,
  Search, Bell, Plus, MoreHorizontal, ArrowUpRight,
  Clock3, AlertTriangle, Zap, CalendarDays, X,
} from 'lucide-react'
import './App.css'

const segments = ['Student / Scholar', 'Corporate / Industry', 'Mentor / Faculty', 'Field Agent', 'Donor / Funder', 'Creator / Studio']

function App() {
  const [page, setPage] = useState('Dashboard')
  const [dashboard, setDashboard] = useState(null)
  const [customers, setCustomers] = useState([])
  const [tasks, setTasks] = useState([])
  const [search, setSearch] = useState('')
  const [segment, setSegment] = useState('')
  const [modal, setModal] = useState(null)

  async function load() {
    const [dash, customerData, taskData] = await Promise.all([
      fetch('/api/dashboard').then((r) => r.json()),
      fetch('/api/customers').then((r) => r.json()),
      fetch('/api/tasks').then((r) => r.json()),
    ])
    setDashboard(dash)
    setCustomers(customerData)
    setTasks(taskData)
  }

  useEffect(() => {
    void load()
  }, [])

  async function submitCustomer(event) {
    event.preventEvent?.()
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = Object.fromEntries(form)
    const response = await fetch('/api/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      alert((await response.json()).error)
      return
    }
    setModal(null)
    load()
  }

  async function submitTask(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    setModal(null)
    load()
  }

  async function updateTaskStatus(taskId, status) {
    await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    load()
  }

  useEffect(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (segment) params.set('segment', segment)
    fetch(`/api/customers?${params}`).then((r) => r.json()).then(setCustomers)
  }, [search, segment])

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">D</div>
          <div><strong>DIS</strong><span>TCM</span></div>
        </div>
        <nav>
          {[['Dashboard', LayoutDashboard], ['Customers', Users], ['Tasks', CheckSquare], ['Messages', MessageSquare], ['Reports', BarChart3]].map(([label, Icon]) => (
            <button key={label} className={page === label ? 'active' : ''} onClick={() => setPage(label)}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">SK</div>
          <div><strong>Sarah Kimani</strong><span>Department Manager</span></div>
          <MoreHorizontal size={17} />
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div className="global-search"><Search size={17} /><input aria-label="Search" placeholder="Search customers, tasks..." /></div>
          <button className="icon-button" aria-label="Notifications"><Bell size={19} /><i /></button>
        </header>

        {page === 'Dashboard' && dashboard && (
          <div className="content">
            <div className="page-heading">
              <div><p className="eyebrow">Tuesday, 9 December</p><h1>Good morning, Sarah</h1></div>
              <button className="primary" onClick={() => setModal('task')}><Plus size={17} /> Create task</button>
            </div>

            <section className="stats-grid">
              <Metric icon={CheckSquare} label="Open tasks" value={dashboard.openTasks} detail="+2 from yesterday" color="blue" />
              <Metric icon={Clock3} label="Overdue" value={dashboard.overdueTasks} detail="Needs attention" color="amber" />
              <Metric icon={Zap} label="Escalated" value={dashboard.escalatedTasks} detail="Across 3 departments" color="red" />
              <Metric icon={Users} label="Customers" value={dashboard.customers} detail="Active records" color="green" />
            </section>

            <div className="dashboard-grid">
              <section className="panel workload-panel">
                <div className="panel-heading"><div><h2>Team workload</h2><p>Tasks assigned this week</p></div><button>View report <ArrowUpRight size={14} /></button></div>
                <Workload name="Sarah Kimani" count={8} percent={80} />
                <Workload name="David Otieno" count={6} percent={60} />
                <Workload name="Grace Wanjiru" count={5} percent={50} />
              </section>
              <section className="panel attention-panel">
                <div className="panel-heading"><div><h2>Needs attention</h2><p>Overdue and escalated tasks</p></div><span className="badge">{dashboard.escalatedTasks}</span></div>
                {tasks.filter((task) => task.escalationLevel > 0).map((task) => (
                  <div className="attention-row" key={task.id}>
                    <div className="attention-icon"><AlertTriangle size={16} /></div>
                    <div><strong>{task.title}</strong><span>{task.customerName} · {task.owner}</span></div>
                    <div className="level">L{task.escalationLevel}</div>
                  </div>
                ))}
              </section>
            </div>

            <section className="panel recent-panel">
              <div className="panel-heading"><div><h2>Recent tasks</h2><p>Latest work across the organisation</p></div><button onClick={() => setPage('Tasks')}>View all <ArrowUpRight size={14} /></button></div>
              <TaskTable tasks={tasks.slice(0, 5)} onStatus={updateTaskStatus} />
            </section>
          </div>
        )}

        {page === 'Customers' && (
          <div className="content">
            <div className="page-heading"><div><p className="eyebrow">Directory</p><h1>Customers</h1></div><button className="primary" onClick={() => setModal('customer')}><Plus size={17} /> Add customer</button></div>
            <div className="toolbar">
              <div className="table-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone" /></div>
              <select value={segment} onChange={(e) => setSegment(e.target.value)}><option value="">All segments</option>{segments.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
            <section className="panel table-panel">
              <CustomerTable customers={customers} />
            </section>
          </div>
        )}

        {page === 'Tasks' && (
          <div className="content">
            <div className="page-heading"><div><p className="eyebrow">Operations</p><h1>Tasks</h1></div><button className="primary" onClick={() => setModal('task')}><Plus size={17} /> Create task</button></div>
            <section className="panel table-panel"><TaskTable tasks={tasks} onStatus={updateTaskStatus} /></section>
          </div>
        )}

        {['Messages', 'Reports'].includes(page) && (
          <div className="content placeholder"><div className="placeholder-icon">{page === 'Messages' ? <MessageSquare /> : <BarChart3 />}</div><h1>{page}</h1><p>This module will be available in the next Phase 1 delivery.</p></div>
        )}
      </main>

      {modal && (
        <div className="modal-backdrop" onMouseDown={() => setModal(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-heading"><div><p className="eyebrow">{modal === 'customer' ? 'New record' : 'New work item'}</p><h2>{modal === 'customer' ? 'Add customer' : 'Create task'}</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={18} /></button></div>
            {modal === 'customer' ? <CustomerForm onSubmit={submitCustomer} /> : <TaskForm customers={customers} onSubmit={submitTask} />}
          </div>
        </div>
      )}
    </div>
  )
}

function Metric({ icon: Icon, label, value, detail, color }) {
  return <article className="metric"><div className={`metric-icon ${color}`}><Icon size={19} /></div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>
}

function Workload({ name, count, percent }) {
  return <div className="workload-row"><div className="person"><div className="avatar small">{name.split(' ').map((n) => n[0]).join('')}</div><strong>{name}</strong></div><div className="bar"><i style={{ width: `${percent}%` }} /></div><span>{count} tasks</span></div>
}

function TaskTable({ tasks, onStatus }) {
  return <div className="table-wrap"><table><thead><tr><th>Task</th><th>Customer</th><th>Owner</th><th>Due date</th><th>Status</th><th></th></tr></thead><tbody>
    {tasks.map((task) => <tr key={task.id}><td><strong>{task.title}</strong><small>{task.priority} priority</small></td><td>{task.customerName}</td><td><div className="owner"><span>{task.owner.split(' ').map((n) => n[0]).join('')}</span>{task.owner}</div></td><td><div className="due"><CalendarDays size={14} />{task.dueDate}</div></td><td><select className="status-select" value={task.status} onChange={(e) => onStatus(task.id, e.target.value)}><option>To do</option><option>In progress</option><option>Blocked</option><option>Done</option></select></td><td><button className="row-menu"><MoreHorizontal size={17} /></button></td></tr>)}
  </tbody></table></div>
}

function CustomerTable({ customers }) {
  return <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Segment</th><th>Stage</th><th>Owner</th><th>Contact</th><th></th></tr></thead><tbody>
    {customers.map((customer) => <tr key={customer.id}><td><div className="customer-name"><div className="avatar small">{customer.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}</div><div><strong>{customer.name}</strong><small>{customer.id}</small></div></div></td><td>{customer.segment}</td><td><span className={`stage ${customer.stage.toLowerCase().replaceAll(' ', '-')}`}>{customer.stage}</span></td><td>{customer.owner}</td><td><small className="contact">{customer.email}<br />{customer.phone}</small></td><td><button className="row-menu"><MoreHorizontal size={17} /></button></td></tr>)}
  </tbody></table></div>
}

function CustomerForm({ onSubmit }) {
  return <form onSubmit={onSubmit} className="form-grid"><label>Full name<input name="name" required placeholder="Customer name" /></label><label>Segment<select name="segment" required>{segments.map((item) => <option key={item}>{item}</option>)}</select></label><label>Email<input name="email" type="email" required placeholder="name@example.com" /></label><label>Phone<input name="phone" required placeholder="+254 ..." /></label><label>Lifecycle stage<select name="stage"><option>Lead</option><option>Active</option><option>At risk</option><option>Inactive</option></select></label><label>Owner<input name="owner" defaultValue="Sarah Kimani" /></label><div className="form-actions"><button type="button" className="secondary" onClick={() => document.querySelector('.modal-backdrop')?.click()}>Cancel</button><button className="primary">Add customer</button></div></form>
}

function TaskForm({ customers, onSubmit }) {
  return <form onSubmit={onSubmit} className="form-grid"><label className="full">Task title<input name="title" required placeholder="What needs to be done?" /></label><label>Customer<select name="customerId" required><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label>Owner<input name="owner" defaultValue="Sarah Kimani" /></label><label>Due date<input name="dueDate" type="date" required /></label><label>Priority<select name="priority"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label><div className="form-actions"><button type="button" className="secondary" onClick={() => document.querySelector('.modal-backdrop')?.click()}>Cancel</button><button className="primary">Create task</button></div></form>
}

export default App
