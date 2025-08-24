import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './providerLogin.css';

export default function LoginProvider() {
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
      if (res.role !== 'provider') throw new Error('Not a provider')
      nav('/dashboard/provider')
    } catch (e) {
      setError('Invalid credentials or account type. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="form-container fade-in">
      <h1 className="form-title">Provider Login</h1>
      <p className="text-center mb-4" style={{ color: '#64748b' }}>
        Sign in to your provider account to manage services
      </p>
      
      <form onSubmit={onSubmit}>
        <div className="form-group">
          <label htmlFor="email" className="form-label">Email Address</label>
          <input
            id="email"
            type="email"
            className="form-input"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            id="password"
            type="password"
            className="form-input"
            placeholder="Enter your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>
        
        {error && <div className="error-message">{error}</div>}
        
        <button 
          type="submit" 
          className="form-submit btn btn-primary"
          disabled={isLoading}
        >
          {isLoading ? 'Signing In...' : 'Sign In as Provider'}
        </button>
      </form>
      
      <div className="form-footer">
        <p>Don't have a provider account? <Link to="/register/provider">Sign up here</Link></p>
      </div>
    </div>
  )
}


