import React, { useEffect, useRef, useState } from 'react';
import Peer, { type DataConnection } from 'peerjs';
import { Copy, Wifi, X } from 'lucide-react';
import { sound } from '../game/sound';

interface OnlineRoomModalProps {
  onConnected: (conn: DataConnection, isHost: boolean) => void;
  onClose: () => void;
}

const ROOM_PREFIX = 'totti-emy-pier-';

export const OnlineRoomModal: React.FC<OnlineRoomModalProps> = ({ onConnected, onClose }) => {
  const [tab, setTab] = useState<'host' | 'join'>('host');
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [status, setStatus] = useState<string>('اختار إنشاء غرفة أو الانضمام بكود');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const peerRef = useRef<Peer | null>(null);
  const connectedRef = useRef(false);

  const cleanup = () => {
    if (!connectedRef.current && peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }
  };

  useEffect(() => {
    return () => cleanup();
  }, []);

  const createRoom = () => {
    sound.playTap();
    setError(null);
    cleanup();
    const code = String(1000 + Math.floor(Math.random() * 9000));
    setRoomCode(code);
    setStatus('جاري تجهيز الغرفة...');

    const peer = new Peer(`${ROOM_PREFIX}${code}`);
    peerRef.current = peer;

    peer.on('open', () => {
      setStatus(`الغرفة جاهزة! ابعت الكود (${code}) لحبيبتك عشان تنضم وتلعب بـ إيمي 🌺`);
    });

    peer.on('connection', (conn) => {
      setStatus('تم الاتصال! جاري بدء الصيد... 🎣');
      conn.on('open', () => {
        connectedRef.current = true;
        sound.playRareCatch();
        onConnected(conn, true);
      });
    });

    peer.on('error', (err) => {
      setError(`تعذر الاتصال حالياً (${err.type}). جربوا كود تاني أو وضع نفس الجهاز.`);
    });
  };

  const joinRoom = () => {
    const clean = joinCode.trim();
    if (clean.length < 4) {
      setError('اكتب الكود المكون من 4 أرقام.');
      return;
    }
    sound.playTap();
    setError(null);
    cleanup();
    setStatus('جاري الانضمام للغرفة...');

    const peer = new Peer();
    peerRef.current = peer;

    peer.on('open', () => {
      const conn = peer.connect(`${ROOM_PREFIX}${clean}`, { reliable: true });
      conn.on('open', () => {
        connectedRef.current = true;
        sound.playRareCatch();
        onConnected(conn, false);
      });
      conn.on('error', () => {
        setError('لم يتم العثور على الغرفة. اتأكد من الكود وإن المضيف فاتح الشاشة.');
      });
    });

    peer.on('error', (err) => {
      setError(`تعذر الانضمام (${err.type}). اتأكد من الكود وحاول تاني.`);
    });
  };

  const copyCode = () => {
    if (!roomCode) return;
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ textAlign: 'right' }}>
        <div className="card-title-row" style={{ marginBottom: 4 }}>
          <h2 className="card-title">
            <Wifi size={20} color="#0284c7" /> لعب أونلاين من موبايلين
          </h2>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: 6 }}
            onClick={() => {
              cleanup();
              onClose();
            }}
          >
            <X size={18} />
          </button>
        </div>

        <p className="card-hint">
          اتصال مباشر بين الموبايلين بدون سيرفر! المضيف بيلعب بـ <strong>توتي 🧢</strong> والضيف بيلعب بـ{' '}
          <strong>إيمي 🌺</strong>.
        </p>

        <div className="segmented-row">
          <button
            type="button"
            className={`seg-btn ${tab === 'host' ? 'totti-active' : ''}`}
            onClick={() => {
              setTab('host');
              setError(null);
            }}
          >
            🧢 إنشاء غرفة (توتي)
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'join' ? 'emy-active' : ''}`}
            onClick={() => {
              setTab('join');
              setError(null);
            }}
          >
            🌺 انضمام بكود (إيمي)
          </button>
        </div>

        {tab === 'host' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {roomCode ? (
              <div
                style={{
                  background: '#e0f2fe',
                  borderRadius: 16,
                  padding: 14,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 700 }}>
                  كود الغرفة السري
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '2.2rem',
                    fontWeight: 900,
                    letterSpacing: '0.18em',
                    color: '#075985',
                  }}
                >
                  {roomCode}
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginTop: 6 }}
                  onClick={copyCode}
                >
                  <Copy size={15} /> {copied ? 'تم النسخ ✓' : 'نسخ الكود'}
                </button>
              </div>
            ) : (
              <button type="button" className="btn-primary totti" onClick={createRoom}>
                إنشاء كود غرفة جديد 🎣
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              className="text-input"
              placeholder="اكتب كود الغرفة (مثلاً 4829)"
              style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '0.2em' }}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ''))}
            />
            <button type="button" className="btn-primary emy" onClick={joinRoom}>
              دخول الغرفة واللعب بـ إيمي 🌺
            </button>
          </div>
        )}

        <div
          style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            color: error ? '#dc2626' : '#0369a1',
            background: error ? '#fee2e2' : '#f0f9ff',
            padding: '10px 12px',
            borderRadius: 12,
            textAlign: 'center',
          }}
        >
          {error ?? status}
        </div>
      </div>
    </div>
  );
};
