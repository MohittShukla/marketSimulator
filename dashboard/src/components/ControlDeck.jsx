import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Control Deck — Bottom Panel
 * 
 * Manual order entry + preset simulation buttons.
 */
export default function ControlDeck({ bookState, addOrder, deleteOrder, resetBook }) {
  const [autoHFT, setAutoHFT] = useState(false);
  const [hftSpeed, setHftSpeed] = useState(100);
  const intervalRef = useRef(null);

  // Manual order form state
  const [manualQty, setManualQty] = useState(50);
  const [manualPrice, setManualPrice] = useState(100);

  const { bestBid, bestAsk, totalOrders } = bookState;
  const midPrice = (bestBid >= 0 && bestAsk >= 0) ? Math.round((bestBid + bestAsk) / 2) : 100;

  // Keep manual price near the market when it changes
  useEffect(() => {
    if (bestBid >= 0 && bestAsk >= 0) {
      setManualPrice(midPrice);
    }
  }, [bestBid >= 0 && bestAsk >= 0]); // only on first seed

  const randomNear = (center, range) => center + Math.floor(Math.random() * (range * 2 + 1)) - range;
  const randomQty = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  const retailBuy = useCallback(() => {
    addOrder(randomQty(1, 100), randomNear(midPrice, 3), true);
  }, [addOrder, midPrice]);

  const retailSell = useCallback(() => {
    addOrder(randomQty(1, 100), randomNear(midPrice, 3), false);
  }, [addOrder, midPrice]);

  const hedgeSweepBuy = useCallback(() => {
    const price = bestAsk >= 0 ? bestAsk + 20 : midPrice + 20;
    addOrder(500, price, true);
  }, [addOrder, bestAsk, midPrice]);

  const hedgeSweepSell = useCallback(() => {
    const price = bestBid >= 0 ? Math.max(bestBid - 20, 1) : Math.max(midPrice - 20, 1);
    addOrder(500, price, false);
  }, [addOrder, bestBid, midPrice]);

  const mmCancel = useCallback(() => {
    const allOrders = [];
    for (const level of bookState.bids) for (const o of level.orders) allOrders.push(o.id);
    for (const level of bookState.asks) for (const o of level.orders) allOrders.push(o.id);
    if (allOrders.length > 0) {
      const randId = allOrders[Math.floor(Math.random() * allOrders.length)];
      deleteOrder(randId);
    }
  }, [bookState, deleteOrder]);

  // Manual submit handlers
  const handleManualBuy = useCallback(() => {
    if (manualQty > 0 && manualPrice > 0) {
      addOrder(manualQty, manualPrice, true);
    }
  }, [addOrder, manualQty, manualPrice]);

  const handleManualSell = useCallback(() => {
    if (manualQty > 0 && manualPrice > 0) {
      addOrder(manualQty, manualPrice, false);
    }
  }, [addOrder, manualQty, manualPrice]);

  // Auto-HFT mode
  useEffect(() => {
    if (autoHFT) {
      intervalRef.current = setInterval(() => {
        const isBuy = Math.random() > 0.5;
        const qty = randomQty(5, 80);
        const price = randomNear(midPrice, 4);
        addOrder(qty, Math.max(price, 1), isBuy);
      }, hftSpeed);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [autoHFT, hftSpeed, addOrder, midPrice]);

  // Input style shared across form fields
  const inputStyle = {
    background: 'var(--color-panel-bg)',
    border: '1px solid var(--color-panel-border)',
    color: 'var(--color-text-primary)',
    borderRadius: '6px',
    padding: '8px 10px',
    fontSize: '13px',
    fontFamily: 'var(--font-mono)',
    fontWeight: 700,
    width: '90px',
    textAlign: 'center',
    outline: 'none',
    fontVariantNumeric: 'tabular-nums',
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="dot" style={{ background: 'var(--color-spread-amber)' }} />
        <span className="panel-header-title">Control Deck</span>
        <span className="panel-header-subtitle">
          {totalOrders} resting · mid ${midPrice}
        </span>
      </div>

      <div style={{
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'stretch',
        gap: '20px',
        flexWrap: 'wrap',
      }}>

        {/* ═══════════════════════════════════════════════ */}
        {/* MANUAL ORDER ENTRY — the new feature            */}
        {/* ═══════════════════════════════════════════════ */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          padding: '12px 16px',
          background: 'rgba(255, 255, 255, 0.015)',
          border: '1px solid var(--color-panel-border)',
          borderRadius: '8px',
          minWidth: '280px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div className="info-label">MANUAL ORDER</div>
              <div style={{ fontSize: '9px', color: 'var(--color-text-muted)', marginTop: '1px' }}>
                Enter your own price & quantity
              </div>
            </div>
            {/* Quick-fill mid price */}
            {midPrice > 0 && (
              <button
                onClick={() => setManualPrice(midPrice)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-panel-border)',
                  color: 'var(--color-text-muted)',
                  borderRadius: '4px',
                  padding: '3px 8px',
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  letterSpacing: '0.5px',
                }}
                title="Set price to current midpoint"
              >
                MID ${midPrice}
              </button>
            )}
          </div>

          {/* Input row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Quantity */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <label style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '1.2px', color: 'var(--color-text-muted)' }}>
                QTY
              </label>
              <input
                type="number"
                min="1"
                max="9999"
                value={manualQty}
                onChange={e => setManualQty(Math.max(1, parseInt(e.target.value) || 1))}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--color-accent-blue)'}
                onBlur={e => e.target.style.borderColor = 'var(--color-panel-border)'}
              />
            </div>

            {/* Price */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <label style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '1.2px', color: 'var(--color-text-muted)' }}>
                PRICE $
              </label>
              <input
                type="number"
                min="1"
                max="9999"
                value={manualPrice}
                onChange={e => setManualPrice(Math.max(1, parseInt(e.target.value) || 1))}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = 'var(--color-accent-blue)'}
                onBlur={e => e.target.style.borderColor = 'var(--color-panel-border)'}
              />
            </div>

            {/* Buy / Sell */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1 }}>
              <label style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '1.2px', color: 'transparent' }}>
                ACT
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="control-btn buy" onClick={handleManualBuy} style={{ flex: 1, padding: '8px 12px' }}>
                  BUY
                </button>
                <button className="control-btn sell" onClick={handleManualSell} style={{ flex: 1, padding: '8px 12px' }}>
                  SELL
                </button>
              </div>
            </div>
          </div>

          {/* Price context helper */}
          <div style={{
            display: 'flex',
            gap: '12px',
            fontSize: '9px',
            color: 'var(--color-text-muted)',
          }}>
            {bestBid >= 0 && (
              <span>
                Bid: <span style={{ color: 'var(--color-bid-green)', cursor: 'pointer' }} onClick={() => setManualPrice(bestBid)}>${bestBid}</span>
              </span>
            )}
            {bestAsk >= 0 && (
              <span>
                Ask: <span style={{ color: 'var(--color-ask-red)', cursor: 'pointer' }} onClick={() => setManualPrice(bestAsk)}>${bestAsk}</span>
              </span>
            )}
            <span style={{ fontSize: '8px', color: 'var(--color-text-muted)', opacity: 0.6 }}>
              click a price to fill it in
            </span>
          </div>
        </div>

        <div className="divider-v" />

        {/* ═══════════════════════════════════════════════ */}
        {/* PRESETS                                         */}
        {/* ═══════════════════════════════════════════════ */}

        {/* Retail */}
        <ButtonGroup label="RETAIL TRADER" sublabel="1–100 shares, random price">
          <button className="control-btn buy" onClick={retailBuy}>↑ Buy Random</button>
          <button className="control-btn sell" onClick={retailSell}>↓ Sell Random</button>
        </ButtonGroup>

        <div className="divider-v" />

        {/* Hedge Fund */}
        <ButtonGroup label="HEDGE FUND SWEEP" sublabel="500-share aggressive order">
          <button className="control-btn buy" onClick={hedgeSweepBuy}>⚡ Sweep Buy</button>
          <button className="control-btn sell" onClick={hedgeSweepSell}>⚡ Sweep Sell</button>
        </ButtonGroup>

        <div className="divider-v" />

        {/* MM Cancel */}
        <ButtonGroup label="MARKET MAKER" sublabel="Cancel a resting order">
          <button className="control-btn warning" onClick={mmCancel}>✕ Cancel Random</button>
        </ButtonGroup>

        <div className="divider-v" />

        {/* Auto HFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="info-label">AUTO-HFT MODE</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className={`toggle-track ${autoHFT ? 'active' : ''}`} onClick={() => setAutoHFT(!autoHFT)}>
              <div className="toggle-thumb" />
            </div>
            <span style={{
              fontSize: '11px', fontWeight: 700,
              color: autoHFT ? 'var(--color-accent-blue)' : 'var(--color-text-muted)',
              minWidth: '30px',
            }}>
              {autoHFT ? 'ON' : 'OFF'}
            </span>
            {autoHFT && (
              <select className="hft-select" value={hftSpeed} onChange={e => setHftSpeed(Number(e.target.value))}>
                <option value={200}>5/sec</option>
                <option value={100}>10/sec</option>
                <option value={50}>20/sec</option>
              </select>
            )}
          </div>
        </div>

        <div style={{ flex: 1 }} />

        {/* Reset */}
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button className="control-btn ghost" onClick={resetBook}>↻ Reset Engine</button>
        </div>
      </div>
    </div>
  );
}

function ButtonGroup({ label, sublabel, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div>
        <div className="info-label">{label}</div>
        <div style={{ fontSize: '9px', color: 'var(--color-text-muted)', marginTop: '1px', fontWeight: 400 }}>
          {sublabel}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>{children}</div>
    </div>
  );
}
