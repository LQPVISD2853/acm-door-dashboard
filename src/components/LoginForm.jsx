import { useState } from 'react'

const ACM_SERVER = '10.1.50.100'

function LoginForm({ onLogin, loading, error }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    onLogin(ACM_SERVER, username, password)
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <i className="fa-solid fa-lock login-icon"></i>
          <h2>Connect to ACM Server</h2>
          <p>Enter your Avigilon ACM credentials</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="server">ACM Server Address</label>
            <input
              id="server"
              type="text"
              value={ACM_SERVER}
              disabled
              className="input-disabled"
            />
          </div>

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <div className="form-error"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i>
                Connecting...
              </>
            ) : (
              <>
                <i className="fa-solid fa-right-to-bracket"></i>
                Connect
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}

export default LoginForm
