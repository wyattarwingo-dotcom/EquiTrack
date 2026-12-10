import StatusBadge from './StatusBadge'
import { formatDate } from '../utils/formatDate'

export default function ReportCard({ report, onOpen }) {
  const hasImage = Boolean(report.image)

  return (
    <div className="card" onClick={() => onOpen(report)} role="button" tabIndex={0}
         onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(report)}>
      <div
        className={`card-top ${hasImage ? 'has-image' : ''}`}
        style={hasImage ? { backgroundImage: `url(${report.image})` } : undefined}
      >
        <StatusBadge status={report.status} />
        <h3 className="card-title">{report.title}</h3>
        <span className="card-hint">Click for Details</span>
      </div>
      <div className="card-footer">
        <span>📍 {report.room}</span>
        <span>📅 {formatDate(report.date)}</span>
      </div>
    </div>
  )
}
