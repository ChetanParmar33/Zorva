// The frame around every shop page: announcement, header, footer, the cart and menu drawers, the toast.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BRAND } from '@shared/catalog.js';
import { useStore } from '../store.jsx';
import { money } from '../lib.js';
import { Drawer, Icon, Stepper } from './Ui.jsx';
import { LineThumb } from './Art.jsx';

const NAV = [
  ['Posters', '/shop?type=poster'],
  ['Split posters', '/shop?type=split'],
  ['Wall packs', '/shop?type=pack'],
  ['Build your wall', '/build'],
  ['Frames', '/shop?type=framed'],
  ['Your photos', '/photos'],
];

// the Z: four sheets and a slanted one, like a small gallery wall
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 44 39" aria-hidden="true">
      <rect className="lm-tl" width="20.7" height="10" />
      <rect className="lm-tr" x="23.3" width="20.7" height="10" />
      <path d="M22.5 12H40.5L21.5 27H3.5Z" />
      <rect className="lm-bl" y="29" width="20.7" height="10" />
      <rect className="lm-br" x="23.3" y="29" width="20.7" height="10" />
    </svg>
  );
}

function Logo({ light }) {
  return (
    <Link className={`logo${light ? ' logo-light' : ''}`} to="/" aria-label={`${BRAND.name} home`}>
      <LogoMark /><span>{BRAND.name}</span>
    </Link>
  );
}

function NavLinks() {
  const { pathname, search } = useLocation();
  return NAV.map(([label, to], i) => {
    const [path, qs] = to.split('?');
    const on = pathname === path && (!qs || new URLSearchParams(search).get('type') === new URLSearchParams(qs).get('type'));
    return <Link key={to} to={to} aria-current={on ? 'page' : undefined} style={{ '--i': i }}>{label}</Link>;
  });
}

export function FreeShip({ sub }) {
  const { catalog } = useStore();
  const free = catalog.prices.shipping.freeAbove;
  if (sub >= free) return <div className="freeship is-done"><p><Icon name="check" size={18} /> Free delivery unlocked</p><div className="bar"><i style={{ width: '100%' }} /></div></div>;
  const pct = Math.round((sub / free) * 100);
  return (
    <div className="freeship">
      <p>Add {money(free - sub)} more for free delivery</p>
      <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Progress to free delivery"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function CartLines({ editable = true }) {
  const { cart, toast } = useStore();
  return (
    <ul className="lines">
      {cart.priced.map((x) => (
        <li className={`line${x.error ? ' is-bad' : ''}`} key={x.key}>
          <div className="line-thumb"><LineThumb line={x.line} /></div>
          <div className="line-body">
            <p className="line-name">{x.title}</p>
            <p className="line-desc">{x.desc}</p>
            {editable ? (
              <div className="line-row">
                {!x.error && <Stepper value={x.line.qty} onChange={(n) => cart.setQty(x.key, n)} label={`Quantity for ${x.title}`} />}
                <button type="button" className="link-btn" onClick={() => { cart.remove(x.key); toast('Removed from cart'); }}>Remove</button>
              </div>
            ) : <p className="line-desc">Qty {x.line.qty}</p>}
          </div>
          {!x.error && <p className="line-price">{money(x.unit * x.line.qty)}{x.mrp > x.unit && <s>{money(x.mrp * x.line.qty)}</s>}</p>}
        </li>
      ))}
    </ul>
  );
}

export function EmptyCart({ onGo }) {
  return (
    <div className="empty">
      <p className="empty-title">Your cart is empty</p>
      <p>Start with a ready wall, or pick posters one by one.</p>
      <Link className="btn btn-dark" to="/shop?type=pack" onClick={onGo}>See wall packs</Link>
      <Link className="btn btn-line" to="/shop" onClick={onGo}>Browse all posters</Link>
    </div>
  );
}

function CartDrawer() {
  const { cart, cartOpen, setCartOpen, catalog } = useStore();
  const close = () => setCartOpen(false);
  const t = cart.priced.length ? cart.totals('online') : null;
  return (
    <Drawer open={cartOpen} onClose={close} title="Your cart"
      foot={t && <>
        <div className="sum-row"><span>Subtotal</span><b>{money(t.subtotal)}</b></div>
        <p className="fine">You save {money(t.mrp - t.subtotal)} on the listed price. Pay online for another {catalog.prices.shipping.prepaidOff}% off.</p>
        <Link className="btn btn-violet btn-block" to="/cart" onClick={close}>Check out</Link>
      </>}>
      {t ? <><FreeShip sub={t.subtotal} /><CartLines /></> : <EmptyCart onGo={close} />}
    </Drawer>
  );
}

function Search() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [q, setQ] = useState(params.get('q') || '');
  useEffect(() => setQ(params.get('q') || ''), [params]);
  return (
    <form className="hdr-search" role="search" onSubmit={(e) => { e.preventDefault(); nav(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); }}>
      <label className="sr-only" htmlFor="hdr-q">Search posters</label>
      <input id="hdr-q" type="search" placeholder="Search posters" value={q} onChange={(e) => setQ(e.target.value)} />
      <button type="submit" className="icon-btn" aria-label="Search"><Icon name="search" /></button>
    </form>
  );
}

export default function Layout() {
  const { catalog, loadError, reload, cart, setCartOpen, toastMsg } = useStore();
  const [menu, setMenu] = useState(false);
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    setMenu(false);
    setCartOpen(false);
    if (!hash) window.scrollTo({ top: 0 });
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  // a link to a section of a page, like /help#faq
  useEffect(() => {
    if (catalog && hash) requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
  }, [hash, pathname, catalog]);
  useEffect(() => setMenu(false), [search]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="announce"><p>Free delivery above {money(catalog?.prices.shipping.freeAbove ?? 499)}. Pay online and save {catalog?.prices.shipping.prepaidOff ?? 5}% more.</p></div>
      <header className="site-header">
        <div className="wrap hdr">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><Icon name="menu" size={22} /></button>
          <Logo />
          <nav className="nav" aria-label="Main"><NavLinks /></nav>
          <div className="hdr-actions">
            <Search />
            <NavLink className="hdr-help" to="/help">Track order</NavLink>
            <button type="button" className="icon-btn cart-btn" onClick={() => setCartOpen(true)} aria-label={`Cart, ${cart.count} item${cart.count === 1 ? '' : 's'}`}>
              <Icon name="bag" size={22} />{cart.count > 0 && <span className="cart-count">{cart.count}</span>}
            </button>
          </div>
        </div>
      </header>

      <main id="main" key={pathname}>
        {catalog ? <Outlet /> : loadError ? (
          <div className="wrap empty" style={{ padding: '96px 0' }}>
            <p className="empty-title">The shop could not load</p>
            <p>{loadError}</p>
            <button type="button" className="btn btn-dark" onClick={reload}>Try again</button>
          </div>
        ) : <div className="loading" role="status">Loading the shop…</div>}
      </main>

      <footer className="site-footer">
        <div className="wrap"><div className="foot-sheet">
        <i className="cm tl" /><i className="cm tr" /><i className="cm bl" /><i className="cm br" />
        <div className="foot-grid">
          <div className="foot-brand">
            <Logo light />
            <p>Posters, split sets and frames, printed to order on 300 GSM matte paper and delivered across India.</p>
          </div>
          <nav aria-label="Shop"><h2>Shop</h2>{NAV.map(([l, h]) => <Link key={h} to={h}>{l}</Link>)}</nav>
          <nav aria-label="Help"><h2>Help</h2>
            <Link to="/help">Track your order</Link><Link to="/help#help">Report a problem</Link>
            <Link to="/help#faq">Questions</Link><Link to="/help#policies">Delivery and returns</Link>
          </nav>
          <div><h2>Talk to us</h2><p><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a><br /><a href={`tel:${BRAND.phone.replace(/\s/g, '')}`}>{BRAND.phone}</a><br />{BRAND.hours}</p></div>
        </div>
        </div></div>
        <div className="wrap foot-note"><p>© {new Date().getFullYear()} {BRAND.name}. All designs are our own.</p><p>Printed to order, one wall at a time.</p></div>
      </footer>

      {catalog && <CartDrawer />}
      <Drawer open={menu} onClose={() => setMenu(false)} title="Menu" left>
        <nav className="menu-links" aria-label="Main"><NavLinks /><Link to="/help">Track your order</Link><Link to="/help#help">Help</Link></nav>
      </Drawer>
      <div className={`toast${toastMsg.text ? ' show' : ''}`} role="status" aria-live="polite">{toastMsg.text}</div>
    </>
  );
}
