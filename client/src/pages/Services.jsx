import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Services() {
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    verified: false,
    available: false,
    minRating: 0,
    maxDistance: 50
  })
  const [sortBy, setSortBy] = useState('nearest')
  const [userLocation, setUserLocation] = useState(null)
  const [showFilters, setShowFilters] = useState(false)
  const { category } = useParams()
  const { role } = useAuth()

  console.log('Services component rendered, category:', category)

  const serviceCategories = [
    { id: 'all', name: 'All Services', icon: '🔍' },
    { id: 'driver', name: 'Drivers', icon: '🚗' },
    { id: 'cook', name: 'Cooks', icon: '👨‍🍳' },
    { id: 'plumber', name: 'Plumbers', icon: '🔧' },
    { id: 'electrician', name: 'Electricians', icon: '⚡' },
    { id: 'cleaner', name: 'Cleaners', icon: '🧹' },
    { id: 'maid', name: 'Maids', icon: '👩‍💼' }
  ]

  useEffect(() => {
    fetchProviders()
    getUserLocation()
  }, [])

  useEffect(() => {
    if (category) {
      console.log('Category changed to:', category)
    }
  }, [category])

  async function getUserLocation() {
    if (navigator.geolocation) {
      try {
        const position = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000
          })
        })
        
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
      } catch (error) {
        console.log('Location access denied or failed:', error)
      }
    }
  }

  async function fetchProviders() {
    try {
      setLoading(true)
      setError('')
      console.log('Fetching providers...')
      
      // Try to fetch all providers first
      const { data } = await api.get('/providers')
      console.log('Providers fetched:', data)
      setProviders(data || [])
    } catch (error) {
      console.error('Error fetching providers:', error)
      setError('Failed to load service providers. Please try again.')
      setProviders([])
    } finally {
      setLoading(false)
    }
  }

  // Calculate distance between two points
  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371 // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  // Filter and sort providers
  const filteredAndSortedProviders = providers
    .filter(provider => {
      // Category filter
      if (category && category !== 'all' && provider.category !== category) {
        return false
      }
      
      // Verification filter
      if (filters.verified && !provider.verified) {
        return false
      }
      
      // Availability filter
      if (filters.available && !provider.available) {
        return false
      }
      
      // Rating filter
      if (filters.minRating > 0 && (!provider.rating || provider.rating < filters.minRating)) {
        return false
      }
      
      // Distance filter
      if (filters.maxDistance < 50 && userLocation && provider.location?.coordinates) {
        const distance = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          provider.location.coordinates[1],
          provider.location.coordinates[0]
        )
        if (distance > filters.maxDistance) {
          return false
        }
      }
      
      return true
    })
    .map(provider => {
      // Add distance calculation for sorting
      let distance = null
      if (userLocation && provider.location?.coordinates) {
        distance = calculateDistance(
          userLocation.lat,
          userLocation.lng,
          provider.location.coordinates[1],
          provider.location.coordinates[0]
        )
      }
      return { ...provider, distance }
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'nearest':
          if (a.distance === null && b.distance === null) return 0
          if (a.distance === null) return 1
          if (b.distance === null) return -1
          return a.distance - b.distance
        case 'highest-rated':
          if (!a.rating && !b.rating) return 0
          if (!a.rating) return 1
          if (!b.rating) return -1
          return b.rating - a.rating
        case 'verified-first':
          if (a.verified === b.verified) return 0
          return a.verified ? -1 : 1
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt)
        default:
          return 0
      }
    })

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1 className="dashboard-title">Finding Services...</h1>
          <p className="dashboard-subtitle">Loading service providers in your area</p>
        </div>
        <div style={{ textAlign: 'center', padding: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
          <div>Searching for the best service providers...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">🔍 Find Service Providers</h1>
        <p className="dashboard-subtitle">Discover and book trusted professionals in your area</p>
        <p style={{ color: '#666', fontSize: '0.9rem' }}>✅ If you can see this, the Services page is working!</p>
      </div>

      {/* Category Quick Links */}
      <div className="category-links">
        {serviceCategories.slice(1, 7).map(cat => (
          <Link
            key={cat.id}
            to={`/services/${cat.id}`}
            className={`category-link ${category === cat.id ? 'active' : ''}`}
          >
            <span className="category-icon">{cat.icon}</span>
            <span className="category-name">{cat.name}</span>
          </Link>
        ))}
      </div>

      {/* Advanced Filters and Sorting */}
      <div className="search-controls">
        <div className="filter-toggle">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className="btn btn-outline"
          >
            {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>
        
        <div className="sort-controls">
          <label htmlFor="sort-select">Sort by:</label>
          <select 
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="nearest">Nearest First</option>
            <option value="highest-rated">Highest Rated</option>
            <option value="verified-first">Verified First</option>
            <option value="newest">Newest First</option>
          </select>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="filter-panel">
          <div className="filter-group">
            <label>
              <input
                type="checkbox"
                checked={filters.verified}
                onChange={(e) => setFilters(prev => ({ ...prev, verified: e.target.checked }))}
              />
              Show only verified providers
            </label>
          </div>
          
          <div className="filter-group">
            <label>
              <input
                type="checkbox"
                checked={filters.available}
                onChange={(e) => setFilters(prev => ({ ...prev, available: e.target.checked }))}
              />
              Show only available providers
            </label>
          </div>
          
          <div className="filter-group">
            <label htmlFor="min-rating">Minimum Rating:</label>
            <select
              id="min-rating"
              value={filters.minRating}
              onChange={(e) => setFilters(prev => ({ ...prev, minRating: Number(e.target.value) }))}
              className="filter-select"
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4+ Stars</option>
              <option value={4.5}>4.5+ Stars</option>
            </select>
          </div>
          
          <div className="filter-group">
            <label htmlFor="max-distance">Max Distance (km):</label>
            <select
              id="max-distance"
              value={filters.maxDistance}
              onChange={(e) => setFilters(prev => ({ ...prev, maxDistance: Number(e.target.value) }))}
              className="filter-select"
            >
              <option value={5}>5 km</option>
              <option value={10}>10 km</option>
              <option value={25}>25 km</option>
              <option value={50}>50 km</option>
            </select>
          </div>
          
          {userLocation && (
            <div className="location-info">
              📍 Using your location: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
            </div>
          )}
        </div>
      )}

      {/* Results Summary */}
      <div className="results-summary">
        <h3>Found {filteredAndSortedProviders.length} service provider{filteredAndSortedProviders.length !== 1 ? 's' : ''}</h3>
        {category && category !== 'all' && (
          <p>Showing {serviceCategories.find(cat => cat.id === category)?.name}</p>
        )}
        {filters.verified && <span className="filter-badge">✓ Verified Only</span>}
        {filters.available && <span className="filter-badge">🟢 Available Only</span>}
        {filters.minRating > 0 && <span className="filter-badge">⭐ {filters.minRating}+ Rating</span>}
        {filters.maxDistance < 50 && <span className="filter-badge">📍 Within {filters.maxDistance}km</span>}
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          {error}
          <button onClick={fetchProviders} className="btn btn-primary" style={{ marginLeft: '1rem' }}>
            Retry
          </button>
        </div>
      )}

      {/* Service Providers Grid */}
      {filteredAndSortedProviders.length > 0 ? (
        <div className="providers-grid">
          {filteredAndSortedProviders.map(provider => (
            <div key={provider._id} className={`provider-card ${provider.verified ? 'verified' : ''}`}>
              <div className="provider-header">
                <div className="provider-icon">
                  {serviceCategories.find(cat => cat.id === provider.category)?.icon || '🔧'}
                </div>
                <div className="provider-info">
                  <h3 className="provider-name">{provider.name || 'Service Provider'}</h3>
                  <div className="provider-category">
                    {provider.category?.charAt(0).toUpperCase() + provider.category?.slice(1)}
                  </div>
                  <div className="provider-status">
                    {provider.verified ? (
                      <span className="status-verified">✅ Verified</span>
                    ) : (
                      <span className="status-pending">⏳ Pending Verification</span>
                    )}
                    {provider.available ? (
                      <span className="status-available">🟢 Available</span>
                    ) : (
                      <span className="status-unavailable">🔴 Unavailable</span>
                    )}
                  </div>
                  {provider.rating && (
                    <div className="provider-rating">
                      {'⭐'.repeat(Math.floor(provider.rating))}
                      {provider.rating % 1 !== 0 && '⭐'}
                      <span className="rating-text">({provider.rating.toFixed(1)})</span>
                    </div>
                  )}
                </div>
              </div>
              
              {provider.description && (
                <p className="provider-description">{provider.description}</p>
              )}
              
              <div className="provider-details">
                {provider.location?.coordinates && (
                  <div className="provider-location">
                    📍 {provider.location.coordinates[1].toFixed(4)}, {provider.location.coordinates[0].toFixed(4)}
                    {provider.distance && (
                      <span className="distance-info"> ({provider.distance.toFixed(1)} km away)</span>
                    )}
                  </div>
                )}
                
                {provider.phone && (
                  <div className="provider-phone">
                    📞 {provider.phone}
                  </div>
                )}
              </div>
              
              <div className="provider-actions">
                <Link 
                  to={`/booking/${provider._id}`}
                  className="btn btn-primary"
                  style={{ width: '100%', textAlign: 'center' }}
                >
                  Book Service
                </Link>
                <Link 
                  to={`/provider/${provider._id}`}
                  className="btn btn-outline"
                  style={{ width: '100%', textAlign: 'center', marginTop: '0.5rem' }}
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-results">
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
          <h3>No service providers found</h3>
          <p>Try adjusting your filters or browse all services</p>
          <div className="no-results-actions">
            <button 
              onClick={() => setFilters({ verified: false, available: false, minRating: 0, maxDistance: 50 })}
              className="btn btn-outline"
            >
              Clear Filters
            </button>
            <Link to="/services" className="btn btn-primary">
              Browse All Services
            </Link>
          </div>
        </div>
      )}

      {/* Debug Information */}
      <div style={{ 
        marginTop: '2rem', 
        padding: '1rem', 
        background: '#f8fafc', 
        border: '1px solid #e2e8f0',
        borderRadius: '0.5rem',
        fontSize: '0.875rem'
      }}>
        <h4>Debug Info:</h4>
        <p>Total providers loaded: {providers.length}</p>
        <p>Filtered providers: {filteredAndSortedProviders.length}</p>
        <p>Selected category: {category || 'all'}</p>
        <p>Loading: {loading ? 'Yes' : 'No'}</p>
        <p>User location: {userLocation ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}` : 'Not available'}</p>
        <p>Active filters: {JSON.stringify(filters)}</p>
        <p>Sort by: {sortBy}</p>
      </div>
    </div>
  )
}
