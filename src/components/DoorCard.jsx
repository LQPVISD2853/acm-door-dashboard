import { useState } from 'react'

function DoorCard({ door, onAction }) {
  const [actionLoading, setActionLoading] = useState(null)
  const [actionResult, setActionResult] = useState(null)

  const handleAction = async (action) => {
    setActionLoading(action)
    setActionResult(null)

    const result = await onAction(door.dn, action)

    setActionLoading(null)
    setActionResult({
      success: result.success,
      message: result.success ? `${action} successful` : result.error
    })

    // Clear result after 3 seconds
    setTimeout(() => setActionResult(null), 3000)
  }

  // Get lock status icon and styling
  const getLockStatusDisplay = () => {
    switch (door.lockStatus) {
      case 'locked':
        return {
          icon: 'fa-solid fa-circle-check',
          className: 'lock-status-locked',
          text: 'Locked'
        }
      case 'unlocked':
        return {
          icon: 'fa-solid fa-lock-open',
          className: 'lock-status-unlocked',
          text: 'Unlocked'
        }
      case 'forced':
        return {
          icon: 'fa-solid fa-hand',
          className: 'lock-status-forced',
          text: 'Forced Open'
        }
      default:
        return {
          icon: 'fa-solid fa-circle-check',
          className: 'lock-status-locked',
          text: 'Locked'
        }
    }
  }

  const lockStatus = getLockStatusDisplay()

  return (
    <div className={`door-card ${door.installed ? 'installed' : 'not-installed'} ${door.lockStatus}`}>
      <div className="door-card-header">
        <div className="door-status">
          <span className={`status-dot ${door.installed ? 'online' : 'offline'}`}></span>
          <span className="status-text">{door.installed ? 'Installed' : 'Not Installed'}</span>
        </div>
        <span className="door-id">#{door.id}</span>
      </div>

      <div className="door-card-body">
        <div className="door-name-row">
          <h3 className="door-name">{door.name}</h3>
          <div className={`lock-status-badge ${lockStatus.className}`}>
            <i className={lockStatus.icon}></i>
            <span>{lockStatus.text}</span>
          </div>
        </div>
        {door.location && (
          <p className="door-location">
            <i className="fa-solid fa-location-dot"></i>
            {door.location}
          </p>
        )}
        {door.altName && (
          <p className="door-alt-name">{door.altName}</p>
        )}
      </div>

      <div className="door-card-details">
        <div className="detail">
          <span className="detail-label">Address</span>
          <span className="detail-value">{door.address}</span>
        </div>
        <div className="detail">
          <span className="detail-label">Access Time</span>
          <span className="detail-value">{door.accessTime}s</span>
        </div>
      </div>

      {actionResult && (
        <div className={`action-result ${actionResult.success ? 'success' : 'error'}`}>
          {actionResult.message}
        </div>
      )}

      <div className="door-card-actions">
        <button
          className="action-btn grant"
          onClick={() => handleAction('grant')}
          disabled={actionLoading || !door.installed}
          title="Grant access (pulse door open)"
        >
          {actionLoading === 'grant' ? (
            <i className="fa-solid fa-spinner fa-spin"></i>
          ) : (
            <i className="fa-solid fa-door-open"></i>
          )}
          Grant
        </button>
        <button
          className="action-btn lock"
          onClick={() => handleAction('lock')}
          disabled={actionLoading || !door.installed}
          title="Lock the door"
        >
          {actionLoading === 'lock' ? (
            <i className="fa-solid fa-spinner fa-spin"></i>
          ) : (
            <i className="fa-solid fa-lock"></i>
          )}
          Lock
        </button>
        <button
          className="action-btn unlock"
          onClick={() => handleAction('unlock')}
          disabled={actionLoading || !door.installed}
          title="Unlock the door"
        >
          {actionLoading === 'unlock' ? (
            <i className="fa-solid fa-spinner fa-spin"></i>
          ) : (
            <i className="fa-solid fa-lock-open"></i>
          )}
          Unlock
        </button>
        <button
          className="action-btn restore"
          onClick={() => handleAction('restore')}
          disabled={actionLoading || !door.installed}
          title="Restore to normal mode"
        >
          {actionLoading === 'restore' ? (
            <i className="fa-solid fa-spinner fa-spin"></i>
          ) : (
            <i className="fa-solid fa-rotate-left"></i>
          )}
          Restore
        </button>
      </div>
    </div>
  )
}

export default DoorCard
