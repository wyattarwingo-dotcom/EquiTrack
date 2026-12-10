import { useState } from 'react'
import { api } from '../api'
import { STATUSES } from '../data/constants'
import { formatDateTime } from '../utils/formatDate'
import useAuth from '../hooks/useAuth'
import useEscape from '../hooks/useEscape'

export default function ReportModal({ report, onClose, onUpdated, onDeleted }) {
  const { user } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEscape(onClose)

  if (!report) return null

  const isAdmin = user?.role === 'admin'
  const canDelete = isAdmin || user?.id === report.userId

  const changeStatus = async (status) => {
    setError('')
    setBusy(true)
    try {
      onUpdated(await api.patch(`/reports/${report.id}/status`, { status }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('Delete this report?')) return
    setError('')
    try {
      await api.del(`/reports/${report.id}`)
      onDeleted(report.id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <div
          className="modal-img"
          style={report.image ? { backgroundImage: `url(${report.image})` } : undefined}
        />
        <h2>{report.title}</h2>
        <p><span className="label">Problem: </span>{report.problem}</p>
        <p><span className="label">Reported By: </span>{report.reportedBy}</p>
        <p><span className="label">Location: </span>{report.building} - {report.room}</p>
        <p><span className="label">Date Submitted: </span>{formatDateTime(report.date)}</p>

        {isAdmin ? (
          <p>
            <span className="label">Status: </span>
            <select
              className="modal-select"
              value={report.status}
              disabled={busy}
              onChange={(e) => changeStatus(e.target.value)}
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </p>
        ) : (
          <p><span className="label">Status: </span>{report.status}</p>
        )}

        {error && <p className="form-error">{error}</p>}
        {canDelete && <button className="btn-danger" onClick={remove}>Delete report</button>}
      </div>
    </div>
  )
}
