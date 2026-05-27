import { Link, useNavigate } from 'react-router-dom'

export default function HeaderNav({ user, onLogout }) {
  const navigate = useNavigate()

  async function handleLogout() {
    await onLogout()
    navigate('/')
  }

  return (
    <header className="topbar">
      <Link to="/" className="brand">StudyPlan</Link>
      <nav className="nav-actions" aria-label="Main navigation">
        {user ? (
          <>
            <span className="user-pill">{user.name} ({user.username})</span>
            <button type="button" className="button button-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="button button-primary">Login</Link>
        )}
      </nav>
    </header>
  )
}
