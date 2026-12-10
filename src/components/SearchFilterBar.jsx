import { STATUSES } from '../data/constants'
import BuildingOptions from './BuildingOptions'

export default function SearchFilterBar({ search, setSearch, status, setStatus, building, setBuilding, hideStatus }) {
  return (
    <div className="filter-bar">
      <div className="search">
        <span>🔍</span>
        <input
          type="text"
          placeholder="Browse Room..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="filters">
        {!hideStatus && (
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Status</option>
            {STATUSES.filter((s) => s !== 'Resolved').map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}

        <select value={building} onChange={(e) => setBuilding(e.target.value)}>
          <option value="">Building</option>
          <BuildingOptions />
        </select>
      </div>
    </div>
  )
}
