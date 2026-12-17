interface BarItem {
  label: string;
  count: number;
}

interface SimpleBarChartProps {
  title: string;
  items: BarItem[];
  translateLabel?: (raw: string) => string;
  emptyMessage?: string;
}

export function SimpleBarChart({
  title,
  items,
  translateLabel,
  emptyMessage = '-',
}: SimpleBarChartProps) {
  const max = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="card h-100 ms-animate-fade-up">
      <div className="card-header d-flex justify-content-between align-items-center">
        <span>{title}</span>
        <span className="badge bg-light text-dark border">{items.length}</span>
      </div>
      <div className="card-body">
        {items.length === 0 ? (
          <p className="text-muted mb-0">{emptyMessage}</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {items.map((item) => {
              const pct = Math.max(4, Math.round((item.count / max) * 100));
              const label = translateLabel ? translateLabel(item.label) : item.label;
              return (
                <div key={item.label}>
                  <div className="d-flex justify-content-between align-items-center small mb-1">
                    <span className="fw-semibold text-truncate pe-2">{label}</span>
                    <span className="badge text-bg-light text-dark border">{item.count}</span>
                  </div>
                  <div
                    className="progress rounded-pill"
                    style={{ height: 11, backgroundColor: '#eaf3f1' }}
                  >
                    <div
                      className="progress-bar rounded-pill"
                      role="progressbar"
                      aria-valuenow={item.count}
                      aria-valuemin={0}
                      aria-valuemax={max}
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #2a9d8f 0%, #5eb08b 100%)',
                        transition: 'width 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
