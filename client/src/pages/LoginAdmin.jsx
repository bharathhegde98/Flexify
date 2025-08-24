import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginAdmin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const nav = useNavigate()
  const auth = useAuth()

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    
    try {
      const res = await auth.login(email, password)
      if (res.role !== 'admin') throw new Error('Not an admin')
      nav('/dashboard/admin')
    } catch (e) {
      setError('Invalid admin credentials. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="form-container fade-in">
      <div style={{ 
        background: '#fef2f2', 
        border: '1px solid #fecaca', 
        borderRadius: '0.5rem', 
        padding: '1rem', 
        marginBottom: '1.5rem',
        textAlign: 'center'
      }}>
        <p style={{ color: '#dc2626', fontWeight: '600', margin: 0 }}>
          ⚠️ Developer Access Only
        </p>
        <p style={{ color: '#991b1b', fontSize: '0.875rem', margin: '0.5rem 0 0 0' }}>
          This admin panel is restricted to authorized developers only.
        </p>
      </div>
      
      <h1 className="form-title">Admin Login</h1>
      <p className="text-center mb-4" style={{ color: '#64748b' }}>
        System administrator access
      </p>
      
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="email" className="form-label">Admin Email</label>
          <input
            id="email"
            type="email"
            className="form-input"
            placeholder="Enter admin email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="password" className="form-label">Admin Password</label>
          <input
            id="password"
            type="password"
            className="form-input"
            placeholder="Enter admin password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
        
        {error && <div className="error-message">{error}</div>}
        
        <button 
          type="submit" 
          className="form-submit"
          disabled={isLoading}
          style={{ backgroundColor: '#dc2626' }}
        >
          {isLoading ? 'Authenticating...' : 'Admin Access'}
        </button>
      </form>
      
      <div className="form-footer">
        <p>Return to <Link to="/">main page</Link></p>
      </div>
    </div>
  )
}


