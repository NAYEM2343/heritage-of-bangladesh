import { Link } from 'react-router';
import './Button.css';

/**
 * Editorial button / anchor / router link primitive with sharp 2px corners and >= 44px hit area.
 */
export default function Button({
  children,
  variant = 'primary',
  href,
  to,
  className = '',
  type = 'button',
  ...rest
}) {
  const classes = `hb-btn hb-btn--${variant}${className ? ` ${className}` : ''}`;

  if (to) {
    return (
      <Link className={classes} to={to} {...rest}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a className={classes} href={href} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <button className={classes} type={type} {...rest}>
      {children}
    </button>
  );
}
