import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Trade Tape — Right Panel
 * 
 * EDUCATIONAL NOTE:
 * This "Time & Sales" tape shows every executed trade (fill). In real markets,
 * this is how you see actual transactions — not just resting orders, but
 * completed matches between a buyer and seller at a specific price.
 */
export default function TradeTape({ trades }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [trades.length]);

  // Compute last price to show directional indicator
  const lastPrice = trades.length > 0 ? trades[0].price : null;
  const prevPrice = trades.length > 1 ? trades[1].price : null;
  const direction = lastPrice !== null && prevPrice !== null
    ? (lastPrice > prevPrice ? 'up' : lastPrice < prevPrice ? 'down' : 'flat')
    : 'flat';

  return (
    <div className="panel" style={{ height: '100%' }}>
      {/* Header */}
      <div className="panel-header">
        <div className="dot" style={{ background: 'var(--color-accent-cyan)' }} />
        <span className="panel-header-title">Time & Sales</span>
        <span className="panel-header-subtitle">{trades.length} fills</span>
      </div>

      {/* Last price hero */}
      {lastPrice !== null && (
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--color-panel-border)',
          background: 'rgba(0, 0, 0, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div>
            <div className="info-label" style={{ marginBottom: '3px' }}>LAST PRICE</div>
            <div style={{
              fontSize: '20px',
              fontWeight: 900,
              color: direction === 'up' ? 'var(--color-bid-green)'
                : direction === 'down' ? 'var(--color-ask-red)'
                : 'var(--color-accent-cyan)',
              fontVariantNumeric: 'tabular-nums',
            }}>
              {direction === 'up' ? '▲ ' : direction === 'down' ? '▼ ' : ''}
              ${lastPrice.toFixed(2)}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="info-label" style={{ marginBottom: '3px' }}>LAST SIZE</div>
            <div style={{
              fontSize: '16px',
              fontWeight: 700,
              color: 'var(--color-text-primary)',
              fontVariantNumeric: 'tabular-nums',
            }}>
              {trades[0].qty.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Column headers */}
      <div className="col-headers">
        <span style={{ width: '60px' }}>TIME</span>
        <span style={{ width: '70px', textAlign: 'right' }}>PRICE</span>
        <span style={{ width: '56px', textAlign: 'right' }}>QTY</span>
        <span style={{ flex: 1, textAlign: 'right', paddingRight: '4px' }}>BUYER → SELLER</span>
      </div>

      {/* Trade list */}
      <div style={{ flex: 1, overflowY: 'auto' }} ref={scrollRef}>
        <AnimatePresence initial={false}>
          {trades.map((trade, i) => {
            const time = new Date(trade.timestamp);
            const timeStr = time.toLocaleTimeString('en-US', {
              hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
            });

            // Direction indicator for this trade
            const nextTrade = trades[i + 1];
            const tick = nextTrade
              ? (trade.price > nextTrade.price ? 'up' : trade.price < nextTrade.price ? 'down' : 'flat')
              : 'flat';

            return (
              <motion.div
                key={`${trade.timestamp}-${i}`}
                initial={{ opacity: 0, x: 16, height: 0 }}
                animate={{ opacity: 1, x: 0, height: 'auto' }}
                transition={{ duration: 0.25 }}
                className="trade-entry"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '7px 16px',
                  borderBottom: '1px solid rgba(26, 37, 64, 0.3)',
                  background: i === 0 ? 'rgba(0, 229, 255, 0.03)' : i % 2 !== 0 ? 'var(--color-row-alt)' : 'transparent',
                  fontSize: '11px',
                }}
              >
                {/* Time */}
                <span style={{
                  width: '60px',
                  fontVariantNumeric: 'tabular-nums',
                  color: 'var(--color-text-muted)',
                  fontWeight: 500,
                }}>
                  {timeStr}
                </span>

                {/* Price with tick */}
                <span style={{
                  width: '70px',
                  textAlign: 'right',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: tick === 'up' ? 'var(--color-bid-green)' : tick === 'down' ? 'var(--color-ask-red)' : 'var(--color-accent-cyan)',
                  fontSize: '12px',
                }}>
                  ${trade.price.toFixed(2)}
                </span>

                {/* Quantity */}
                <span style={{
                  width: '56px',
                  textAlign: 'right',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: 'var(--color-text-primary)',
                }}>
                  {trade.qty.toLocaleString()}
                </span>

                {/* Buyer → Seller */}
                <span style={{
                  flex: 1,
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                  paddingRight: '4px',
                }}>
                  <span style={{ color: 'var(--color-bid-green-soft)', fontWeight: 600 }}>#{trade.buyerId}</span>
                  <span style={{ color: 'var(--color-text-muted)', margin: '0 5px', fontSize: '10px' }}>→</span>
                  <span style={{ color: 'var(--color-ask-red-soft)', fontWeight: 600 }}>#{trade.sellerId}</span>
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {trades.length === 0 && (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <div className="icon">⏳</div>
            <div>Waiting for trade matches…</div>
            <div className="sub">Trades appear when bid ≥ ask</div>
          </div>
        )}
      </div>
    </div>
  );
}
