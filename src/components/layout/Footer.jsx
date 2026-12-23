import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/FlatUI';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="public-footer">
      <style>{`
        .public-footer .footer-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr 1fr 1fr;
          gap: 32px;
          align-items: start;
        }
        @media (max-width: 900px) {
          .public-footer .footer-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 560px) {
          .public-footer .footer-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="footer-inner">
        <div className="footer-grid">
          <div
            className="footer-brand-col"
            style={{ alignItems: 'flex-start', justifyItems: 'start', textAlign: 'left' }}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', width: '100%' }}>
              <BrandLogo size={46} />
            </div>
            <p className="footer-tagline">Right Task, Right Person, Right Time — Powered by AI.</p>
            <p className="footer-note">
              Intelligent Task Allocation &amp; Workforce Management System.
            </p>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Quick Links</h4>
            <Link to="/features" className="footer-link">Features</Link>
            <Link to="/how-it-works" className="footer-link">How It Works</Link>
            <Link to="/comparison" className="footer-link">Comparison</Link>
            <Link to="/pricing" className="footer-link">Pricing</Link>
            <Link to="/login" className="footer-link">Login</Link>
            <Link to="/register" className="footer-link">Get Started</Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Legal</h4>
            <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer" className="footer-link">
              Privacy Policy
            </Link>
            <Link to="/terms" target="_blank" rel="noopener noreferrer" className="footer-link">
              Terms &amp; Conditions
            </Link>
            <Link to="/cookie-policy" target="_blank" rel="noopener noreferrer" className="footer-link">
              Cookie Policy
            </Link>
            <Link to="/refund-policy" target="_blank" rel="noopener noreferrer" className="footer-link">
              Refund &amp; Billing Policy
            </Link>
            <Link to="/security" target="_blank" rel="noopener noreferrer" className="footer-link">
              Security &amp; AI Policy
            </Link>
          </div>

          <div className="footer-col">
            <h4 className="footer-col-title">Contact</h4>
            <span className="footer-meta">Email: contact@assignly.com</span>
            <span className="footer-meta">Demo Mode: Client-side mock data</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">© {new Date().getFullYear()} Assignly.AI All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}