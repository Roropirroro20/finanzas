import type { ViewId } from '../../types/finance';

interface DashboardSkeletonProps {
  activeView: ViewId;
}

export function DashboardSkeleton({ activeView }: DashboardSkeletonProps) {
  if (activeView === 'inicio') {
    return (
      <div aria-busy="true" aria-label="Cargando datos financieros">
        <div className="bento bento-top">
          <div className="skel-hero">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="skel-block" style={{ width: 120, height: 12 }} />
              <div className="skel-block" style={{ width: 68, height: 22, borderRadius: 999 }} />
            </div>
            <div className="skel-block" style={{ width: '58%', height: 42 }} />
            <div className="skel-block" style={{ width: '74%', height: 14 }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, paddingTop: 14, borderTop: '1px solid var(--line-2)' }}>
              {[1, 2, 3].map((k) => (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="skel-block" style={{ width: '55%', height: 10 }} />
                  <div className="skel-block" style={{ width: '80%', height: 18 }} />
                </div>
              ))}
            </div>
            <div className="skel-block" style={{ width: '100%', height: 34, borderRadius: 10 }} />
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div className="skel-block" style={{ width: 140, height: 16 }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div className="skel-block" style={{ width: 92, height: 92, borderRadius: '50%', flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skel-block" style={{ width: '55%', height: 20 }} />
                <div className="skel-block" style={{ width: '92%', height: 12 }} />
                <div className="skel-block" style={{ width: '70%', height: 12 }} />
              </div>
            </div>
            <div className="skel-block" style={{ width: '100%', height: 56, borderRadius: 12 }} />
          </div>
        </div>

        <div className="kpi-strip">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="kpi-card" style={{ gap: 10 }}>
              <div className="skel-block" style={{ width: '52%', height: 11 }} />
              <div className="skel-block" style={{ width: '75%', height: 24 }} />
              <div className="skel-block" style={{ width: '65%', height: 11 }} />
            </div>
          ))}
        </div>

        <div className="bento bento-main">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="skel-block" style={{ width: 160, height: 16 }} />
            <div className="cat-split">
              <div className="skel-block" style={{ width: 170, height: 170, borderRadius: '50%', margin: '0 auto' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[1, 2, 3, 4].map((k) => (
                  <div key={k} className="skel-block" style={{ width: '100%', height: 34, borderRadius: 10 }} />
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="skel-block" style={{ width: 170, height: 16, marginBottom: 4 }} />
            {[1, 2, 3].map((k) => (
              <div key={k} className="skel-row">
                <div className="skel-block" style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="skel-block" style={{ width: '62%', height: 13 }} />
                  <div className="skel-block" style={{ width: '44%', height: 10 }} />
                </div>
                <div className="skel-block" style={{ width: 64, height: 22 }} />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="skel-block" style={{ width: 160, height: 16, marginBottom: 14 }} />
          <div className="skel-block" style={{ width: '100%', height: 220, borderRadius: 12 }} />
        </div>
      </div>
    );
  }

  return (
    <div aria-busy="true" aria-label="Cargando sección">
      <div className="view-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="skel-block" style={{ width: 110, height: 11 }} />
          <div className="skel-block" style={{ width: 190, height: 28 }} />
        </div>
        <div className="skel-block" style={{ width: 130, height: 34, borderRadius: 10 }} />
      </div>

      <div className="sum-strip">
        <div className="sum-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="skel-block" style={{ width: '48%', height: 11 }} />
          <div className="skel-block" style={{ width: '64%', height: 24 }} />
        </div>
        <div className="sum-box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="skel-block" style={{ width: '48%', height: 11 }} />
          <div className="skel-block" style={{ width: '64%', height: 24 }} />
        </div>
      </div>

      <div className="card">
        {[1, 2, 3, 4, 5].map((k) => (
          <div key={k} className="skel-row">
            <div className="skel-block" style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0 }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="skel-block" style={{ width: `${55 + (k % 3) * 12}%`, height: 13 }} />
              <div className="skel-block" style={{ width: '38%', height: 10 }} />
            </div>
            <div className="skel-block" style={{ width: 72, height: 16 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
