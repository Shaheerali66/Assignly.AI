import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LOGO_URL } from '../../types/constants';
import './PublicNavbar.css';

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Features', href: '/#features' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'AI Intelligence', href: '/#ai-intelligence' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'FAQ', href: '/#faq' },
  ];

  const handleNavClick = (e, href) => {
    if (href.startsWith('/#')) {
      e.preventDefault();
      const id = href.replace('/#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setMobileOpen(false);
      } else if (location.pathname !== '/') {
        window.location.href = href;
      }
    }
    setMobileOpen(false);
  };

  return (
    <header className="public-navbar">
      <div className="public-navbar-inner">
        <Link to="/" className="public-navbar-brand">
          <img src={LOGO_URL} alt="Assignly AI Logo" className="public-navbar-logo" />
          <span className="public-navbar-name">Assignly AI</span>
        </Link>

        <nav className={`public-navbar-links ${mobileOpen ? 'open' : ''}`}>
          {navLinks.map(link => (
            <a
              key={link.label}
              href={link.href}
              className={`public-navbar-link ${location.pathname === link.href ? 'active' : ''}`}
              onClick={(e) => handleNavClick(e, link.href)}
            >
              {link.label}
            </a>
          ))}
          <div className="public-navbar-mobile-actions">
            <Link to="/login" className="btn btn-ghost" onClick={() => setMobileOpen(false)}>Log In</Link>
            <Link to="/signup" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Get Started</Link>
          </div>
        </nav>

        <div className="public-navbar-actions">
          <Link to="/login" className="public-navbar-link">Log In</Link>
          <Link to="/signup" className="btn btn-primary">Get Started</Link>
        </div>

        <button className="public-navbar-hamburger" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          <span className="material-symbols-outlined">{mobileOpen ? 'close' : 'menu'}</span>
        </button>
      </div>
    </header>
  );
}
