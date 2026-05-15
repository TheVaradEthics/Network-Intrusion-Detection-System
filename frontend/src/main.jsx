import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Info,
  LineChart as LineChartIcon,
  Play,
  RefreshCcw,
  SearchCheck,
  Shield,
  Trash2,
  Zap
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import './styles.css'

const API = ''

const sampleFlows = {
  benign: {
    duration: 12.5,
    src_bytes: 1200,
    dst_bytes: 8500,
    pkts: 35,
    mean_pkt_len: 277,
    std_pkt_len: 45,
    syn_cnt: 1,
    rst_cnt: 0,
    proto: 'tcp',
    service: 'http',
    dns_qps: 0,
    unique_dports: 1,
    src: '192.168.1.10',
    dst: '93.184.216.34'
  },
  portScan: {
    duration: 2,
    src_bytes: 800,
    dst_bytes: 120,
    pkts: 150,
    mean_pkt_len: 60,
    std_pkt_len: 15,
    syn_cnt: 90,
    rst_cnt: 10,
    proto: 'tcp',
    service: 'scan',
    dns_qps: 0,
    unique_dports: 35,
    src: '10.0.0.55',
    dst: '192.168.1.100'
  },
  synFlood: {
    duration: 1,
    src_bytes: 50000,
    dst_bytes: 200,
    pkts: 1200,
    mean_pkt_len: 42,
    std_pkt_len: 8,
    syn_cnt: 800,
    rst_cnt: 2,
    proto: 'tcp',
    service: 'http',
    dns_qps: 0,
    unique_dports: 3,
    src: '172.16.0.25',
    dst: '192.168.1.5'
  },
  dnsTunnel: {
    duration: 5,
    src_bytes: 15000,
    dst_bytes: 3000,
    pkts: 400,
    mean_pkt_len: 90,
    std_pkt_len: 30,
    syn_cnt: 0,
    rst_cnt: 0,
    proto: 'udp',
    service: 'dns',
    dns_qps: 65,
    unique_dports: 1,
    src: '192.168.1.77',
    dst: '8.8.8.8'
  }
}

const defaultFlow = sampleFlows.portScan

const fieldInfo = {
  duration: ['Connection Duration', 'How long the connection/flow lasted, in seconds.'],
  src_bytes: ['Source Bytes', 'Data sent by the source device.'],
  dst_bytes: ['Destination Bytes', 'Data returned by the destination device.'],
  pkts: ['Total Packets', 'Number of network packets in this flow.'],
  mean_pkt_len: ['Average Packet Length', 'Average size of packets in bytes.'],
  std_pkt_len: ['Packet Size Variation', 'Variation in packet sizes. High variation can indicate unusual behavior.'],
  syn_cnt: ['SYN Flag Count', 'SYN is used to start TCP connections. Too many SYN packets can indicate scanning or flooding.'],
  rst_cnt: ['Reset Flag Count', 'Reset packets can appear when connections are refused or interrupted.'],
  proto: ['Network Protocol', 'Example: TCP for web/SSH traffic or UDP for DNS traffic.'],
  service: ['Network Service', 'Example: HTTP, SSH, DNS, scan, or unknown service.'],
  dns_qps: ['DNS Queries Per Second', 'Number of DNS requests per second. Very high values may indicate DNS tunneling.'],
  unique_dports: ['Unique Destination Ports', 'How many different destination ports were contacted. High value may indicate port scanning.'],
  src: ['Source IP Address', 'Device that started the traffic.'],
  dst: ['Destination IP Address', 'Device/server receiving the traffic.']
}

function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>
}

function StatusPill({ children, type = 'neutral' }) {
  return <span className={`status-pill ${type}`}>{children}</span>
}

function Stat({ icon: Icon, label, value, sub, tone = 'blue' }) {
  return (
    <Card className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={22} /></div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
        <span>{sub}</span>
      </div>
    </Card>
  )
}

function friendlySeverity(severity) {
  const s = String(severity || 'Informational').toLowerCase()
  if (s.includes('critical')) return 'Critical Risk'
  if (s.includes('high')) return 'High Risk'
  if (s.includes('medium')) return 'Medium Risk'
  if (s.includes('low')) return 'Low Risk'
  return 'Informational'
}

function explainSignature(signature) {
  const map = {
    PORT_SCAN: 'Port Scan: one source is trying many destination ports quickly.',
    SYN_FLOOD: 'SYN Flood: unusually high connection-start packets may indicate Denial of Service.',
    DNS_TUNNEL: 'DNS Tunneling: unusually high DNS request rate may hide data transfer.'
  }
  return map[signature] || signature
}

function formatReason(reason = '') {
  return reason
    .replaceAll('ML:', 'Machine Learning Score: ')
    .replaceAll('PORT_SCAN:', 'Port Scan Rule: ')
    .replaceAll('SYN_FLOOD:', 'SYN Flood Rule: ')
    .replaceAll('DNS_TUNNEL:', 'DNS Tunneling Rule: ')
}

function App() {
  const [stats, setStats] = useState(null)
  const [health, setHealth] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [flow, setFlow] = useState(defaultFlow)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const loadAll = async () => {
    try {
      const [s, h, m] = await Promise.all([
        fetch(`${API}/stats`).then(r => r.json()),
        fetch(`${API}/health`).then(r => r.json()),
        fetch(`${API}/metrics`).then(r => (r.ok ? r.json() : null))
      ])
      setStats(s)
      setHealth(h)
      setMetrics(m)
      setMessage('')
    } catch (e) {
      setMessage('Backend is not connected. Start FastAPI using: uvicorn app.main:app --reload')
    }
  }

  useEffect(() => {
    loadAll()
    const id = setInterval(loadAll, 3000)
    return () => clearInterval(id)
  }, [])

  const timeline = useMemo(() => {
    return [...(stats?.recent || [])].reverse().map((a, index) => ({
      flow: `Flow ${index + 1}`,
      riskScore: Number(Number(a.score || 0).toFixed(3)),
      severity: friendlySeverity(a.severity),
      source: a.src,
      destination: a.dst
    }))
  }, [stats])

  const severityData = useMemo(() => {
    const fromApi = stats?.severity_counts || []
    const normalized = fromApi.map(item => ({
      name: friendlySeverity(item.severity),
      value: Number(item.count || 0)
    }))
    return normalized.length ? normalized : [{ name: 'No Alerts Yet', value: 1 }]
  }, [stats])

  const topSources = useMemo(() => {
    return (stats?.top_sources || []).map(item => ({
      source: item.src,
      maliciousAlerts: Number(item.count || 0)
    }))
  }, [stats])

  const maliciousRate = useMemo(() => {
    const total = stats?.last24h?.total || 0
    const bad = stats?.last24h?.malicious || 0
    return total ? Math.round((bad / total) * 100) : 0
  }, [stats])

  const updateField = (key, value) => {
    const numeric = ['duration', 'src_bytes', 'dst_bytes', 'pkts', 'mean_pkt_len', 'std_pkt_len', 'syn_cnt', 'rst_cnt', 'dns_qps', 'unique_dports']
    setFlow(prev => ({ ...prev, [key]: numeric.includes(key) ? Number(value) : value }))
  }

  const scoreFlow = async () => {
    setLoading(true)
    setMessage('')
    try {
      const res = await fetch(`${API}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flow)
      })
      const data = await res.json()
      setResult(data)
      await loadAll()
    } catch (e) {
      setMessage('Prediction failed. Check that the backend server is running on http://127.0.0.1:8000')
    }
    setLoading(false)
  }

  const trainModel = async () => {
    setLoading(true)
    setMessage('Training the machine learning model. This may take a few seconds.')
    try {
      const res = await fetch(`${API}/train`, { method: 'POST' })
      const data = await res.json()
      setMessage(data.message || 'Model training completed successfully.')
      await loadAll()
    } catch (e) {
      setMessage('Training failed. Please check the backend terminal for the exact error.')
    }
    setLoading(false)
  }

  const clearAlerts = async () => {
    await fetch(`${API}/alerts`, { method: 'DELETE' })
    setResult(null)
    await loadAll()
  }

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="badge"><Shield size={18} /> Beginner-Friendly Cybersecurity Dashboard</div>
          <h1>Network Intrusion Detection System Simulation</h1>
          <p>
            This dashboard shows how a Security Operations Center can detect suspicious network traffic.
            It combines a machine learning risk score with clear rule-based explanations such as port scan,
            SYN flood, and DNS tunneling detection.
          </p>
          <div className="hero-legend">
            <StatusPill type="good">Benign = Normal Traffic</StatusPill>
            <StatusPill type="warn">Suspicious = Needs Review</StatusPill>
            <StatusPill type="bad">Malicious = Attack Alert</StatusPill>
          </div>
        </div>
        <div className="hero-actions">
          <button onClick={loadAll}><RefreshCcw size={18} /> Refresh Dashboard</button>
          <button onClick={trainModel} disabled={loading}><Play size={18} /> Train Machine Learning Model</button>
          <button className="danger" onClick={clearAlerts}><Trash2 size={18} /> Clear Stored Alerts</button>
        </div>
      </section>

      {message && <div className="notice"><Info size={18} /> {message}</div>}

      <section className="explain-grid">
        <Card>
          <div className="section-title"><SearchCheck /> What this project does</div>
          <p className="muted">Each network flow is checked in two ways. First, the machine learning model gives a risk probability. Second, signature rules check known attack patterns. If either method finds danger, an alert is stored and shown below.</p>
        </Card>
        <Card>
          <div className="section-title"><CheckCircle2 /> How to read the result</div>
          <p className="muted">A risk score close to 0 means normal traffic. A score close to 1 means dangerous traffic. The reason column explains why the system created the alert.</p>
        </Card>
      </section>

      <section className="stats-grid">
        <Stat icon={Activity} label="Backend API Connection" value={health?.status || 'Offline'} sub={health?.model_loaded ? 'Machine learning model is loaded' : 'Model will train automatically if missing'} tone="blue" />
        <Stat icon={Database} label="Total Network Flows Checked" value={stats?.last24h?.total ?? 0} sub="Traffic records scored in the last 24 hours" tone="cyan" />
        <Stat icon={AlertTriangle} label="Malicious Traffic Alerts" value={stats?.last24h?.malicious ?? 0} sub={`${maliciousRate}% of checked flows were risky`} tone="red" />
        <Stat icon={Zap} label="Average Machine Learning Risk" value={(stats?.last24h?.avg_score ?? 0).toFixed(2)} sub="Average probability from 0.00 to 1.00" tone="yellow" />
      </section>

      <section className="grid-two">
        <Card>
          <div className="section-title"><LineChartIcon /> Risk Score Trend for Recent Traffic</div>
          <p className="chart-help">Higher line means the traffic looked more dangerous to the machine learning model.</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 16, left: -10, bottom: 8 }}>
                <defs>
                  <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.75} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.08} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.08)" />
                <XAxis dataKey="flow" tick={{ fill: '#b9c9dc', fontSize: 12 }} />
                <YAxis domain={[0, 1]} tick={{ fill: '#b9c9dc', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#0b1728', border: '1px solid rgba(255,255,255,.15)', borderRadius: 12 }} />
                <Area type="monotone" dataKey="riskScore" name="Machine Learning Risk Score" stroke="#38bdf8" strokeWidth={3} fill="url(#riskGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="section-title"><AlertTriangle /> Alert Severity Breakdown</div>
          <p className="chart-help">This chart groups alerts by risk level so analysts can quickly focus on the most serious cases.</p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={4} label>
                  {severityData.map((entry, index) => <Cell key={`${entry.name}-${index}`} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0b1728', border: '1px solid rgba(255,255,255,.15)', borderRadius: 12 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="grid-two wide-left">
        <Card>
          <div className="section-title"><Shield /> Test a Single Network Flow</div>
          <p className="muted">Choose a ready-made sample or edit the fields manually. The dashboard uses detailed labels so the meaning of every input is clear.</p>
          <div className="sample-buttons">
            <button className="ghost" onClick={() => setFlow(sampleFlows.benign)}>Load Normal Web Traffic</button>
            <button className="ghost" onClick={() => setFlow(sampleFlows.portScan)}>Load Port Scan Attack</button>
            <button className="ghost" onClick={() => setFlow(sampleFlows.synFlood)}>Load SYN Flood Attack</button>
            <button className="ghost" onClick={() => setFlow(sampleFlows.dnsTunnel)}>Load DNS Tunneling Attack</button>
          </div>
          <div className="form-grid">
            {Object.keys(defaultFlow).map(key => (
              <label key={key}>
                <span>{fieldInfo[key]?.[0] || key}</span>
                <small>{fieldInfo[key]?.[1]}</small>
                <input value={flow[key]} onChange={e => updateField(key, e.target.value)} />
              </label>
            ))}
          </div>
          <button className="wide" onClick={scoreFlow} disabled={loading}>Analyze This Network Flow</button>
          {result && (
            <div className={`result ${result.malicious ? 'bad' : 'good'}`}>
              <h3>{result.malicious ? 'Malicious or Suspicious Traffic Detected' : 'Benign Traffic Detected'}</h3>
              <div className="result-grid">
                <p><span>Machine Learning Risk Score</span><b>{Number(result.score || 0).toFixed(3)}</b></p>
                <p><span>Risk Level</span><b>{friendlySeverity(result.severity)}</b></p>
              </div>
              <p><b>Matched Signature Rules:</b> {result.signatures?.length ? result.signatures.map(explainSignature).join(' | ') : 'No signature rule matched. The decision is based mainly on the machine learning score.'}</p>
              <small>{formatReason(result.reason)}</small>
            </div>
          )}
        </Card>

        <Card>
          <div className="section-title"><BarChart3 /> Top Source IP Addresses Creating Alerts</div>
          <p className="chart-help">These are the source devices that generated the most malicious alerts.</p>
          <div className="chart-box small">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSources} margin={{ top: 10, right: 14, left: -10, bottom: 55 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.08)" />
                <XAxis dataKey="source" angle={-30} textAnchor="end" interval={0} tick={{ fill: '#b9c9dc', fontSize: 12 }} />
                <YAxis tick={{ fill: '#b9c9dc', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#0b1728', border: '1px solid rgba(255,255,255,.15)', borderRadius: 12 }} />
                <Bar dataKey="maliciousAlerts" name="Malicious Alerts" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="metrics">
            <h3>Model Performance Summary</h3>
            <p><span>ROC-AUC Score:</span> <b>{metrics?.roc_auc?.toFixed ? metrics.roc_auc.toFixed(3) : 'Train model first'}</b></p>
            <p><span>Training Dataset Rows:</span> <b>{metrics?.dataset_rows || '-'}</b></p>
            <p><span>Decision Threshold:</span> <b>{metrics?.threshold ?? 0.5}</b></p>
            <p className="mini-note">ROC-AUC shows how well the model separates normal and malicious traffic. Higher is better.</p>
          </div>
        </Card>
      </section>

      <Card>
        <div className="section-title"><Activity /> Recent Alert Investigation Table</div>
        <p className="muted">Use this table like a mini Security Operations Center queue. Start from high-risk alerts, then check source IP, destination IP, score, and explanation.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time Detected</th>
                <th>Source IP Address</th>
                <th>Destination IP Address</th>
                <th>Network Protocol</th>
                <th>Risk Score</th>
                <th>Risk Level</th>
                <th>Human-Readable Reason</th>
              </tr>
            </thead>
            <tbody>
              {(stats?.recent || []).length === 0 && (
                <tr><td colSpan="7" className="empty">No alerts yet. Test a sample flow above to generate dashboard data.</td></tr>
              )}
              {(stats?.recent || []).map((r, i) => (
                <tr key={i}>
                  <td>{new Date(r.ts * 1000).toLocaleString()}</td>
                  <td>{r.src}</td>
                  <td>{r.dst}</td>
                  <td>{String(r.proto || '').toUpperCase()}</td>
                  <td>{Number(r.score).toFixed(2)}</td>
                  <td><StatusPill type={String(r.severity || '').toLowerCase().includes('high') || String(r.severity || '').toLowerCase().includes('critical') ? 'bad' : 'warn'}>{friendlySeverity(r.severity)}</StatusPill></td>
                  <td>{formatReason(r.reason)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
