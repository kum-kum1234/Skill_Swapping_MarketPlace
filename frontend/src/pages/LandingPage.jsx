import { Link } from 'react-router-dom'
import { APP_NAME } from '../constants/appConstants'

function LandingPage() {
  return (
    <section className="landing-page">
      <h2>Welcome to {APP_NAME}</h2>
      <p>Find skills, connect with people, and grow together.</p>
      <div className="landing-actions">
        <Link to="/login" className="secondary-btn">
          Login
        </Link>
        <Link to="/register">Register</Link>
      </div>
    </section>
  )
}

export default LandingPage
