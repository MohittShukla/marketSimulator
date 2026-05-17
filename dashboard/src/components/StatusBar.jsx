export default function StatusBar({ connected, bookState, tradeCount }) {
  const { bestBid, bestAsk, spread, totalOrders, nextOrderId } = bookState;

  let bidVol = 0, askVol = 0;
  for (const l of bookState.bids) bidVol += l.totalQty;
  for (const l of bookState.asks) askVol += l.totalQty;
  const totalVol = bidVol + askVol;
  const imbalance = totalVol > 0 ? ((bidVol / totalVol) * 100).toFixed(1) : '50.0';
  const imbalanceColor = parseFloat(imbalance) > 55
    ? 'var(--color-bid-green)'
    : parseFloat(imbalance) < 45
    ? 'var(--color-ask-red)'
    : 'var(--color-text-secondary)';

  return (
    <div style={{
      background: 'var(--color-panel-header)',
      borderBottom: '1px solid var(--color-panel-border)',
      padding: '0 20px',
      height: '42px',
      display: 'flex',
      alignItems: 'center',
      gap: '20px',
      flexShrink: 0,
    }}>
      {/* Connection dot + status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          className={connected ? 'status-live' : ''}
          style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: connected ? 'var(--color-bid-green)' : 'var(--color-ask-red)',
            boxShadow: connected
              ? '0 0 8px rgba(0,230,118,0.4)'
              : '0 0 8px rgba(255,23,68,0.4)',
          }}
        />
        <span style={{
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '1px',
          color: connected ? 'var(--color-bid-green)' : 'var(--color-ask-red)',
        }}>
          {connected ? 'LIVE' : 'OFFLINE'}
        </span>
      </div>

      <div className="divider-v" style={{ height: '18px' }} />

      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: '13px',
          fontWeight: 800,
          letterSpacing: '2.5px',
          color: 'var(--color-text-primary)',
        }}>
          HFT ENGINE
        </span>
        <span style={{
          fontSize: '10px',
          fontWeight: 500,
          color: 'var(--color-text-muted)',
          letterSpacing: '1px',
        }}>
          DASHBOARD
        </span>
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Market stats */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        fontSize: '10px',
        fontWeight: 600,
        letterSpacing: '0.5px',
      }}>
        <Stat label="BID VOL" value={bidVol.toLocaleString()} color="var(--color-bid-green)" />
        <Stat label="ASK VOL" value={askVol.toLocaleString()} color="var(--color-ask-red)" />

        <div className="divider-v" style={{ height: '18px' }} />

        <Stat label="IMBALANCE" value={`${imbalance}%`} color={imbalanceColor} />
        <Stat label="RESTING" value={totalOrders} color="var(--color-text-secondary)" />
        <Stat label="FILLS" value={tradeCount} color="var(--color-accent-cyan)" />
        <Stat label="NEXT ID" value={`#${nextOrderId}`} color="var(--color-text-tertiary)" />
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}>
      <span style={{ fontSize: '8px', fontWeight: 700, letterSpacing: '1.2px', color: 'var(--color-text-muted)' }}>
        {label}
      </span>
      <span style={{ fontSize: '12px', fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </span>
    </div>
  );
}
