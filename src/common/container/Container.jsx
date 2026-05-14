import './Container.css';

export function Container({ children, className = '', as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`container ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
