import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandLogo } from '../ui/FlatUI';
import './PublicNavbar.css';

const navLinks = [
  { label: 'Features', href: '/#features' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Comparison', href: '/#comparison' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Team', href: '/#team' },
];

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const handleNavClick = (e, href) => {
    const id = href.replace('/#', '');
    if (location.pathname === '/') {
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    setMobileOpen(false);
  };

  return (
    <header className="public-navbar">
      <div className="public-navbar-inner">
        <Link to="/" className="public-navbar-brand" onClick={() => setMobileOpen(false)}>
          <BrandLogo size={34} />
        </Link>

        <nav className={`public-navbar-links ${mobileOpen ? 'open' : ''}`} aria-label="Primary navigation">
          {navLinks.map(link => (
            <a
              key={link.label}
              href={link.href}
              className="public-navbar-link"
              onClick={(e) => handleNavClick(e, link.href)}
            >
              {link.label}
            </a>
          ))}
          <div className="public-navbar-mobile-actions">
            <Link to="/login" className="btn btn-secondary" onClick={() => setMobileOpen(false)}>Login</Link>
            <Link to="/register" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Get Started</Link>
          </div>
        </nav>

        <div className="public-navbar-actions">
          <Link to="/login" className="btn btn-secondary">Login</Link>
          <Link to="/register" className="btn btn-primary">Get Started</Link>
        </div>

        <button
          type="button"
          className="public-navbar-hamburger icon-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <span className="material-symbols-outlined">{mobileOpen ? 'close' : 'menu'}</span>
        </button>
      </div>
    </header>
  );
}
