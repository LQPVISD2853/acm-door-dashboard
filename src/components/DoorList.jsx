import DoorCard from './DoorCard'

function DoorList({ doors, loading, onAction }) {
  if (loading && doors.length === 0) {
    return (
      <div className="loading-container">
        <span className="spinner spinner-large"></span>
        <p>Loading doors...</p>
      </div>
    )
  }

  if (doors.length === 0) {
    return (
      <div className="empty-state">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
          <rect x="3" y="3" width="7" height="9" />
          <rect x="14" y="3" width="7" height="9" />
          <rect x="3" y="14" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
        </svg>
        <h3>No Doors Found</h3>
        <p>No doors are configured in your ACM system.</p>
      </div>
    )
  }

  const installedDoors = doors.filter(d => d.installed)
  const offlineDoors = doors.filter(d => !d.installed)

  return (
    <div className="door-list-container">
      <div className="door-stats">
        <div className="stat">
          <span className="stat-value">{doors.length}</span>
          <span className="stat-label">Total Doors</span>
        </div>
        <div className="stat stat-online">
          <span className="stat-value">{installedDoors.length}</span>
          <span className="stat-label">Installed</span>
        </div>
        <div className="stat stat-offline">
          <span className="stat-value">{offlineDoors.length}</span>
          <span className="stat-label">Not Installed</span>
        </div>
      </div>

      <div className="door-grid">
        {doors.map((door) => (
          <DoorCard key={door.dn} door={door} onAction={onAction} />
        ))}
      </div>
    </div>
  )
}

export default DoorList
