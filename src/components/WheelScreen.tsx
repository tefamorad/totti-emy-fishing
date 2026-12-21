import React, { useState } from 'react';
import { DEFAULT_REWARDS } from '../game/catalog';
import { sound } from '../game/sound';
import type { PlayerId, SavedGameState } from '../game/types';

interface WheelScreenProps {
  state: SavedGameState;
  lastWinner: PlayerId | 'draw' | null;
  onChangeState: (next: SavedGameState) => void;
}

const SLICE_COLORS = [
  '#0284c7',
  '#e11d48',
  '#f59e0b',
  '#0d9488',
  '#ea580c',
  '#0369a1',
  '#be123c',
  '#d97706',
];

export const WheelScreen: React.FC<WheelScreenProps> = ({ state, lastWinner, onChangeState }) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pickedReward, setPickedReward] = useState<string | null>(null);
  const [newRewardText, setNewRewardText] = useState('');

  const rewards = state.rewards.length >= 2 ? state.rewards : DEFAULT_REWARDS;
  const sliceAngle = 360 / rewards.length;

  const spinWheel = () => {
    if (spinning) return;
    setSpinning(true);
    setPickedReward(null);

    const chosenIndex = Math.floor(Math.random() * rewards.length);
    const extraTurns = 5 + Math.floor(Math.random() * 3);
    // Align chosenIndex center under top pointer (0 deg / 270 deg SVG offset)
    const sliceCenter = chosenIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - sliceCenter + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRot = rotation + extraTurns * 360 + delta;
    setRotation(nextRot);

    // Subtle ticks while spinning
    let tick = 0;
    const interval = window.setInterval(() => {
      tick++;
      sound.playWheelTick();
      if (tick >= 16) window.clearInterval(interval);
    }, 220);

    window.setTimeout(() => {
      window.clearInterval(interval);
      setSpinning(false);
      setPickedReward(rewards[chosenIndex]);
      sound.playRareCatch();
    }, 4250);
  };

  const addReward = () => {
    const clean = newRewardText.trim();
    if (!clean || rewards.length >= 12) return;
    sound.playTap();
    onChangeState({ ...state, rewards: [...rewards, clean] });
    setNewRewardText('');
  };

  const removeReward = (idx: number) => {
    if (rewards.length <= 2) return;
    sound.playTap();
    onChangeState({ ...state, rewards: rewards.filter((_, i) => i !== idx) });
  };

  const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const buildSlicePath = (index: number) => {
    const start = index * sliceAngle;
    const end = start + sliceAngle;
    const p1 = polarToCartesian(150, 150, 142, start);
    const p2 = polarToCartesian(150, 150, 142, end);
    const largeArc = sliceAngle > 180 ? 1 : 0;
    return `M 150 150 L ${p1.x} ${p1.y} A 142 142 0 ${largeArc} 1 ${p2.x} ${p2.y} Z`;
  };

  return (
    <div className="screen-stack">
      <div className="card">
        <div className="card-title-row">
          <h2 className="card-title">🎡 عجلة مكافآت توتي وإيمي</h2>
          {lastWinner && (
            <span className="mode-tag">
              {lastWinner === 'draw'
                ? 'تعادل جميل ❤️'
                : `مكافأة لـ ${state.players[lastWinner].name} 👑`}
            </span>
          )}
        </div>
        <p className="card-hint" style={{ marginBottom: 8 }}>
          بعد كل مباراة، الكسبان يلف العجلة والنتيجة اللي تقف عليها لازم تتنفذ! 😄❤️
        </p>

        <div className="wheel-stage">
          <div className="wheel-container">
            <div className="wheel-pointer" />
            <svg
              viewBox="0 0 300 300"
              className="wheel-svg"
              style={{ transform: `rotate(${rotation}deg)` }}
            >
              <circle cx="150" cy="150" r="148" fill="#0d3b54" />
              {rewards.map((label, i) => {
                const midAngle = i * sliceAngle + sliceAngle / 2;
                const textPos = polarToCartesian(150, 150, 92, midAngle);
                const shortLabel = label.length > 16 ? `${label.slice(0, 15)}…` : label;
                const textAngle = midAngle > 180 ? midAngle + 90 : midAngle - 90;
                return (
                  <g key={`${label}-${i}`}>
                    <path
                      d={buildSlicePath(i)}
                      fill={SLICE_COLORS[i % SLICE_COLORS.length]}
                      stroke="#fffaf2"
                      strokeWidth="2.2"
                    />
                    <text
                      x={textPos.x}
                      y={textPos.y}
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textAngle}, ${textPos.x}, ${textPos.y})`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="150" cy="150" r="24" fill="#fffaf2" stroke="#0d3b54" strokeWidth="4" />
              <text x="150" y="153" textAnchor="middle" fontSize="16">
                ❤️
              </text>
            </svg>
          </div>

          {pickedReward && (
            <div
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 16,
                background: 'linear-gradient(135deg, #ffe4e6, #fef3c7)',
                textAlign: 'center',
                fontWeight: 900,
                fontSize: '1.05rem',
                color: '#9f1239',
              }}
            >
              🎉 المكافأة الفائزة: {pickedReward}
            </div>
          )}

          <button
            type="button"
            className="btn-primary emy"
            disabled={spinning}
            onClick={spinWheel}
          >
            {spinning ? 'العجلة بتلف... 🎲' : 'لف العجلة دلوقتي! 🎡'}
          </button>
        </div>
      </div>

      {/* Customize Couple Rewards */}
      <div className="card">
        <div className="card-title-row">
          <h3 className="card-title">✏️ عدّلوا مكافآتكم الخاصة</h3>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '6px 10px', fontSize: '0.75rem' }}
            onClick={() => onChangeState({ ...state, rewards: [...DEFAULT_REWARDS] })}
          >
            استرجاع الافتراضي
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            type="text"
            className="text-input"
            placeholder="اكتب مكافأة أو تحدي لطيف جديد..."
            value={newRewardText}
            onChange={(e) => setNewRewardText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addReward()}
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ background: '#0d3b54', color: '#fff' }}
            onClick={addReward}
          >
            إضافة +
          </button>
        </div>

        <div className="reward-chip-list">
          {rewards.map((r, i) => (
            <span key={`${r}-${i}`} className="reward-chip">
              <span>{r}</span>
              {rewards.length > 2 && (
                <button type="button" onClick={() => removeReward(i)} title="حذف">
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
