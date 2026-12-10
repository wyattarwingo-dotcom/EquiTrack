import { useState } from 'react'
import { api } from '../api'
import { BUILDING_INFO, MAX_LOCATION_LENGTH, OTHER } from '../data/constants'
import BuildingOptions from './BuildingOptions'
import useEscape from '../hooks/useEscape'

const MAX_MB = 5
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export default function ReportFormModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', building: '', otherBuilding: '', room: '', problem: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEscape(onClose)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const pickFile = (e) => {
    const picked = e.target.files[0]
    if (!picked) return
    if (!ALLOWED.includes(picked.type)) {
      setError('Image must be a JPG, PNG, WEBP or GIF.')
      e.target.value = ''
      return
    }
    if (picked.size > MAX_MB * 1024 * 1024) {
      setError(`Image must be ${MAX_MB} MB or smaller.`)
      e.target.value = ''
      return
    }
    setError('')
    if (preview) URL.revokeObjectURL(preview)
    setFile(picked)
    setPreview(URL.createObjectURL(picked)) // temporary local URL, just for the preview
  }

  const removeFile = () => {
    URL.revokeObjectURL(preview)
    setFile(null)
    setPreview('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const isOther = form.building === OTHER
    const location = isOther ? form.otherBuilding.trim() : form.building
    if (!form.title.trim() || !location || !form.room.trim() || !form.problem.trim()) {
      setError(isOther && !location ? 'Please type where you found the equipment.' : 'Please fill in every field.')
      return
    }
    setError('')
    setBusy(true)
    try {
      const data = new FormData()
      data.append('title', form.title)
      data.append('building', location) // the chosen building, or the text typed under "Others…"
      data.append('room', form.room)
      data.append('problem', form.problem)
      if (file) data.append('image', file)
      onCreated(await api.post('/reports', data))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h2>Report a problem</h2>

        <form onSubmit={handleSubmit} noValidate className="report-form">
          <label>
            Title
            <input type="text" value={form.title} onChange={set('title')} placeholder="e.g. Broken chair" maxLength={120} />
          </label>
          <label>
            Building
            <select value={form.building} onChange={set('building')}>
              <option value="">Choose a building</option>
              <BuildingOptions />
            </select>
            {BUILDING_INFO[form.building] && <small className="field-note">{BUILDING_INFO[form.building]}</small>}
          </label>
          {form.building === OTHER && (
            <label>
              Where did you find it?
              <input
                type="text" value={form.otherBuilding} onChange={set('otherBuilding')}
                placeholder="e.g. Covered court, parking area" maxLength={MAX_LOCATION_LENGTH}
              />
            </label>
          )}
          <label>
            Room / location
            <input type="text" value={form.room} onChange={set('room')} placeholder="e.g. Room 201" maxLength={80} />
          </label>
          <label>
            What's the problem?
            <textarea rows={4} value={form.problem} onChange={set('problem')} placeholder="Describe what's wrong" />
          </label>

          <div className="photo-field">
            <span className="photo-label">Photo (optional, up to {MAX_MB} MB)</span>
            {file && preview ? (
              <div className="photo-preview">
                <img src={preview} alt="Preview of the selected photo" />
                <button type="button" className="photo-remove" onClick={removeFile}>Remove</button>
              </div>
            ) : (
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickFile} />
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="btn-block" disabled={busy}>
            {busy ? 'Submitting…' : 'Submit report'}
          </button>
        </form>
      </div>
    </div>
  )
}
