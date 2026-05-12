import { useEffect, useState } from 'react';
import { Container, Logo } from '../../common';
import { session } from '../../../data/content';
import './Navbar.css';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <Container className="navbar__inner">
        <Logo />
        <div className="navbar__session">
          <span className="navbar__session-dot" aria-hidden="true" />
          <span className="navbar__session-label">
            {session.restaurant} · Table {session.table}
          </span>
        </div>
        <div className="navbar__secure">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 1 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span>Secure payment</span>
        </div>
      </Container>
    </header>
  );
}
