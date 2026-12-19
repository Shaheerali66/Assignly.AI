import { Link } from 'react-router-dom';
import { LOGO_URL } from '../../types/constants';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="public-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <div className="footer-brand">
              <img src={LOGO_URL} alt="Assignly AI" className="footer-logo" />
              <span className="footer-brand-name">Assignly AI</span>
            </div>
            <p className="footer-tagline">AI-powered workforce intelligence for the modern enterprise.</p>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Product</h4>
            <Link to="/#features" className="footer-link">Features</Link>
            <Link to="/#ai-intelligence" className="footer-link">AI Intelligence</Link>
            <Link to="/#how-it-works" className="footer-link">How It Works</Link>
            <Link to="/#pricing" className="footer-link">Pricing</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Company</h4>
            <Link to="/about" className="footer-link">About</Link>
            <Link to="/contact" className="footer-link">Contact</Link>
            <Link to="/faq" className="footer-link">FAQ</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Account</h4>
            <Link to="/login" className="footer-link">Login</Link>
            <Link to="/signup" className="footer-link">Sign Up</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Legal</h4>
            <Link to="/privacy" className="footer-link">Privacy Policy</Link>
            <Link to="/terms" className="footer-link">Terms of Service</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <img src={LOGO_URL} alt="" className="footer-bottom-logo" />
          <p className="footer-copyright">© 2024 Assignly AI. Workforce intelligence for the modern enterprise.</p>
        </div>
      </div>
    </footer>
  );
}
