import { useState, useEffect, useRef, useCallback } from 'react';

const WS_URL = 'ws://localhost:8765';
const RECONNECT_DELAY = 2000;

export function useEngine() {
  const [connected, setConnected] = useState(false);
  const [bookState, setBookState] = useState({
    bids: [],
    asks: [],
    bestBid: -1,
    bestAsk: -1,
    spread: -1,
    trades: [],
    engineLog: [],
    totalOrders: 0,
    nextOrderId: 1,
  });
  const [allTrades, setAllTrades] = useState([]);
  const [allLogs, setAllLogs] = useState([]);
  const [lastEventType, setLastEventType] = useState(null);
  
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log('[WS] Connected');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const { type, data, timestamp } = msg;

        setLastEventType(type);

        if (type === 'READY') return;

        setBookState(data);

        // Accumulate trades
        if (data.trades && data.trades.length > 0) {
          setAllTrades(prev => {
            const newTrades = data.trades.map(t => ({ ...t, timestamp }));
            const combined = [...newTrades, ...prev];
            return combined.slice(0, 200); // Keep last 200
          });
        }

        // Accumulate engine log
        if (data.engineLog && data.engineLog.length > 0) {
          setAllLogs(prev => {
            const newLogs = data.engineLog.map(l => ({ text: l, timestamp }));
            const combined = [...newLogs, ...prev];
            return combined.slice(0, 100); // Keep last 100
          });
        }
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      console.log('[WS] Disconnected, reconnecting...');
      reconnectTimerRef.current = setTimeout(connect, RECONNECT_DELAY);
    };

    ws.onerror = (err) => {
      console.error('[WS] Error:', err);
      ws.close();
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  const sendCommand = useCallback((action, payload = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action, ...payload }));
    }
  }, []);

  const addOrder = useCallback((qty, price, isBuy) => {
    sendCommand('ADD_ORDER', { qty, price, isBuy });
  }, [sendCommand]);

  const deleteOrder = useCallback((orderId) => {
    sendCommand('DELETE_ORDER', { orderId });
  }, [sendCommand]);

  const resetBook = useCallback(() => {
    setAllTrades([]);
    setAllLogs([]);
    sendCommand('RESET');
  }, [sendCommand]);

  return {
    connected,
    bookState,
    allTrades,
    allLogs,
    lastEventType,
    addOrder,
    deleteOrder,
    resetBook,
  };
}
