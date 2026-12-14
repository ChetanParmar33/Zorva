// Small building blocks: icons, radio groups made of buttons, drawers, quantity steppers, form fields.
import { useEffect, useRef, useState } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const PATHS = {
  bag: <><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  truck: <><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  left: <path d="m15 5-7 7 7 7" />,
  right: <path d="m9 5 7 7-7 7" />,
  print: <><path d="M7 9V3.5h10V9" /><rect x="3.5" y="9" width="17" height="8" rx="1.5" /><path d="M7 14h10v6.5H7z" /></>,
  box: <><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>,
};
export function Icon({ name, size = 20 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} {...P}>{PATHS[name]}</svg>;
}

// whether an element is on screen: once (for an entrance), or live (to pause what runs only while seen)
export function useInView({ once = true, threshold = 0.3 } = {}) {
  const ref = useRef();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) return setSeen(true);
    const io = new IntersectionObserver(([e]) => {
      setSeen(e.isIntersecting || (once && seen));
      if (once && e.isIntersecting) io.disconnect();
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [ref, seen];
}

// buttons that behave as one radio group: click, or the arrow keys
export function Radios({ value, onChange, items, className = '', itemClass = '', ...rest }) {
  const ref = useRef();
  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const on = items.filter((x) => !x.disabled);
    const next = on[(on.findIndex((x) => x.value === value) + step + on.length) % on.length];
    onChange(next.value);
    requestAnimationFrame(() => ref.current?.querySelector(`[data-value="${CSS.escape(String(next.value))}"]`)?.focus());
  };
  const anyChecked = items.some((x) => x.value === value);
  return (
    <div ref={ref} role="radiogroup" className={className} onKeyDown={onKey} {...rest}>
      {items.map((x, i) => {
        const on = x.value === value;
        return (
          <button key={String(x.value)} type="button" role="radio" aria-checked={on} tabIndex={on || (!anyChecked && i === 0) ? 0 : -1}
            className={x.className ?? itemClass} data-value={x.value} data-frame={x.frame} aria-label={x.label} disabled={x.disabled}
            onClick={() => onChange(x.value)}>
            {x.content}
          </button>
        );
      })}
    </div>
  );
}

// a panel that slides in from the side; Escape closes it and focus stays inside while it is open
export function Drawer({ open, onClose, title, left = false, children, foot, bodyRef }) {
  const [shown, setShown] = useState(open);
  const [anim, setAnim] = useState(false);
  const panel = useRef();
  const opener = useRef();

  useEffect(() => {
    if (open) {
      opener.current = document.activeElement;
      setShown(true);
      document.body.classList.add('no-scroll');
      return;
    }
    if (!shown) return;
    setAnim(false);
    document.body.classList.remove('no-scroll');
    if (opener.current && document.contains(opener.current)) opener.current.focus();
    const t = setTimeout(() => setShown(false), 220);
    return () => clearTimeout(t);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!shown || !open) return;
    const id = requestAnimationFrame(() => {
      setAnim(true);
      panel.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [shown, open]);

  if (!shown) return null;
  const onKey = (e) => {
    if (e.key === 'Escape') return onClose();
    if (e.key !== 'Tab') return;
    const f = [...panel.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) {
      e.preventDefault();
      f.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
      e.preventDefault();
      f[0].focus();
    }
  };
  return (
    <div className={`drawer${left ? ' drawer-left' : ''}${anim ? ' open' : ''}`} onKeyDown={onKey}>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="drawer-panel" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} tabIndex={-1} ref={panel}>
        <header className="drawer-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" size={22} /></button>
        </header>
        <div className="drawer-body" ref={bodyRef}>{children}</div>
        {foot && <footer className="drawer-foot">{foot}</footer>}
      </aside>
    </div>
  );
}

export function Stepper({ value, onChange, label, large = false }) {
  return (
    <div className={`stepper${large ? ' stepper-lg' : ''}`} role="group" aria-label={label}>
      <button type="button" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label="One more" disabled={value >= 20} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Field({ id, label, error, hint, prefix, full, children }) {
  return (
    <div className={`field${full ? ' full' : ''}${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {prefix ? <div className="prefix"><span>{prefix}</span>{children}</div> : children}
      {hint && <span className="hint" id={`${id}-hint`}>{hint}</span>}
      <span className="error" id={`${id}-err`}>{error}</span>
    </div>
  );
}

// a place to drop or pick photos
export function DropZone({ multiple = false, onFiles, title, note }) {
  const [over, setOver] = useState(false);
  const take = (files) => files?.length && onFiles([...files]);
  return (
    <label className={`drop-zone${over ? ' is-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
      <Icon name="upload" size={22} />
      <b>{title}</b>
      <span>{note}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" multiple={multiple}
        onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
    </label>
  );
}
