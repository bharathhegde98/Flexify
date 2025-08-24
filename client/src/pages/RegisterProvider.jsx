import { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import './WorkerRegistration.css'

export default function RegisterProvider() {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState({
    // Basic Information
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    category: '',
    description: '',
    
    // Profile Enrichment
    portfolio: [],
    certifications: [],
    languages: ['English'],
    
    // Verification
    idDocument: null,
    backgroundCheck: false,
    skillTestCompleted: false,
    
    // Availability
    availability: {
      monday: { morning: true, afternoon: true, evening: true },
      tuesday: { morning: true, afternoon: true, evening: true },
      wednesday: { morning: true, afternoon: true, evening: true },
      thursday: { morning: true, afternoon: true, evening: true },
      friday: { morning: true, afternoon: true, evening: true },
      saturday: { morning: true, afternoon: true, evening: false },
      sunday: { morning: false, afternoon: false, evening: false }
    },
    serviceRadius: 10,
    emergencyWork: false,
    emergencyCharge: 0,
    
    // Financial
    bankDetails: {
      accountNumber: '',
      ifscCode: '',
      accountHolderName: ''
    },
    upiId: '',
    
    // Preferences
    referralCode: '',
    membershipTier: 'basic',
    insuranceOpted: false
  })
  
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [skillTestScore, setSkillTestScore] = useState(0)
  const [showSkillTest, setShowSkillTest] = useState(false)
  const [trustScore, setTrustScore] = useState(0)
  
  const fileInputRef = useRef()
  const nav = useNavigate()
  const auth = useAuth()

  const totalSteps = 6

  const updateFormData = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const updateNestedFormData = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }))
  }

  const handleFileUpload = (type, files) => {
    const newFiles = Array.from(files).map(file => ({
      name: file.name,
      type: file.type,
      size: file.size,
      url: URL.createObjectURL(file)
    }))
    
    if (type === 'portfolio') {
      setFormData(prev => ({
        ...prev,
        portfolio: [...prev.portfolio, ...newFiles]
      }))
    } else if (type === 'certifications') {
      setFormData(prev => ({
        ...prev,
        certifications: [...prev.certifications, ...newFiles]
      }))
    }
  }

  const removeFile = (type, index) => {
    if (type === 'portfolio') {
      setFormData(prev => ({
        ...prev,
        portfolio: prev.portfolio.filter((_, i) => i !== index)
      }))
    } else if (type === 'certifications') {
      setFormData(prev => ({
        ...prev,
        certifications: prev.certifications.filter((_, i) => i !== index)
      }))
    }
  }

  const calculateTrustScore = () => {
    let score = 0
    if (formData.name) score += 10
    if (formData.phone) score += 10
    if (formData.category) score += 10
    if (formData.description) score += 10
    if (formData.portfolio.length > 0) score += 15
    if (formData.certifications.length > 0) score += 15
    if (formData.idDocument) score += 10
    if (formData.backgroundCheck) score += 10
    if (formData.skillTestCompleted) score += 10
    setTrustScore(score)
    return score
  }

  const handleSkillTest = () => {
    setShowSkillTest(true)
  }

  const submitSkillTest = (answers) => {
    // Simple skill test scoring
    let score = 0
    if (answers.q1 === 'correct') score += 25
    if (answers.q2 === 'correct') score += 25
    if (answers.q3 === 'correct') score += 25
    if (answers.q4 === 'correct') score += 25
    
    setSkillTestScore(score)
    updateFormData('skillTestCompleted', true)
    setShowSkillTest(false)
    calculateTrustScore()
  }

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long')
      return
    }
    
    setIsLoading(true)
    
    try {
      // Calculate final trust score
      const finalTrustScore = calculateTrustScore()
      
      const registrationData = {
        ...formData,
        trustScore: finalTrustScore,
        role: 'provider'
      }
      
      await api.post('/auth/register', registrationData)
      await auth.login(formData.email, formData.password)
      nav('/dashboard/provider')
    } catch (e) {
      setError('Registration failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const renderStepIndicator = () => (
    <div className="step-indicator">
      {[1, 2, 3, 4, 5, 6].map(step => (
        <div 
          key={step} 
          className={`step ${currentStep >= step ? 'active' : ''} ${currentStep === step ? 'current' : ''}`}
        >
          <div className="step-number">{step}</div>
          <div className="step-label">
            {step === 1 && 'Basic Info'}
            {step === 2 && 'Profile'}
            {step === 3 && 'Verification'}
            {step === 4 && 'Availability'}
            {step === 5 && 'Financial'}
            {step === 6 && 'Review'}
          </div>
        </div>
      ))}
    </div>
  )

  const renderBasicInfo = () => (
    <div className="registration-step">
      <h2>Basic Information</h2>
      <p>Let's start with your basic details</p>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="name" className="form-label">Full Name</label>
          <input
            id="name"
            type="text"
            className="form-input"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={e => updateFormData('name', e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="email" className="form-label">Email Address</label>
          <input
            id="email"
            type="email"
            className="form-input"
            placeholder="Enter your email"
            value={formData.email}
            onChange={e => updateFormData('email', e.target.value)}
            required
          />
        </div>
      </div>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="phone" className="form-label">Phone Number</label>
          <input
            id="phone"
            type="tel"
            className="form-input"
            placeholder="Enter your phone number"
            value={formData.phone}
            onChange={e => updateFormData('phone', e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="category" className="form-label">Service Category</label>
          <select
            id="category"
            className="form-input"
            value={formData.category}
            onChange={e => updateFormData('category', e.target.value)}
            required
          >
            <option value="">Select your service category</option>
            <option value="driver">Driver</option>
            <option value="cook">Cook</option>
            <option value="plumber">Plumber</option>
            <option value="electrician">Electrician</option>
            <option value="cleaner">Cleaner</option>
          </select>
        </div>
      </div>
      
      <div className="form-group">
        <label htmlFor="description" className="form-label">Service Description</label>
        <textarea
          id="description"
          className="form-input"
          rows={4}
          placeholder="Describe your services, experience, and expertise"
          value={formData.description}
          onChange={e => updateFormData('description', e.target.value)}
        />
      </div>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="password" className="form-label">Password</label>
          <input
            id="password"
            type="password"
            className="form-input"
            placeholder="Create a password"
            value={formData.password}
            onChange={e => updateFormData('password', e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
          <input
            id="confirmPassword"
            type="password"
            className="form-input"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={e => updateFormData('confirmPassword', e.target.value)}
            required
          />
        </div>
      </div>
    </div>
  )

  const renderProfileEnrichment = () => (
    <div className="registration-step">
      <h2>Profile Enrichment</h2>
      <p>Showcase your skills and experience</p>
      
      <div className="form-group">
        <label className="form-label">Portfolio Upload</label>
        <p className="form-help">Upload photos/videos of your previous work</p>
        <div className="file-upload-area">
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={e => handleFileUpload('portfolio', e.target.files)}
            ref={fileInputRef}
            style={{ display: 'none' }}
          />
          <button 
            type="button" 
            className="btn btn-outline"
            onClick={() => fileInputRef.current.click()}
          >
            📁 Upload Portfolio Files
          </button>
        </div>
        
        {formData.portfolio.length > 0 && (
          <div className="uploaded-files">
            <h4>Uploaded Files:</h4>
            {formData.portfolio.map((file, index) => (
              <div key={index} className="file-item">
                <span>{file.name}</span>
                <button 
                  type="button" 
                  className="btn-remove"
                  onClick={() => removeFile('portfolio', index)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <div className="form-group">
        <label className="form-label">Skill Certifications</label>
        <p className="form-help">Upload training certificates or badges</p>
        <div className="file-upload-area">
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={e => handleFileUpload('certifications', e.target.files)}
            style={{ display: 'none' }}
          />
          <button 
            type="button" 
            className="btn btn-outline"
            onClick={() => fileInputRef.current.click()}
          >
            🏆 Upload Certifications
          </button>
        </div>
        
        {formData.certifications.length > 0 && (
          <div className="uploaded-files">
            <h4>Uploaded Certifications:</h4>
            {formData.certifications.map((file, index) => (
              <div key={index} className="file-item">
                <span>{file.name}</span>
                <button 
                  type="button" 
                  className="btn-remove"
                  onClick={() => removeFile('certifications', index)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      <div className="form-group">
        <label className="form-label">Languages</label>
        <p className="form-help">Select languages you can communicate in</p>
        <div className="language-selection">
          {['English', 'Hindi', 'Bengali', 'Telugu', 'Marathi', 'Tamil', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi'].map(lang => (
            <label key={lang} className="language-option">
              <input
                type="checkbox"
                checked={formData.languages.includes(lang)}
                onChange={e => {
                  if (e.target.checked) {
                    updateFormData('languages', [...formData.languages, lang])
                  } else {
                    updateFormData('languages', formData.languages.filter(l => l !== lang))
                  }
                }}
              />
              <span>{lang}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  )

  const renderVerification = () => (
    <div className="registration-step">
      <h2>Verification & Trust</h2>
      <p>Build trust with customers through verification</p>
      
      <div className="trust-score-display">
        <h3>Your Trust Score: {trustScore}%</h3>
        <div className="trust-score-bar">
          <div className="trust-score-fill" style={{ width: `${trustScore}%` }}></div>
        </div>
        <p>Complete more sections to increase your trust score</p>
      </div>
      
      <div className="form-group">
        <label className="form-label">ID Document Verification</label>
        <p className="form-help">Upload a government-issued ID for verification</p>
        <div className="file-upload-area">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={e => updateFormData('idDocument', e.target.files[0])}
          />
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">Background Verification</label>
        <p className="form-help">We'll conduct a background check for your safety</p>
        <label className="checkbox-option">
          <input
            type="checkbox"
            checked={formData.backgroundCheck}
            onChange={e => updateFormData('backgroundCheck', e.target.checked)}
          />
          <span>I agree to background verification</span>
        </label>
      </div>
      
      <div className="form-group">
        <label className="form-label">Skill Assessment</label>
        <p className="form-help">Take a quick skill test to validate your expertise</p>
        {!formData.skillTestCompleted ? (
          <button 
            type="button" 
            className="btn btn-primary"
            onClick={handleSkillTest}
          >
            🧪 Take Skill Test
          </button>
        ) : (
          <div className="skill-test-result">
            <span className="badge success">✅ Skill Test Completed</span>
            <span>Score: {skillTestScore}%</span>
          </div>
        )}
      </div>
      
      {showSkillTest && (
        <div className="skill-test-modal">
          <div className="skill-test-content">
            <h3>Skill Assessment Test</h3>
            <p>Answer these questions to validate your skills</p>
            
            <div className="skill-test-questions">
              <div className="question">
                <h4>Question 1: Safety First</h4>
                <p>What should you do before starting any electrical work?</p>
                <div className="options">
                  <label>
                    <input type="radio" name="q1" value="correct" />
                    Turn off the main power supply
                  </label>
                  <label>
                    <input type="radio" name="q1" value="incorrect" />
                    Start working immediately
                  </label>
                  <label>
                    <input type="radio" name="q1" value="incorrect" />
                    Call a friend for help
                  </label>
                </div>
              </div>
              
              <div className="question">
                <h4>Question 2: Professional Conduct</h4>
                <p>How should you handle customer complaints?</p>
                <div className="options">
                  <label>
                    <input type="radio" name="q2" value="incorrect" />
                    Ignore them
                  </label>
                  <label>
                    <input type="radio" name="q2" value="correct" />
                    Listen carefully and address concerns professionally
                  </label>
                  <label>
                    <input type="radio" name="q2" value="incorrect" />
                    Argue with the customer
                  </label>
                </div>
              </div>
              
              <div className="question">
                <h4>Question 3: Quality Work</h4>
                <p>What's the most important aspect of service delivery?</p>
                <div className="options">
                  <label>
                    <input type="radio" name="q3" value="incorrect" />
                    Finishing quickly
                  </label>
                  <label>
                    <input type="radio" name="q3" value="incorrect" />
                    Charging less
                  </label>
                  <label>
                    <input type="radio" name="q3" value="correct" />
                    Delivering quality work safely
                  </label>
                </div>
              </div>
              
              <div className="question">
                <h4>Question 4: Communication</h4>
                <p>How often should you update customers about work progress?</p>
                <div className="options">
                  <label>
                    <input type="radio" name="q4" value="incorrect" />
                    Never
                  </label>
                  <label>
                    <input type="radio" name="q4" value="incorrect" />
                    Only when finished
                  </label>
                  <label>
                    <input type="radio" name="q4" value="correct" />
                    Regularly throughout the process
                  </label>
                </div>
              </div>
            </div>
            
            <div className="skill-test-actions">
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={() => {
                  const answers = {
                    q1: document.querySelector('input[name="q1"]:checked')?.value,
                    q2: document.querySelector('input[name="q2"]:checked')?.value,
                    q3: document.querySelector('input[name="q3"]:checked')?.value,
                    q4: document.querySelector('input[name="q4"]:checked')?.value
                  }
                  submitSkillTest(answers)
                }}
              >
                Submit Test
              </button>
              <button 
                type="button" 
                className="btn btn-outline"
                onClick={() => setShowSkillTest(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  const renderAvailability = () => (
    <div className="registration-step">
      <h2>Availability & Flexibility</h2>
      <p>Set your working hours and service areas</p>
      
      <div className="form-group">
        <label className="form-label">Weekly Availability</label>
        <p className="form-help">Select your available time slots for each day</p>
        
        <div className="availability-calendar">
          {Object.entries(formData.availability).map(([day, slots]) => (
            <div key={day} className="day-row">
              <div className="day-label">{day.charAt(0).toUpperCase() + day.slice(1)}</div>
              <div className="time-slots">
                {Object.entries(slots).map(([time, available]) => (
                  <label key={time} className="time-slot">
                    <input
                      type="checkbox"
                      checked={available}
                      onChange={e => updateNestedFormData('availability', day, {
                        ...formData.availability[day],
                        [time]: e.target.checked
                      })}
                    />
                    <span>{time.charAt(0).toUpperCase() + time.slice(1)}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">Service Radius</label>
        <p className="form-help">How far are you willing to travel for work? (in km)</p>
        <div className="radius-selector">
          <input
            type="range"
            min="1"
            max="50"
            value={formData.serviceRadius}
            onChange={e => updateFormData('serviceRadius', parseInt(e.target.value))}
            className="radius-slider"
          />
          <span className="radius-value">{formData.serviceRadius} km</span>
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">Emergency Work</label>
        <p className="form-help">Are you available for urgent/on-demand work?</p>
        <div className="emergency-options">
          <label className="checkbox-option">
            <input
              type="checkbox"
              checked={formData.emergencyWork}
              onChange={e => updateFormData('emergencyWork', e.target.checked)}
            />
            <span>Available for emergency work</span>
          </label>
          
          {formData.emergencyWork && (
            <div className="emergency-charge">
              <label className="form-label">Emergency Charge (₹)</label>
              <input
                type="number"
                className="form-input"
                placeholder="Additional charge for emergency work"
                value={formData.emergencyCharge}
                onChange={e => updateFormData('emergencyCharge', parseInt(e.target.value))}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )

  const renderFinancial = () => (
    <div className="registration-step">
      <h2>Earnings & Financial Tools</h2>
      <p>Set up your payment and financial preferences</p>
      
      <div className="form-group">
        <label className="form-label">Bank Account Details</label>
        <p className="form-help">For secure payments and withdrawals</p>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Account Holder Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Account holder name"
              value={formData.bankDetails.accountHolderName}
              onChange={e => updateNestedFormData('bankDetails', 'accountHolderName', e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Account Number</label>
            <input
              type="text"
              className="form-input"
              placeholder="Bank account number"
              value={formData.bankDetails.accountNumber}
              onChange={e => updateNestedFormData('bankDetails', 'accountNumber', e.target.value)}
            />
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">IFSC Code</label>
            <input
              type="text"
              className="form-input"
              placeholder="Bank IFSC code"
              value={formData.bankDetails.ifscCode}
              onChange={e => updateNestedFormData('bankDetails', 'ifscCode', e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">UPI ID (Optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Your UPI ID for instant payments"
              value={formData.upiId}
              onChange={e => updateFormData('upiId', e.target.value)}
            />
          </div>
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">Referral Program</label>
        <p className="form-help">Have a referral code? Enter it here</p>
        <input
          type="text"
          className="form-input"
          placeholder="Referral code (optional)"
          value={formData.referralCode}
          onChange={e => updateFormData('referralCode', e.target.value)}
        />
      </div>
      
      <div className="form-group">
        <label className="form-label">Membership Tier</label>
        <p className="form-help">Choose your membership level</p>
        <div className="membership-tiers">
          <label className="tier-option">
            <input
              type="radio"
              name="membership"
              value="basic"
              checked={formData.membershipTier === 'basic'}
              onChange={e => updateFormData('membershipTier', e.target.value)}
            />
            <div className="tier-content">
              <h4>Basic</h4>
              <p>Standard features, 5% platform fee</p>
            </div>
          </label>
          
          <label className="tier-option">
            <input
              type="radio"
              name="membership"
              value="verified"
              checked={formData.membershipTier === 'verified'}
              onChange={e => updateFormData('membershipTier', e.target.value)}
            />
            <div className="tier-content">
              <h4>Verified</h4>
              <p>Priority listing, 3% platform fee</p>
            </div>
          </label>
          
          <label className="tier-option">
            <input
              type="radio"
              name="membership"
              value="premium"
              checked={formData.membershipTier === 'premium'}
              onChange={e => updateFormData('membershipTier', e.target.value)}
            />
            <div className="tier-content">
              <h4>Premium</h4>
              <p>Top listing, 1% platform fee</p>
            </div>
          </label>
        </div>
      </div>
      
      <div className="form-group">
        <label className="form-label">Insurance & Benefits</label>
        <p className="form-help">Opt for worker insurance and benefits</p>
        <label className="checkbox-option">
          <input
            type="checkbox"
            checked={formData.insuranceOpted}
            onChange={e => updateFormData('insuranceOpted', e.target.checked)}
          />
          <span>I want worker insurance coverage</span>
        </label>
      </div>
    </div>
  )

  const renderReview = () => (
    <div className="registration-step">
      <h2>Review & Complete</h2>
      <p>Review your information before creating your account</p>
      
      <div className="review-summary">
        <div className="review-section">
          <h3>Basic Information</h3>
          <div className="review-item">
            <strong>Name:</strong> {formData.name}
          </div>
          <div className="review-item">
            <strong>Email:</strong> {formData.email}
          </div>
          <div className="review-item">
            <strong>Phone:</strong> {formData.phone}
          </div>
          <div className="review-item">
            <strong>Category:</strong> {formData.category}
          </div>
        </div>
        
        <div className="review-section">
          <h3>Profile & Verification</h3>
          <div className="review-item">
            <strong>Portfolio Files:</strong> {formData.portfolio.length} uploaded
          </div>
          <div className="review-item">
            <strong>Certifications:</strong> {formData.certifications.length} uploaded
          </div>
          <div className="review-item">
            <strong>Languages:</strong> {formData.languages.join(', ')}
          </div>
          <div className="review-item">
            <strong>Skill Test:</strong> {formData.skillTestCompleted ? `Completed (${skillTestScore}%)` : 'Not completed'}
          </div>
        </div>
        
        <div className="review-section">
          <h3>Trust Score</h3>
          <div className="trust-score-final">
            <div className="trust-score-display">
              <h3>Final Trust Score: {calculateTrustScore()}%</h3>
              <div className="trust-score-bar">
                <div className="trust-score-fill" style={{ width: `${calculateTrustScore()}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="form-footer">
        <p>By creating an account, you agree to our Terms of Service and Privacy Policy</p>
      </div>
    </div>
  )

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderBasicInfo()
      case 2: return renderProfileEnrichment()
      case 3: return renderVerification()
      case 4: return renderAvailability()
      case 5: return renderFinancial()
      case 6: return renderReview()
      default: return renderBasicInfo()
    }
  }

  return (
    <div className="worker-registration-container fade-in">
      <div className="registration-header">
        <h1>Worker Registration Portal</h1>
        <p>Join thousands of trusted service providers and start earning today</p>
      </div>
      
      {renderStepIndicator()}
      
      <div className="registration-form-container">
        <form onSubmit={onSubmit}>
          {renderCurrentStep()}
          
          {error && <div className="error-message">{error}</div>}
          
          <div className="form-navigation">
            {currentStep > 1 && (
              <button 
                type="button" 
                className="btn btn-outline"
                onClick={prevStep}
              >
                ← Previous
              </button>
            )}
            
            {currentStep < totalSteps ? (
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={nextStep}
              >
                Next →
              </button>
            ) : (
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={isLoading}
              >
                {isLoading ? 'Creating Account...' : 'Create Worker Account'}
              </button>
            )}
          </div>
        </form>
      </div>
      
      <div className="registration-benefits">
        <h3>Why Choose Our Worker Portal?</h3>
        <div className="benefits-grid">
          <div className="benefit-item">
            <span className="benefit-icon">💰</span>
            <h4>Higher Earnings</h4>
            <p>Earn more with our tiered membership system and referral bonuses</p>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🛡️</span>
            <h4>Insurance Coverage</h4>
            <p>Get worker insurance and protection while on the job</p>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">📱</span>
            <h4>Smart Management</h4>
            <p>Manage bookings, earnings, and schedule with our advanced tools</p>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🎓</span>
            <h4>Skill Development</h4>
            <p>Access training resources and upskilling opportunities</p>
          </div>
        </div>
      </div>
      
      <div className="registration-footer">
        <p>Already have an account? <Link to="/login/provider">Sign in here</Link></p>
        <p>Want to use services? <Link to="/register/user">Register as User</Link></p>
      </div>
    </div>
  )
}


