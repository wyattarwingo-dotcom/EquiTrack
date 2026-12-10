import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import useAuth from '../hooks/useAuth'
import SearchFilterBar from '../components/SearchFilterBar'
import ReportCard from '../components/ReportCard'
import ReportModal from '../components/ReportModal'
import ReportFormModal from '../components/ReportFormModal'
import Pagination from '../components/Pagination'
import { BUILDINGS, OTHER } from '../data/constants'

const PAGE_SIZE = 6 // reports shown per page

// archive=false -> main dashboard (everything NOT resolved)
// archive=true  -> archive page (only resolved reports)
export default function BrowsePage({ archive = false }) {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [building, setBuilding] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.get('/reports')
      .then(setReports)
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return reports.filter((r) =>
      (archive ? r.status === 'Resolved' : r.status !== 'Resolved') &&
      (!status || r.status === status) &&
      (!building || (building === OTHER ? !BUILDINGS.includes(r.building) : r.building === building)) &&
      (!q || `${r.room} ${r.title} ${r.building}`.toLowerCase().includes(q))
    )
  }, [reports, search, status, building, archive])

  // Pagination: slice the filtered list into pages (clamped so deleting the last item on a page is safe)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  // Changing any filter sends the user back to page 1
  const resetPage = (setter) => (value) => { setter(value); setPage(1) }

  const goToPage = (n) => {
    setPage(n)
    document.getElementById('reports')?.scrollIntoView({ behavior: 'smooth' })
  }

  // derive from the list so the open modal always shows the latest data
  const selected = reports.find((r) => r.id === selectedId) || null

  const handleUpload = () => (user ? setShowForm(true) : navigate('/signin'))

  const handleCreated = (report) => {
    setReports((list) => [report, ...list])
    setShowForm(false)
  }
  const handleUpdated = (report) => {
    setReports((list) => list.map((r) => (r.id === report.id ? report : r)))
    // if the report moved to the other list (resolved <-> reopened), close the modal
    const belongsHere = archive ? report.status === 'Resolved' : report.status !== 'Resolved'
    if (!belongsHere) setSelectedId(null)
  }
  const handleDeleted = (id) => {
    setReports((list) => list.filter((r) => r.id !== id))
    setSelectedId(null)
  }

  return (
    <>
      {!archive && (
        <section className="hero">
          <div className="hero-inner">
            <h1 className="hero-title">Report the problem.<br />Track the fix.</h1>
            <p className="hero-sub">
              Report broken equipment and facility issues on campus, then follow each report until it is resolved.
            </p>
            <div className="hero-actions">
              <button className="hero-btn solid" onClick={handleUpload}>Upload a report</button>
              <a className="hero-btn outline" href="#reports">Browse reports</a>
            </div>
          </div>
          <a className="hero-chevron" href="#reports" aria-label="Scroll to reports">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m5 9 7 7 7-7" />
            </svg>
          </a>
        </section>
      )}

      <SearchFilterBar
        search={search} setSearch={resetPage(setSearch)}
        status={status} setStatus={resetPage(setStatus)}
        building={building} setBuilding={resetPage(setBuilding)}
        hideStatus={archive}
      />

      <main className="page" id="reports">
        <div className="toolbar">
          <h2 className="section-title">{archive ? 'Archive: resolved issues' : 'Reported issues'}</h2>
          {!archive && <button className="btn-outline" onClick={handleUpload}>Upload a report</button>}
        </div>

        {loading ? (
          <p className="empty">Loading reports…</p>
        ) : loadError ? (
          <p className="form-error">{loadError}</p>
        ) : filtered.length === 0 ? (
          <p className="empty">{archive ? 'No resolved reports yet.' : 'No reports match your filters.'}</p>
        ) : (
          <>
            <div className="grid">
              {pageItems.map((r) => (
                <ReportCard key={r.id} report={r} onOpen={(rep) => setSelectedId(rep.id)} />
              ))}
            </div>
            <p className="page-info">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–{(currentPage - 1) * PAGE_SIZE + pageItems.length} of {filtered.length} reports
            </p>
            <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} />
          </>
        )}
      </main>

      <ReportModal
        report={selected}
        onClose={() => setSelectedId(null)}
        onUpdated={handleUpdated}
        onDeleted={handleDeleted}
      />
      {showForm && <ReportFormModal onClose={() => setShowForm(false)} onCreated={handleCreated} />}
    </>
  )
}
