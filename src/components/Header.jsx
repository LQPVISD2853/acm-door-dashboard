function Header({ isAuthenticated, serverName, onLogout, onRefresh }) {
  return (
    <header className="header">
      <div className="header-left">
        <h1 className="logo">
          <i className="fa-solid fa-door-closed"></i>
          ACM Door Dashboard
        </h1>
        {isAuthenticated && serverName && (
          <span className="server-badge">
            <i className="fa-solid fa-server"></i>
            Connected to: {serverName}
          </span>
        )}
      </div>

      {isAuthenticated && (
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={onRefresh}>
            <i className="fa-solid fa-arrows-rotate"></i>
            Refresh
          </button>
          <button className="btn btn-outline" onClick={onLogout}>
            <i className="fa-solid fa-right-from-bracket"></i>
            Logout
          </button>
        </div>
      )}
    </header>
  )
}

export default Header
