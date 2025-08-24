import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import MapLeaflet from './pages/MapLeaflet'
import MapGoogle from './pages/MapGoogle'
import LoginAdmin from './pages/LoginAdmin'
import LoginProvider from './pages/LoginProvider'
import LoginUser from './pages/LoginUser'
import ProtectedRoute from './components/ProtectedRoute'
import AdminDashboard from './pages/AdminDashboard'
import ProviderDashboard from './pages/ProviderDashboard'
import Booking from './pages/Booking'
import UserBookings from './pages/UserBookings'
import UserBooking from './pages/UserBooking'
import ProviderBookings from './pages/ProviderBookings'
import RegisterUser from './pages/RegisterUser'
import RegisterProvider from './pages/RegisterProvider'
import Services from './pages/Services'
import NavBar from './components/NavBar'
import './App.css'

function Home() {
  return (
    <div className="home-container">
      <div className="hero-section">
        <h1 className="hero-title">Flexify</h1>
        <p className="hero-subtitle">Find and book the best service providers in your area</p>
        
        <div className="cta-buttons">
          <Link 
            to="/services" 
            className="btn btn-secondary"
          >
            Browse Services
          </Link>
          <Link 
            to="/map" 
            className="btn btn-secondary"
          >
            Explore Map
          </Link>
          

        </div>
      </div>

      <div className="features-section">
        <h2>Why Choose Flexify?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">📍</div>
            <h3>Local Services</h3>
            <p>Find verified service providers in your neighborhood</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">⭐</div>
            <h3>Verified Providers</h3>
            <p>All providers are thoroughly vetted and reviewed</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💳</div>
            <h3>Secure Booking</h3>
            <p>Book services safely with our secure payment system</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📱</div>
            <h3>Easy Management</h3>
            <p>Manage your bookings and services effortlessly</p>
          </div>
        </div>
      </div>

      <div className="cta-section">
        <h2>Ready to Get Started?</h2>
        <p>Join thousands of users who trust Flexify</p>
        <div className="cta-buttons">
          <Link to="/booking/new" className="btn btn-outline">Book Now</Link>
          <Link to="/register/user" className="btn btn-outline">Sign Up as User</Link>
          <Link to="/register/provider" className="btn btn-outline">Become a Provider</Link>
        </div>
      </div>

      {/* Quick Service Categories */}
      <div className="quick-services">
        <h2>Popular Services</h2>
        <div className="service-categories">
          <Link to="/services/driver" className="service-category">
            <span className="service-icon">🚗</span>
            <span>Drivers</span>
          </Link>
          <Link to="/services/cook" className="service-category">
            <span className="service-icon">👨‍🍳</span>
            <span>Cooks</span>
          </Link>
          <Link to="/services/plumber" className="service-category">
            <span className="service-icon">🔧</span>
            <span>Plumbers</span>
          </Link>
          <Link to="/services/electrician" className="service-category">
            <span className="service-icon">⚡</span>
            <span>Electricians</span>
          </Link>
          <Link to="/services/cleaner" className="service-category">
            <span className="service-icon">🧹</span>
            <span>Cleaners</span>
          </Link>
          <Link to="/services/maid" className="service-category">
            <span className="service-icon">👩‍💼</span>
            <span>Maids</span>
          </Link>
        </div>
        <div className='quick-service-links' style={{ textAlign: 'center', marginTop: '2rem' }}>
          <Link to="/booking/new" className="btn btn-primary">Book a Service Now</Link>
          <Link to="/services" className="btn btn-outline">View All Services</Link>
        </div>
      </div>
    </div>
  )
}

function LoginPage({ role }) {
  return (
    <div style={{ padding: 24 }}>
      <h3>{role} Login</h3>
      {/* TODO: implement forms and API calls */}
    </div>
  )
}

function Dashboard({ role }) {
  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Welcome to Your Dashboard</h1>
        <p className="dashboard-subtitle">Manage your account and services</p>
      </div>
      
      <div className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Profile Information</h3>
          <p>Update your personal details and preferences</p>
          <button className="btn btn-outline">Edit Profile</button>
        </div>
        
        <div className="dashboard-card">
          <h3>Recent Activity</h3>
          <p>View your latest bookings and interactions</p>
          <button className="btn btn-outline">View Activity</button>
        </div>
        
        <div className="dashboard-card">
          <h3>Settings</h3>
          <p>Configure your account settings and notifications</p>
          <button className="btn btn-outline">Manage Settings</button>
        </div>
      </div>
    </div>
  )
}

function MapPage() {
  console.log('MapPage component rendered')
  return (
    <div style={{ padding: 24 }}>
      <h3>🗺️ Interactive Map</h3>
      <p style={{ marginBottom: '1rem', color: '#666' }}>This is the map page - if you can see this, routing is working!</p>
      <div style={{ border: '2px solid #e2e8f0', borderRadius: '8px', marginTop: '16px' }}>
        <MapLeaflet />
      </div>
      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <button 
          onClick={() => window.history.back()} 
          className="btn btn-outline"
        >
          ← Go Back
        </button>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <NavBar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register/user" element={<RegisterUser />} />
            <Route path="/register/provider" element={<RegisterProvider />} />
            <Route path="/login/user" element={<LoginUser />} />
            <Route path="/login/provider" element={<LoginProvider />} />
            <Route path="/login/admin" element={<LoginAdmin />} />
            <Route path="/dashboard/user" element={<ProtectedRoute allow={["user"]}><Dashboard role="User" /></ProtectedRoute>} />
            <Route path="/dashboard/provider" element={<ProtectedRoute allow={["provider"]}><ProviderDashboard /></ProtectedRoute>} />
            <Route path="/dashboard/admin" element={<ProtectedRoute allow={["admin"]}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/map-google" element={<MapGoogle />} />
            <Route path="/bookings" element={<ProtectedRoute allow={["user"]}><UserBookings /></ProtectedRoute>} />
            <Route path="/booking/new" element={<ProtectedRoute allow={["user"]}><UserBooking /></ProtectedRoute>} />
            <Route path="/provider/bookings" element={<ProtectedRoute allow={["provider"]}><ProviderBookings /></ProtectedRoute>} />
            <Route path="/booking/:id" element={<ProtectedRoute allow={["user"]}><Booking /></ProtectedRoute>} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:category" element={<Services />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  )
}
