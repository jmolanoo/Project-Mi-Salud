export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartCardProps {
  title: string;
  subtitle?: string;
  totalLabel: string;
  totalValue: number | string;
  segments: DonutSegment[];
}

export function DonutChartCard({
  title,
  subtitle,
  totalLabel,
  totalValue,
  segments,
}: DonutChartCardProps) {
  const sum = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  const radius = 54;
  const strokeWidth = 14;
  const size = 144;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div className="card h-100 ms-animate-fade-up">
      <div className="card-header d-flex justify-content-between align-items-center">
        <span>{title}</span>
        {subtitle && <small className="text-muted fw-normal">{subtitle}</small>}
      </div>
      <div className="card-body d-flex flex-column justify-content-between gap-3">
        <div className="d-flex justify-content-center align-items-center py-1">
          <div className="position-relative d-inline-flex align-items-center justify-content-center">
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#e9f2f0"
                strokeWidth={strokeWidth}
              />
              {sum > 0 &&
                segments
                  .filter((s) => s.value > 0)
                  .map((seg) => {
                    const fraction = seg.value / sum;
                    const dashLength = fraction * circumference;
                    const dashOffset = -cumulativeFraction * circumference;
                    cumulativeFraction += fraction;
                    return (
                      <circle
                        key={seg.label}
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={`${dashLength} ${circumference}`}
                        strokeDashoffset={dashOffset}
                        transform={`rotate(-90 ${center} ${center})`}
                        style={{ transition: 'stroke-dasharray 0.6s ease' }}
                      >
                        <title>{`${seg.label}: ${seg.value}`}</title>
                      </circle>
                    );
                  })}
            </svg>
            <div className="position-absolute text-center px-2">
              <div className="fs-4 fw-bold" style={{ lineHeight: 1.05 }}>
                {totalValue}
              </div>
              <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                {totalLabel}
              </small>
            </div>
          </div>
        </div>

        <div className="d-flex flex-column gap-2">
          {segments.map((seg) => {
            const pct = sum > 0 ? Math.round((seg.value / sum) * 100) : 0;
            return (
              <div
                key={seg.label}
                className="d-flex justify-content-between align-items-center small px-2 py-1 rounded-3"
                style={{ backgroundColor: 'var(--ms-surface-soft)' }}
              >
                <span className="d-flex align-items-center gap-2 text-truncate pe-2">
                  <span
                    className="d-inline-block rounded-circle flex-shrink-0"
                    style={{ width: 9, height: 9, backgroundColor: seg.color }}
                  />
                  <span className="text-truncate">{seg.label}</span>
                </span>
                <span className="fw-semibold text-nowrap">
                  {seg.value} <span className="text-muted fw-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
