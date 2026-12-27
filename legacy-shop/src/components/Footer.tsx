import { ArrowUp } from 'lucide-react';
import { Wordmark } from './Marks';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="brand brand--footer" href="#top" aria-label="MORPH — back to top">
              <Wordmark />
            </a>
            <p>
              A fictional sample-room label for soft objects. Every garment is modelled in code and
              rendered live in your browser.
            </p>
            <p className="footer-demo">
              Demo storefront: no real products, payments, deliveries or emails.
            </p>
          </div>

          <nav className="footer-col" aria-label="Browse sections">
            <h2>Browse</h2>
            <ul className="footer-links">
              <li>
                <a href="#shop">All six pieces</a>
              </li>
              <li>
                <a href="#fitting-room">Fitting room</a>
              </li>
              <li>
                <a href="#look">After Hours look</a>
              </li>
              <li>
                <a href="#why-3d">Why 3D</a>
              </li>
            </ul>
          </nav>

          <div className="footer-col">
            <h2>The fine print</h2>
            <ul className="footer-facts">
              <li>
                <strong>Shipping.</strong> Free standard over $150; otherwise $12 standard or $24
                express. Demo only.
              </li>
              <li>
                <strong>Returns.</strong> 30 days in original condition — a demo policy, not a real
                offer.
              </li>
              <li>
                <strong>Demo card.</strong> 4242 4242 4242 4242, any future expiry, any 3-digit CVC.
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-giant" aria-hidden="true">
          <Wordmark />
        </div>

        <div className="footer-bottom">
          <p>© 2026 MORPH° — fictional demo label.</p>
          <p>Built with React, Three.js and React Three Fiber.</p>
          <a href="#top" className="footer-top-link">
            Back to top
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
