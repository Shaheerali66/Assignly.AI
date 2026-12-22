import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/FlatUI';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="public-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <BrandLogo size={26} />
            <p className="footer-tagline">Right Task, Right Person, Right Time — Powered by AI.</p>
            <p className="footer-note">
              Final Year Project: Intelligent Task Allocation &amp; Workforce Management System.
            </p>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Quick Links</h4>
            <a href="/#features" className="footer-link">Features</a>
            <a href="/#how-it-works" className="footer-link">How It Works</a>
            <a href="/#comparison" className="footer-link">Comparison</a>
            <a href="/#pricing" className="footer-link">Pricing</a>
            <Link to="/login" className="footer-link">Login</Link>
            <Link to="/register" className="footer-link">Get Started</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">FYP &amp; Contact</h4>
            <span className="footer-meta">Department of Computer Science / Software Engineering</span>
            <span className="footer-meta">Email: contact@assignly-fyp.local</span>
            <span className="footer-meta">Demo Mode: Client-side mock data</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">© {new Date().getFullYear()} Assignly (FYP). All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
