import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function AdminDashboard() {
  const [pendingProviders, setPendingProviders] = useState([])
  const [allProviders, setAllProviders] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [allBookings, setAllBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProviders: 0,
    totalBookings: 0,
    pendingVerifications: 0,
    totalRevenue: 0
  })
  const [activeTab, setActiveTab] = useState('overview')
  const auth = useAuth()

  async function loadData() {
    setLoading(true)
    try {
      // Load all data in parallel
      const [providersRes, usersRes, bookingsRes, pendingRes] = await Promise.all([
        api.get('/admin/providers'),
        api.get('/admin/users'),
        api.get('/admin/bookings'),
        api.get('/admin/providers/pending')
      ])

      setAllProviders(providersRes.data)
      setAllUsers(usersRes.data)
      setAllBookings(bookingsRes.data)
      setPendingProviders(pendingRes.data)

      // Calculate stats
      const totalRevenue = bookingsRes.data.reduce((sum, booking) => sum + (booking.amount || 0), 0)
      setStats({
        totalUsers: usersRes.data.length,
        totalProviders: providersRes.data.length,
        totalBookings: bookingsRes.data.length,
        pendingVerifications: pendingRes.data.length,
        totalRevenue: totalRevenue / 100 // Convert from cents to dollars
      })
    } catch (error) {
      console.error('Failed to load admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function verifyProvider(id) {
    try {
      await api.post(`/admin/providers/${id}/verify`)
      await loadData() // Reload data
    } catch (error) {
      console.error('Failed to verify provider:', error)
    }
  }

  async function rejectProvider(id, reason) {
    try {
      await api.post(`/admin/providers/${id}/reject`, { reason })
      await loadData() // Reload data
    } catch (error) {
      console.error('Failed to reject provider:', error)
    }
  }

  async function blockUser(userId, blocked) {
    try {
      await api.patch(`/admin/users/${userId}`, { blocked })
      await loadData() // Reload data
    } catch (error) {
      console.error('Failed to update user status:', error)
    }
  }

  useEffect(() => { 
    if (auth.role === 'admin') {
      loadData() 
    }
  }, [auth.role])

  if (auth.role !== 'admin') {
    return <div className="admin-access-denied">Access Denied</div>
  }

  if (loading) {
    return <div className="admin-loading">Loading admin dashboard...</div>
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Manage users, providers, and monitor platform activity</p>
      </div>

      {/* Stats Overview */}
      <div className="admin-stats">
        <div className="stat-card">
          <h3>Total Users</h3>
          <p className="stat-number">{stats.totalUsers}</p>
        </div>
        <div className="stat-card">
          <h3>Total Providers</h3>
          <p className="stat-number">{stats.totalProviders}</p>
        </div>
        <div className="stat-card">
          <h3>Total Bookings</h3>
          <p className="stat-number">{stats.totalBookings}</p>
        </div>
        <div className="stat-card">
          <h3>Pending Verifications</h3>
          <p className="stat-number warning">{stats.pendingVerifications}</p>
        </div>
        <div className="stat-card">
          <h3>Total Revenue</h3>
          <p className="stat-number">${stats.totalRevenue.toFixed(2)}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button 
          className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab-button ${activeTab === 'providers' ? 'active' : ''}`}
          onClick={() => setActiveTab('providers')}
        >
          Providers ({pendingProviders.length} pending)
        </button>
        <button 
          className={`tab-button ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users
        </button>
        <button 
          className={`tab-button ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          Bookings
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <h2>Platform Overview</h2>
            <div className="overview-grid">
              <div className="overview-card">
                <h3>Recent Activity</h3>
                <div className="activity-list">
                  {allBookings.slice(0, 5).map(booking => (
                    <div key={booking._id} className="activity-item">
                      <span>New booking: ${(booking.amount / 100).toFixed(2)}</span>
                      <small>{new Date(booking.createdAt).toLocaleDateString()}</small>
                    </div>
                  ))}
                </div>
              </div>
              <div className="overview-card">
                <h3>Provider Categories</h3>
                <div className="category-stats">
                  {Object.entries(
                    allProviders.reduce((acc, provider) => {
                      acc[provider.category] = (acc[provider.category] || 0) + 1
                      return acc
                    }, {})
                  ).map(([category, count]) => (
                    <div key={category} className="category-stat">
                      <span>{category}</span>
                      <span>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'providers' && (
          <div className="providers-tab">
            <h2>Provider Management</h2>
            
            {/* Pending Verifications */}
            <div className="verification-section">
              <h3>Pending Verifications ({pendingProviders.length})</h3>
              {pendingProviders.length === 0 ? (
                <p>No providers pending verification</p>
              ) : (
                <div className="provider-list">
                  {pendingProviders.map(provider => (
                    <div key={provider._id} className="provider-card pending">
                      <div className="provider-info">
                        <h4>{provider.category}</h4>
                        <p><strong>User:</strong> {provider.userId?.name || 'Unknown'}</p>
                        <p><strong>Email:</strong> {provider.userId?.email || 'Unknown'}</p>
                        <p><strong>Phone:</strong> {provider.phone || 'Not provided'}</p>
                        <p><strong>Description:</strong> {provider.description || 'No description'}</p>
                        <p><strong>Location:</strong> {provider.location?.coordinates?.join(', ') || 'Not set'}</p>
                      </div>
                      
                      <div className="provider-actions">
                        {provider.idDocumentUrl && (
                          <a 
                            href={provider.idDocumentUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="btn btn-outline"
                          >
                            View ID Document
                          </a>
                        )}
                        <button 
                          onClick={() => verifyProvider(provider._id)}
                          className="btn btn-success"
                        >
                          Approve
                        </button>
                        <button 
                          onClick={() => rejectProvider(provider._id, 'Documentation insufficient')}
                          className="btn btn-danger"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* All Providers */}
            <div className="all-providers-section">
              <h3>All Providers ({allProviders.length})</h3>
              <div className="provider-list">
                {allProviders.map(provider => (
                  <div key={provider._id} className={`provider-card ${provider.verified ? 'verified' : 'unverified'}`}>
                    <div className="provider-info">
                      <h4>
                        {provider.category}
                        {provider.verified && <span className="verified-badge">✓ Verified</span>}
                      </h4>
                      <p><strong>User:</strong> {provider.userId?.name || 'Unknown'}</p>
                      <p><strong>Status:</strong> {provider.verified ? 'Verified' : 'Unverified'}</p>
                      <p><strong>Available:</strong> {provider.available ? 'Yes' : 'No'}</p>
                      <p><strong>Rating:</strong> {provider.rating || 'No ratings'}</p>
                    </div>
                    
                    <div className="provider-actions">
                      {!provider.verified && (
                        <button 
                          onClick={() => verifyProvider(provider._id)}
                          className="btn btn-success"
                        >
                          Verify
                        </button>
                      )}
                      <button 
                        onClick={() => blockUser(provider.userId?._id, !provider.userId?.blocked)}
                        className={`btn ${provider.userId?.blocked ? 'btn-success' : 'btn-danger'}`}
                      >
                        {provider.userId?.blocked ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="users-tab">
            <h2>User Management</h2>
            <div className="user-list">
              {allUsers.map(user => (
                <div key={user._id} className={`user-card ${user.blocked ? 'blocked' : ''}`}>
                  <div className="user-info">
                    <h4>{user.name}</h4>
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>Role:</strong> {user.role}</p>
                    <p><strong>Joined:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
                    {user.blocked && <span className="blocked-badge">Blocked</span>}
                  </div>
                  
                  <div className="user-actions">
                    <button 
                      onClick={() => blockUser(user._id, !user.blocked)}
                      className={`btn ${user.blocked ? 'btn-success' : 'btn-danger'}`}
                    >
                      {user.blocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="bookings-tab">
            <h2>Booking Management</h2>
            <div className="booking-list">
              {allBookings.map(booking => (
                <div key={booking._id} className="booking-card">
                  <div className="booking-info">
                    <h4>Booking #{booking._id.slice(-6)}</h4>
                    <p><strong>User:</strong> {booking.userId?.name || 'Unknown'}</p>
                    <p><strong>Provider:</strong> {booking.providerId?.category || 'Unknown'}</p>
                    <p><strong>Amount:</strong> ${(booking.amount / 100).toFixed(2)}</p>
                    <p><strong>Status:</strong> {booking.status}</p>
                    <p><strong>Created:</strong> {new Date(booking.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


