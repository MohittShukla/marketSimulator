import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Engine X-Ray / Teacher Panel — Left Panel
 * 
 * EDUCATIONAL NOTE:
 * This panel explains in plain English what the C++ engine just did internally.
 * It highlights C++ data structure operations: std::map lookups, linked-list
 * node deletions, pointer updates, and order_map erasures.
 */
export default function EngineXRay({ logs, bookState }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [logs.length]);

  function highlightLog(text) {
    // Split on whitespace but preserve it
    const tokens = text.split(/(\s+)/);
    return tokens.map((token, idx) => {
      // Dollar values
      if (/^\$\d+/.test(token))
        return <span key={idx} style={{ color: 'var(--color-spread-amber)', fontWeight: 700 }}>{token}</span>;
      // Order IDs
      if (/^#\d+/.test(token))
        return <span key={idx} style={{ color: 'var(--color-accent-cyan)', fontWeight: 700 }}>{token}</span>;
      // Buy/Sell keywords
      if (/^(Buy|Sell)$/i.test(token)) {
        const c = token.toLowerCase() === 'buy' ? 'var(--color-bid-green)' : 'var(--color-ask-red)';
        return <span key={idx} style={{ color: c, fontWeight: 800 }}>{token}</span>;
      }
      // C++ structure terms
      if (/^(Bids|Asks|order_map|linked|list|Head|pointer|Spread|Node|map|std::map)$/i.test(token))
        return <span key={idx} style={{ color: 'var(--color-accent-blue)', fontWeight: 700 }}>{token}</span>;
      // Action verbs
      if (/^(swept|Deleted|Modified|erased|widened|narrowed|filled|resting|Matched|Cancel|Seeding|Seeded|placed|received|found|removed|updated)$/i.test(token))
        return <span key={idx} style={{ color: 'var(--color-accent-purple)', fontWeight: 700 }}>{token}</span>;
      // Share quantities
      if (/^\d+$/.test(token))
        return <span key={idx} style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>{token}</span>;
      return <span key={idx}>{token}</span>;
    });
  }

  return (
    <div className="panel" style={{ height: '100%' }}>
      {/* Header */}
      <div className="panel-header">
        <div className="dot" style={{ background: 'var(--color-accent-blue)' }} />
        <span className="panel-header-title">Engine X-Ray</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="status-live" style={{
            display: 'inline-block', width: '6px', height: '6px',
            borderRadius: '50%', background: 'var(--color-bid-green)',
          }} />
          <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--color-text-muted)', letterSpacing: '1px' }}>
            TELEMETRY
          </span>
        </div>
      </div>

      {/* Quick stats row */}
      <div style={{
        padding: '10px 16px',
        borderBottom: '1px solid var(--color-panel-border)',
        background: 'rgba(0, 0, 0, 0.2)',
        display: 'flex',
        gap: '16px',
      }}>
        <MiniStat label="DATA STRUCTURE" value="std::map + DLL" />
        <MiniStat label="LOOKUP" value="O(1)" />
        <MiniStat label="MATCH" value="O(log n)" />
      </div>

      {/* Legend */}
      <div style={{
        padding: '8px 16px',
        borderBottom: '1px solid var(--color-panel-border)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '12px',
        fontSize: '9px',
        fontWeight: 600,
      }}>
        <LegendItem color="var(--color-bid-green)" label="BUY" />
        <LegendItem color="var(--color-ask-red)" label="SELL" />
        <LegendItem color="var(--color-spread-amber)" label="PRICE" />
        <LegendItem color="var(--color-accent-cyan)" label="ORDER ID" />
        <LegendItem color="var(--color-accent-blue)" label="C++ STRUCT" />
        <LegendItem color="var(--color-accent-purple)" label="ACTION" />
      </div>

      {/* Log entries */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }} ref={scrollRef}>
        <AnimatePresence initial={false}>
          {logs.map((log, i) => {
            const time = new Date(log.timestamp);
            const ts = time.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const ms = String(time.getMilliseconds()).padStart(3, '0');

            return (
              <motion.div
                key={`${log.timestamp}-${i}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="log-entry"
                style={{
                  marginBottom: '6px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: i === 0 ? 'rgba(68, 138, 255, 0.05)' : 'transparent',
                  borderLeft: i === 0 ? '3px solid var(--color-accent-blue)' : '3px solid transparent',
                }}
              >
                {/* Timestamp */}
                <div style={{
                  fontSize: '9px',
                  fontVariantNumeric: 'tabular-nums',
                  marginBottom: '5px',
                  color: 'var(--color-text-muted)',
                  fontWeight: 600,
                  letterSpacing: '0.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <span style={{
                    display: 'inline-block',
                    width: '4px', height: '4px',
                    borderRadius: '50%',
                    background: i === 0 ? 'var(--color-accent-blue)' : 'var(--color-text-muted)',
                  }} />
                  {ts}.{ms}
                  {i === 0 && (
                    <span style={{
                      background: 'rgba(68, 138, 255, 0.15)',
                      color: 'var(--color-accent-blue)',
                      padding: '1px 6px',
                      borderRadius: '3px',
                      fontSize: '8px',
                      fontWeight: 700,
                      letterSpacing: '1px',
                    }}>LATEST</span>
                  )}
                </div>
                {/* Log text with syntax highlighting */}
                <div style={{
                  fontSize: '11.5px',
                  lineHeight: '1.65',
                  color: 'var(--color-text-secondary)',
                  wordBreak: 'break-word',
                }}>
                  {highlightLog(log.text)}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {logs.length === 0 && (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <div className="icon">🔬</div>
            <div>Engine telemetry will appear here</div>
            <div className="sub">Submit an order to see the C++ internals</div>
          </div>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div>
      <div className="info-label" style={{ marginBottom: '2px' }}>{label}</div>
      <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>{value}</div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: color, opacity: 0.8 }} />
      <span style={{ color: 'var(--color-text-muted)', letterSpacing: '1px' }}>{label}</span>
    </div>
  );
}
