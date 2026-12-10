import { CAMPUSES, OTHER } from '../data/constants'

// Grouped <option> list shared by the filter bar and the report form
export default function BuildingOptions() {
  return (
    <>
      {CAMPUSES.map((campus) => (
        <optgroup key={campus.name} label={campus.name}>
          {campus.buildings.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
        </optgroup>
      ))}
      <option value={OTHER}>Others…</option>
    </>
  )
}
