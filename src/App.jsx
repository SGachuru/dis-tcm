import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle, ArrowRight, ArrowUpRight, BarChart3, Bell, CalendarDays,
  CheckCircle2, CheckSquare, Clock3, Eye, EyeOff, LayoutDashboard,
  LoaderCircle, LockKeyhole, LogOut, MessageSquare, MoreHorizontal, Plus, Search,
  ShieldCheck, Sparkles, Users, X, Zap,
} from 'lucide-react'
import './App.css'

const segments = ['Student / Scholar', 'Corporate / Industry', 'Mentor / Faculty', 'Field Agent', 'Donor / Funder', 'Creator / Studio']

async function apiRequest(token, path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })
  if (response.status === 401) throw new Error('SESSION_EXPIRED')
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Something went wrong.')
  }
  return response.status === 204 ? null : response.json()
}

function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('dis-tcm-token')
    return token
      ? { status: 'checking', token, user: null }
      : { status: 'guest', token: '', user: null }
  })

  useEffect(() => {
    if (auth.status !== 'checking') return
    const token = auth.token
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => {
        if (!response.ok) throw new Error('Invalid session')
        return response.json()
      })
      .then(({ user }) => setAuth({ status: 'authenticated', token, user }))
      .catch(() => {
        localStorage.removeItem('dis-tcm-token')
        setAuth({ status: 'guest', token: '', user: null })
      })
  }, [auth.status, auth.token])

  async function login(email, password) {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'Unable to sign in.')
    localStorage.setItem('dis-tcm-token', body.token)
    setAuth({ status: 'authenticated', token: body.token, user: body.user })
  }

  const logout = useCallback(() => {
    localStorage.removeItem('dis-tcm-token')
    setAuth({ status: 'guest', token: '', user: null })
  }, [])

  if (auth.status === 'checking') return <LoadingScreen />
  if (auth.status === 'guest') return <LoginPage onLogin={login} />
  return <Workspace token={auth.token} user={auth.user} onLogout={logout} />
}

function LoadingScreen() {
  return <div className="loading-screen"><LoaderCircle className="spin" size={28} /><span>Opening your workspace...</span></div>
}

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onLogin(email, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function fillDemo() {
    setEmail('admin@dis.co.ke')
    setPassword('Admin123!')
  }

  return (
    <div className="login-shell">
      <section className="login-visual">
        <div className="login-brand"><img className="brand-mark" src="/dynamic-indutechno-seal.png" alt="Dynamic InduTechno Solutions seal" /><div><strong>DIS</strong><span>TCM</span></div></div>
        <div className="login-story">
          <span className="story-pill"><Sparkles size={14} /> Built for focused teams</span>
          <h1>Work flows better when everything connects.</h1>
          <p>Customers, tasks and follow-ups come together in one beautifully simple workspace.</p>
          <div className="story-features">
            <span><CheckCircle2 size={17} /> Clear priorities</span>
            <span><CheckCircle2 size={17} /> Faster follow-ups</span>
            <span><CheckCircle2 size={17} /> Secure access</span>
          </div>
        </div>
        <div className="login-preview" aria-hidden="true">
          <div className="preview-top"><span /><span /><span /><small>DIS workspace</small></div>
          <div className="preview-body">
            <div className="preview-sidebar"><i /><i /><i /><i /></div>
            <div className="preview-main">
              <div className="preview-title"><div><strong>Good morning, Sarah</strong><small>Here’s what needs your attention</small></div><b>+ New task</b></div>
              <div className="preview-metrics"><span><small>Open tasks</small><strong>12</strong></span><span><small>In progress</small><strong>08</strong></span><span><small>Completed</small><strong>24</strong></span></div>
              <div className="preview-list"><div><i className="purple" /><span><strong>Prepare partnership proposal</strong><small>Safaricom Foundation</small></span><b>Today</b></div><div><i className="green" /><span><strong>Confirm apprenticeship placement</strong><small>Nairobi Tech Hub</small></span><b>Tomorrow</b></div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-top"><span><LockKeyhole size={14} /> Secure workspace</span></div>
        <div className="login-card">
          <div className="login-heading"><div className="login-heading-icon"><ShieldCheck size={23} /></div><span>Welcome back</span><h2>Sign in to DIS TCM</h2><p>Enter your details to continue to your workspace.</p></div>
          <form onSubmit={submit}>
            <label>Email address<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required autoComplete="email" /></label>
            <label>Password<div className="password-field"><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {error && <div className="auth-error"><AlertTriangle size={16} />{error}</div>}
            <button className="login-button" disabled={loading}>{loading ? <LoaderCircle className="spin" size={18} /> : <>Sign in <ArrowRight size={18} /></>}</button>
          </form>
          <div className="login-divider"><span>or explore the demo</span></div>
          <button className="demo-login" type="button" onClick={fillDemo}><div><Sparkles size={18} /><span><strong>Use demo credentials</strong><small>Fill the sample manager account</small></span></div><ArrowRight size={17} /></button>
          <p className="login-help">Protected by secure, encrypted session access.</p>
        </div>
        <p className="login-footer">© 2026 Dynamic InduTechno Solutions</p>
      </section>
    </div>
  )
}

function Workspace({ token, user, onLogout }) {
  const [page, setPage] = useState('Dashboard')
  const [dashboard, setDashboard] = useState(null)
  const [customers, setCustomers] = useState([])
  const [tasks, setTasks] = useState([])
  const [search, setSearch] = useState('')
  const [segment, setSegment] = useState('')
  const [modal, setModal] = useState(null)
  const [loadError, setLoadError] = useState('')

  const load = useCallback(async () => {
    setLoadError('')
    try {
      const [dash, customerData, taskData] = await Promise.all([
        apiRequest(token, '/dashboard'),
        apiRequest(token, '/customers'),
        apiRequest(token, '/tasks'),
      ])
      setDashboard(dash)
      setCustomers(customerData)
      setTasks(taskData)
    } catch (error) {
      if (error.message === 'SESSION_EXPIRED') onLogout()
      else setLoadError(error.message)
    }
  }, [token, onLogout])

  useEffect(() => {
    const timer = setTimeout(() => { void load() }, 0)
    return () => clearTimeout(timer)
  }, [load])

  useEffect(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (segment) params.set('segment', segment)
    apiRequest(token, `/customers?${params}`)
      .then(setCustomers)
      .catch((error) => {
        if (error.message === 'SESSION_EXPIRED') onLogout()
        else setLoadError(error.message)
      })
  }, [search, segment, token, onLogout])

  async function submitCustomer(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    try {
      await apiRequest(token, '/customers', { method: 'POST', body: JSON.stringify(body) })
      setModal(null)
      await load()
    } catch (error) {
      alert(error.message)
    }
  }

  async function submitTask(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    try {
      await apiRequest(token, '/tasks', { method: 'POST', body: JSON.stringify(body) })
      setModal(null)
      await load()
    } catch (error) {
      alert(error.message)
    }
  }

  async function updateTaskStatus(taskId, status) {
    try {
      await apiRequest(token, `/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      await load()
    } catch (error) {
      alert(error.message)
    }
  }

  function navigate(label) {
    setPage(label)
    if (label === 'Customers') setSearch('')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><img className="brand-mark" src="/dynamic-indutechno-seal.png" alt="Dynamic InduTechno Solutions seal" /><div><strong>DIS</strong><span>TCM</span></div></div>
        <nav>{[['Dashboard', LayoutDashboard], ['Customers', Users], ['Tasks', CheckSquare], ['Messages', MessageSquare], ['Reports', BarChart3]].map(([label, Icon]) => <button key={label} className={page === label ? 'active' : ''} onClick={() => navigate(label)}><Icon size={18} /><span>{label}</span></button>)}</nav>
        <div className="sidebar-footer"><div className="avatar">SK</div><div><strong>{user.name}</strong><span>{user.role}</span></div><button onClick={onLogout} aria-label="Sign out"><LogOut size={17} /></button></div>
      </aside>

      <main>
        <header className="topbar">
          <div className="global-search"><Search size={17} /><input aria-label="Search" value={search} onChange={(e) => { setSearch(e.target.value); if (e.target.value) setPage('Customers') }} placeholder="Search customers, tasks..." /></div>
          <div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Bell size={19} /><i /></button><div className="topbar-user"><span>{user.name.split(' ').map((name) => name[0]).join('').slice(0, 2)}</span><div><strong>{user.name}</strong><small>{user.role}</small></div></div></div>
        </header>

        {loadError && <div className="load-error"><AlertTriangle size={16} />{loadError}<button onClick={load}>Try again</button></div>}

        {page === 'Dashboard' && dashboard && (
          <div className="content">
            <div className="page-heading"><div><p className="eyebrow">Tuesday, 9 December</p><h1>Good morning, {user.name.split(' ')[0]}</h1></div><button className="primary" onClick={() => setModal('task')}><Plus size={17} /> Create task</button></div>
            <section className="stats-grid">
              <Metric icon={CheckSquare} label="Open tasks" value={dashboard.openTasks} detail="+2 from yesterday" color="blue" />
              <Metric icon={Clock3} label="Overdue" value={dashboard.overdueTasks} detail="Needs attention" color="amber" />
              <Metric icon={Zap} label="Escalated" value={dashboard.escalatedTasks} detail="Across 3 departments" color="red" />
              <Metric icon={Users} label="Customers" value={dashboard.customers} detail="Active records" color="green" />
            </section>
            <div className="dashboard-grid">
              <section className="panel workload-panel"><div className="panel-heading"><div><h2>Team workload</h2><p>Tasks assigned this week</p></div><button>View report <ArrowUpRight size={14} /></button></div><Workload name="Sarah Kimani" count={8} percent={80} /><Workload name="David Otieno" count={6} percent={60} /><Workload name="Grace Wanjiru" count={5} percent={50} /></section>
              <section className="panel attention-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>Overdue and escalated tasks</p></div><span className="badge">{dashboard.escalatedTasks}</span></div>{tasks.filter((task) => task.escalationLevel > 0).map((task) => <div className="attention-row" key={task.id}><div className="attention-icon"><AlertTriangle size={16} /></div><div><strong>{task.title}</strong><span>{task.customerName} · {task.owner}</span></div><div className="level">L{task.escalationLevel}</div></div>)}</section>
            </div>
            <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent tasks</h2><p>Latest work across the organisation</p></div><button onClick={() => setPage('Tasks')}>View all <ArrowUpRight size={14} /></button></div><TaskTable tasks={tasks.slice(0, 5)} onStatus={updateTaskStatus} /></section>
          </div>
        )}

        {page === 'Customers' && <div className="content"><div className="page-heading"><div><p className="eyebrow">Directory</p><h1>Customers</h1></div><button className="primary" onClick={() => setModal('customer')}><Plus size={17} /> Add customer</button></div><div className="toolbar"><div className="table-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone" /></div><select value={segment} onChange={(e) => setSegment(e.target.value)}><option value="">All segments</option>{segments.map((item) => <option key={item}>{item}</option>)}</select></div><section className="panel table-panel"><CustomerTable customers={customers} /></section></div>}
        {page === 'Tasks' && <div className="content"><div className="page-heading"><div><p className="eyebrow">Operations</p><h1>Tasks</h1></div><button className="primary" onClick={() => setModal('task')}><Plus size={17} /> Create task</button></div><section className="panel table-panel"><TaskTable tasks={tasks} onStatus={updateTaskStatus} /></section></div>}
        {['Messages', 'Reports'].includes(page) && <div className="content placeholder"><div className="placeholder-icon">{page === 'Messages' ? <MessageSquare /> : <BarChart3 />}</div><h1>{page}</h1><p>This module is ready for the next Phase 1 delivery.</p></div>}
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={() => setModal(null)}><div className="modal" onMouseDown={(event) => event.stopPropagation()}><div className="modal-heading"><div><p className="eyebrow">{modal === 'customer' ? 'New record' : 'New work item'}</p><h2>{modal === 'customer' ? 'Add customer' : 'Create task'}</h2></div><button className="icon-button" onClick={() => setModal(null)}><X size={18} /></button></div>{modal === 'customer' ? <CustomerForm onSubmit={submitCustomer} /> : <TaskForm customers={customers} onSubmit={submitTask} />}</div></div>}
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
  return <div className="table-wrap"><table><thead><tr><th>Task</th><th>Customer</th><th>Owner</th><th>Due date</th><th>Status</th><th></th></tr></thead><tbody>{tasks.map((task) => <tr key={task.id}><td><strong>{task.title}</strong><small>{task.priority} priority</small></td><td>{task.customerName}</td><td><div className="owner"><span>{task.owner.split(' ').map((n) => n[0]).join('')}</span>{task.owner}</div></td><td><div className="due"><CalendarDays size={14} />{task.dueDate}</div></td><td><select className="status-select" value={task.status} onChange={(e) => onStatus(task.id, e.target.value)}><option>To do</option><option>In progress</option><option>Blocked</option><option>Done</option></select></td><td><button className="row-menu"><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>
}

function CustomerTable({ customers }) {
  return <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Segment</th><th>Stage</th><th>Owner</th><th>Contact</th><th></th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><div className="customer-name"><div className="avatar small">{customer.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}</div><div><strong>{customer.name}</strong><small>{customer.id}</small></div></div></td><td>{customer.segment}</td><td><span className={`stage ${customer.stage.toLowerCase().replaceAll(' ', '-')}`}>{customer.stage}</span></td><td>{customer.owner}</td><td><small className="contact">{customer.email}<br />{customer.phone}</small></td><td><button className="row-menu"><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>
}

function CustomerForm({ onSubmit }) {
  return <form onSubmit={onSubmit} className="form-grid"><label>Full name<input name="name" required placeholder="Customer name" /></label><label>Segment<select name="segment" required>{segments.map((item) => <option key={item}>{item}</option>)}</select></label><label>Email<input name="email" type="email" required placeholder="name@example.com" /></label><label>Phone<input name="phone" required placeholder="+254 ..." /></label><label>Lifecycle stage<select name="stage"><option>Lead</option><option>Active</option><option>At risk</option><option>Inactive</option></select></label><label>Owner<input name="owner" defaultValue="Sarah Kimani" /></label><div className="form-actions"><button type="button" className="secondary" onClick={() => document.querySelector('.modal-backdrop')?.click()}>Cancel</button><button className="primary">Add customer</button></div></form>
}

function TaskForm({ customers, onSubmit }) {
  return <form onSubmit={onSubmit} className="form-grid"><label className="full">Task title<input name="title" required placeholder="What needs to be done?" /></label><label>Customer<select name="customerId" required><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label>Owner<input name="owner" defaultValue="Sarah Kimani" /></label><label>Due date<input name="dueDate" type="date" required /></label><label>Priority<select name="priority"><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label><div className="form-actions"><button type="button" className="secondary" onClick={() => document.querySelector('.modal-backdrop')?.click()}>Cancel</button><button className="primary">Create task</button></div></form>
}

export default App
