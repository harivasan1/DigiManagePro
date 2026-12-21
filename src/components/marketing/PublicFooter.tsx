import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer
      id="site-footer"
      className="border-t border-[var(--dmp-border)] bg-[var(--dmp-surface)] text-[var(--dmp-text-muted)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-1 space-y-2.5">
            <Link
              to="/home"
              className="text-base font-semibold tracking-tight text-[var(--dmp-text-heading)] inline-block"
            >
              DigiManagePro
            </Link>
            <p className="text-xs leading-relaxed">
              Multi-client marketing workspace running on sample DEMO data. No live ad API keys or payments connected.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[var(--dmp-text-heading)] mb-3">Product</h2>
            <ul className="space-y-1 text-xs">
              <li>
                <a href="/#features" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="/#product-tour" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Product tour
                </a>
              </li>
              <li>
                <Link to="/pricing" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/features" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  All capabilities
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[var(--dmp-text-heading)] mb-3">Company</h2>
            <ul className="space-y-1 text-xs">
              <li>
                <Link to="/about" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  How it works
                </a>
              </li>
              <li>
                <Link to="/faq" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[var(--dmp-text-heading)] mb-3">Legal</h2>
            <ul className="space-y-1 text-xs">
              <li>
                <Link to="/privacy" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Privacy policy (Draft)
                </Link>
              </li>
              <li>
                <Link to="/terms" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Terms (Draft)
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Refund policy (Draft)
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Cookie notice (Draft)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[var(--dmp-text-heading)] mb-3">Contact</h2>
            <ul className="space-y-1 text-xs">
              <li>
                <Link to="/contact" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Contact us (DEMO)
                </Link>
              </li>
              <li>
                <Link to="/login" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/signup?plan=free" className="min-h-[44px] md:min-h-[30px] inline-flex items-center hover:text-[var(--dmp-text-heading)] transition-colors">
                  Start free
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--dmp-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <p>DigiManagePro · DEMO DATA preview · Placeholder pricing on /pricing</p>
          <p>Integrations shown as supported / planned — no provider approval claimed.</p>
        </div>
      </div>
    </footer>
  );
}
