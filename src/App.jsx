import { useState, useEffect } from 'react'
import axios from 'axios'
import LoginForm from './components/LoginForm'
import DoorList from './components/DoorList'
import Header from './components/Header'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [doors, setDoors] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [serverName, setServerName] = useState('')

  const handleLogin = async (server, username, password) => {
    setLoading(true)
    setError(null)

    try {
      await axios.post('/api/login', { server, username, password })
      setServerName(server)
      setIsAuthenticated(true)
      await fetchDoors()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to connect to ACM server')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await axios.post('/api/logout')
    } catch (err) {
      console.error('Logout error:', err)
    }
    setIsAuthenticated(false)
    setDoors([])
    setServerName('')
  }

  // Poll for door status updates every 5 seconds when authenticated
  useEffect(() => {
    if (!isAuthenticated) return

    const pollInterval = setInterval(() => {
      fetchDoors()
    }, 5000)

    return () => clearInterval(pollInterval)
  }, [isAuthenticated])

  const fetchDoors = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await axios.get('/api/doors')
      setDoors(response.data.doors)
    } catch (err) {
      if (err.response?.status === 401) {
        setIsAuthenticated(false)
      }
      setError(err.response?.data?.error || 'Failed to fetch doors')
    } finally {
      setLoading(false)
    }
  }

  const handleDoorAction = async (doorDn, action) => {
    try {
      await axios.post(`/api/doors/${encodeURIComponent(doorDn)}/action`, { action })
      // Refresh door list after action
      setTimeout(fetchDoors, 1000)
      return { success: true }
    } catch (err) {
      return { success: false, error: err.response?.data?.error || 'Action failed' }
    }
  }

  return (
    <div className="app">
      <Header
        isAuthenticated={isAuthenticated}
        serverName={serverName}
        onLogout={handleLogout}
        onRefresh={fetchDoors}
      />

      <main className="main-content">
        {!isAuthenticated ? (
          <LoginForm onLogin={handleLogin} loading={loading} error={error} />
        ) : (
          <>
            {error && <div className="error-banner">{error}</div>}
            <DoorList
              doors={doors}
              loading={loading}
              onAction={handleDoorAction}
            />
          </>
        )}
      </main>
    </div>
  )
}

export default App
