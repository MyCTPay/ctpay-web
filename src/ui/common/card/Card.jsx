import { forwardRef } from 'react';
import './Card.css';

/**
 * Glassmorphic card with hover-glow.
 * Forwards refs so callers can attach reveal/tilt observers.
 */
export const Card = forwardRef(function Card(
  { children, className = '', as: Tag = 'div', interactive = false, ...rest },
  ref
) {
  return (
    <Tag
      ref={ref}
      className={`card ${interactive ? 'card--interactive' : ''} ${className}`.trim()}
      {...rest}
    >
      <div className="card__glow" aria-hidden="true" />
      <div className="card__content">{children}</div>
    </Tag>
  );
});
