import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Depth of Market (DOM) Ladder — Center Panel
 * 
 * EDUCATIONAL NOTE:
 * This displays the limit order book. Asks (sell orders) are shown on top in red.
 * Bids (buy orders) are shown on the bottom in green. The gap between the best
 * bid and best ask is called the "spread". Volume bars show relative liquidity.
 */
export default function DepthLadder({ bids, asks, bestBid, bestAsk, spread }) {
  const maxVolume = useMemo(() => {
    let max = 1;
    for (const level of bids) max = Math.max(max, level.totalQty);
    for (const level of asks) max = Math.max(max, level.totalQty);
    return max;
  }, [bids, asks]);

  // Asks: highest at top, lowest (near spread) at bottom
  const sortedAsks = useMemo(() => {
    return [...asks].sort((a, b) => b.price - a.price).slice(0, 10);
  }, [asks]);

  // Bids: highest (near spread) at top, lowest at bottom
  const sortedBids = useMemo(() => {
    return [...bids].slice(0, 10);
  }, [bids]);

  // Compute cumulative volumes for extra educational context
  const askCumulative = useMemo(() => {
    const reversed = [...sortedAsks].reverse();
    let cum = 0;
    const map = {};
    for (const a of reversed) {
      cum += a.totalQty;
      map[a.price] = cum;
    }
    return map;
  }, [sortedAsks]);

  const bidCumulative = useMemo(() => {
    let cum = 0;
    const map = {};
    for (const b of sortedBids) {
      cum += b.totalQty;
      map[b.price] = cum;
    }
    return map;
  }, [sortedBids]);

  return (
    <div className="panel" style={{ height: '100%' }}>
      {/* Header */}
      <div className="panel-header">
        <div className="dot" style={{ background: 'var(--color-ask-red)' }} />
        <span className="panel-header-title">Depth of Market</span>
        <span className="panel-header-subtitle">
          {asks.length} ask levels · {bids.length} bid levels
        </span>
      </div>

      {/* Column headers */}
      <div className="col-headers">
        <span style={{ width: '56px' }}>#ORD</span>
        <span style={{ width: '80px', textAlign: 'right' }}>SIZE</span>
        <span style={{ width: '80px', textAlign: 'right' }}>CUMUL</span>
        <span style={{ flex: 1, textAlign: 'center' }}>VOLUME BAR</span>
        <span style={{ width: '90px', textAlign: 'right' }}>PRICE</span>
      </div>

      {/* ── ASKS (top half) ── */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <AnimatePresence mode="popLayout">
          {sortedAsks.map((level, idx) => (
            <motion.div
              key={`ask-${level.price}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="level-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '5px 16px',
                minHeight: '32px',
                borderBottom: '1px solid rgba(26, 37, 64, 0.3)',
                background: idx % 2 === 0 ? 'transparent' : 'var(--color-row-alt)',
              }}
            >
              {/* Order count */}
              <span style={{ width: '56px', fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                {level.orders.length}
              </span>

              {/* Size */}
              <span style={{
                width: '80px',
                textAlign: 'right',
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--color-ask-red)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {level.totalQty.toLocaleString()}
              </span>

              {/* Cumulative */}
              <span style={{
                width: '80px',
                textAlign: 'right',
                fontSize: '10px',
                fontWeight: 500,
                color: 'var(--color-text-muted)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {(askCumulative[level.price] || 0).toLocaleString()}
              </span>

              {/* Volume bar */}
              <div style={{ flex: 1, padding: '0 12px', display: 'flex', justifyContent: 'flex-end' }}>
                <motion.div
                  className="depth-bar"
                  style={{
                    height: '18px',
                    background: 'linear-gradient(90deg, transparent 0%, var(--color-ask-red-dim) 100%)',
                    boxShadow: '0 0 12px var(--color-ask-red-glow)',
                    borderRight: '2px solid var(--color-ask-red)',
                  }}
                  initial={false}
                  animate={{ width: `${Math.max((level.totalQty / maxVolume) * 100, 3)}%` }}
                  transition={{ duration: 0.35, ease: [0.25, 0.8, 0.25, 1] }}
                />
              </div>

              {/* Price */}
              <span style={{
                width: '90px',
                textAlign: 'right',
                fontSize: '13px',
                fontWeight: 800,
                color: 'var(--color-ask-red)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                ${level.price.toFixed(2)}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── SPREAD ── */}
      <div className="spread-badge" style={{
        margin: '6px 12px',
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {/* Left: bid */}
        <div style={{ textAlign: 'center' }}>
          <div className="info-label" style={{ marginBottom: '2px' }}>BEST BID</div>
          <div style={{
            fontSize: '16px',
            fontWeight: 800,
            color: 'var(--color-bid-green)',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {bestBid >= 0 ? `$${bestBid.toFixed(2)}` : '—'}
          </div>
        </div>

        {/* Center: spread */}
        <div style={{ textAlign: 'center' }}>
          <div className="info-label" style={{ marginBottom: '2px' }}>SPREAD</div>
          <motion.div
            key={spread}
            initial={{ scale: 1.4, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            style={{
              fontSize: '22px',
              fontWeight: 900,
              color: 'var(--color-spread-amber)',
              fontVariantNumeric: 'tabular-nums',
              textShadow: '0 0 20px rgba(255, 171, 0, 0.3)',
            }}
          >
            {spread >= 0 ? `$${spread.toFixed(2)}` : '—'}
          </motion.div>
          {spread >= 0 && bestAsk > 0 && (
            <div style={{ fontSize: '9px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
              {((spread / bestAsk) * 100).toFixed(2)}% of ask
            </div>
          )}
        </div>

        {/* Right: ask */}
        <div style={{ textAlign: 'center' }}>
          <div className="info-label" style={{ marginBottom: '2px' }}>BEST ASK</div>
          <div style={{
            fontSize: '16px',
            fontWeight: 800,
            color: 'var(--color-ask-red)',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {bestAsk >= 0 ? `$${bestAsk.toFixed(2)}` : '—'}
          </div>
        </div>
      </div>

      {/* ── BIDS (bottom half) ── */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <AnimatePresence mode="popLayout">
          {sortedBids.map((level, idx) => (
            <motion.div
              key={`bid-${level.price}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="level-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '5px 16px',
                minHeight: '32px',
                borderBottom: '1px solid rgba(26, 37, 64, 0.3)',
                background: idx % 2 === 0 ? 'transparent' : 'var(--color-row-alt)',
              }}
            >
              {/* Order count */}
              <span style={{ width: '56px', fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                {level.orders.length}
              </span>

              {/* Size */}
              <span style={{
                width: '80px',
                textAlign: 'right',
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--color-bid-green)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {level.totalQty.toLocaleString()}
              </span>

              {/* Cumulative */}
              <span style={{
                width: '80px',
                textAlign: 'right',
                fontSize: '10px',
                fontWeight: 500,
                color: 'var(--color-text-muted)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {(bidCumulative[level.price] || 0).toLocaleString()}
              </span>

              {/* Volume bar */}
              <div style={{ flex: 1, padding: '0 12px' }}>
                <motion.div
                  className="depth-bar"
                  style={{
                    height: '18px',
                    background: 'linear-gradient(270deg, transparent 0%, var(--color-bid-green-dim) 100%)',
                    boxShadow: '0 0 12px var(--color-bid-green-glow)',
                    borderLeft: '2px solid var(--color-bid-green)',
                  }}
                  initial={false}
                  animate={{ width: `${Math.max((level.totalQty / maxVolume) * 100, 3)}%` }}
                  transition={{ duration: 0.35, ease: [0.25, 0.8, 0.25, 1] }}
                />
              </div>

              {/* Price */}
              <span style={{
                width: '90px',
                textAlign: 'right',
                fontSize: '13px',
                fontWeight: 800,
                color: 'var(--color-bid-green)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                ${level.price.toFixed(2)}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
