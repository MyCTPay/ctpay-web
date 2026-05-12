import { useReveal } from '../../../hooks/useReveal';
import './SectionHeader.css';

export function SectionHeader({ eyebrow, title, description, align = 'center' }) {
  const ref = useReveal();

  return (
    <header ref={ref} className={`section-header section-header--${align}`}>
      {eyebrow && <span className="section-header__eyebrow">{eyebrow}</span>}
      <h2 className="section-header__title">{title}</h2>
      {description && <p className="section-header__description">{description}</p>}
    </header>
  );
}
