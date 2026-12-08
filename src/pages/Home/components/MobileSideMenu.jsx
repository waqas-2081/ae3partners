import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './MobileSideMenu.css';

const P = process.env.PUBLIC_URL || '';
const LOGO_SRC = `${P}/assets/newimages/ae3-logo.png`;

const NAV_ITEMS = [
  { to: '/expertise', label: 'Expertise', match: '/expertise' },
  { to: '/projects', label: 'Work', match: '/projects' },
  { to: '/our-firm', label: 'Our Firm', match: '/our-firm' },
  { to: '/insights', label: 'Insights', match: '/insights' },
  { to: '/contact', label: 'Contact Us', match: '/contact' },
];

function lockBodyScroll(lock) {
  const body = document.body;
  if (!lock) {
    const y = Number(body.dataset.ae3ScrollY || 0);
    body.classList.remove('ae3-menu-open');
    body.style.position = '';
    body.style.top = '';
    body.style.left = '';
    body.style.right = '';
    body.style.width = '';
    delete body.dataset.ae3ScrollY;
    if (y) window.scrollTo(0, y);
    return;
  }

  const y = window.scrollY || window.pageYOffset || 0;
  body.dataset.ae3ScrollY = String(y);
  body.classList.add('ae3-menu-open');
  body.style.position = 'fixed';
  body.style.top = `-${y}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
}

export default function MobileSideMenu() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onToggle = () => setOpen((prev) => !prev);
    window.addEventListener('ae3:toggle-mobile-menu', onToggle);
    return () => window.removeEventListener('ae3:toggle-mobile-menu', onToggle);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPageShow = () => setOpen(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        // Recover from iOS bfcache / tab resume leaving a stuck overlay.
        document.querySelectorAll('.mobile-side-menu-toggle').forEach((btn) => {
          btn.style.visibility = '';
          btn.style.opacity = '';
          btn.style.pointerEvents = '';
        });
      }
    };

    document.addEventListener('keydown', onKey);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    lockBodyScroll(open);
    document.querySelectorAll('.mobile-side-menu-toggle').forEach((btn) => {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.classList.toggle('is-open', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    return () => {
      lockBodyScroll(false);
      document.querySelectorAll('.mobile-side-menu-toggle').forEach((btn) => {
        btn.setAttribute('aria-expanded', 'false');
        btn.classList.remove('is-open');
        btn.setAttribute('aria-label', 'Open menu');
      });
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <div
        className={`ae3-drawer mobile-side-menu${open ? ' is-open' : ''}`}
        id="ae3-mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        aria-label="Site navigation"
      >
        <div className="ae3-drawer__inner side-menu-content">
          <div className="ae3-drawer__head side-menu-head">
            <Link to="/" className="ae3-drawer__logo" onClick={close}>
              <img src={LOGO_SRC} alt="AE3 Partners" />
            </Link>
            <button
              className="ae3-drawer__close mobile-side-menu-close"
              type="button"
              aria-label="Close menu"
              onClick={close}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>

          <nav className="ae3-drawer__nav side-menu-wrap" aria-label="Mobile">
            <ul className="ae3-drawer__list mobile-side-menu-nav">
              {NAV_ITEMS.map((item, index) => {
                const active = pathname.startsWith(item.match);
                return (
                  <li
                    key={item.to}
                    className={active ? 'active' : undefined}
                    style={{ '--i': index }}
                  >
                    <Link to={item.to} onClick={close}>
                      <span className="ae3-drawer__index">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="ae3-drawer__label">{item.label}</span>
                      <span className="ae3-drawer__arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>

      <button
        type="button"
        className={`ae3-drawer__overlay mobile-side-menu-overlay${open ? ' is-open' : ''}`}
        aria-label="Close menu overlay"
        tabIndex={open ? 0 : -1}
        onClick={close}
      />
    </>
  );
}
