import { Link } from 'react-router-dom';

interface ServiceCardProps {
  iconSrc: string;
  label: string;
  to: string;
  colClass?: string;
  iconWidth?: number;
}

export function ServiceCard({
  iconSrc,
  label,
  to,
  colClass = 'col-md-3 mb-3',
  iconWidth = 56,
}: ServiceCardProps) {
  return (
    <div className={colClass}>
      <Link to={to} className="ms-service-tile">
        <img
          src={iconSrc}
          alt=""
          className="ms-service-img"
          style={{ width: iconWidth, height: iconWidth }}
        />
        <span className="ms-service-label">{label}</span>
        <span className="ms-service-arrow" aria-hidden="true">
          <i className="bi bi-arrow-right" />
        </span>
      </Link>
    </div>
  );
}
