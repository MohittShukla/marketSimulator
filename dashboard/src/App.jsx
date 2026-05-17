import { useEngine } from './hooks/useEngine';
import StatusBar from './components/StatusBar';
import EngineXRay from './components/EngineXRay';
import DepthLadder from './components/DepthLadder';
import TradeTape from './components/TradeTape';
import ControlDeck from './components/ControlDeck';

export default function App() {
  const {
    connected,
    bookState,
    allTrades,
    allLogs,
    addOrder,
    deleteOrder,
    resetBook,
  } = useEngine();

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--color-terminal-bg)',
      overflow: 'hidden',
    }}>
      {/* CRT scanline effect */}
      <div className="scanline-overlay" />

      {/* ── Top Status Bar ── */}
      <StatusBar connected={connected} bookState={bookState} tradeCount={allTrades.length} />

      {/* ── Main 3-Column Layout ── */}
      <div style={{
        flex: 1,
        display: 'flex',
        gap: '8px',
        padding: '8px',
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {/* Left: Engine X-Ray (30%) */}
        <div style={{ width: '30%', minWidth: '300px', display: 'flex', flexDirection: 'column' }}>
          <EngineXRay logs={allLogs} bookState={bookState} />
        </div>

        {/* Center: Depth of Market (42%) */}
        <div style={{ flex: 1, minWidth: '380px', display: 'flex', flexDirection: 'column' }}>
          <DepthLadder
            bids={bookState.bids}
            asks={bookState.asks}
            bestBid={bookState.bestBid}
            bestAsk={bookState.bestAsk}
            spread={bookState.spread}
          />
        </div>

        {/* Right: Trade Tape (28%) */}
        <div style={{ width: '28%', minWidth: '280px', display: 'flex', flexDirection: 'column' }}>
          <TradeTape trades={allTrades} />
        </div>
      </div>

      {/* ── Bottom: Control Deck ── */}
      <div style={{ padding: '0 8px 8px 8px', flexShrink: 0 }}>
        <ControlDeck
          bookState={bookState}
          addOrder={addOrder}
          deleteOrder={deleteOrder}
          resetBook={resetBook}
        />
      </div>
    </div>
  );
}
