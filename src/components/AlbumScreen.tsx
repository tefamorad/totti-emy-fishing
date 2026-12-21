import React from 'react';
import { FISH_SPECIES } from '../game/catalog';
import { sound } from '../game/sound';
import type { SavedGameState } from '../game/types';

interface AlbumScreenProps {
  state: SavedGameState;
  onChangeState: (next: SavedGameState) => void;
}

export const AlbumScreen: React.FC<AlbumScreenProps> = ({ state, onChangeState }) => {
  const discoveredCount = Object.keys(state.fishDex).length;

  const claimQuest = (questId: string) => {
    const q = state.quests.find((item) => item.id === questId);
    if (!q || q.claimed || q.current < q.target) return;
    sound.playRareCatch();
    onChangeState({
      ...state,
      quests: state.quests.map((item) =>
        item.id === questId ? { ...item, claimed: true } : item
      ),
      players: {
        totti: { ...state.players.totti, pearls: state.players.totti.pearls + q.rewardPearls },
        emy: { ...state.players.emy, pearls: state.players.emy.pearls + q.rewardPearls },
      },
    });
  };

  return (
    <div className="screen-stack">
      {/* Daily Couple Quests */}
      <div className="card">
        <div className="card-title-row">
          <h2 className="card-title">🏆 مهام توتي وإيمي المشتركة</h2>
          <span className="card-hint">المكافأة بتروح للاتنين سوا!</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.current / q.target) * 100));
            const ready = q.current >= q.target && !q.claimed;
            return (
              <div key={q.id} className="quest-row">
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                    {q.emoji} {q.title}
                  </div>
                  <div className="card-hint">
                    التقدم: {q.current} / {q.target} • المكافأة: 🪙 +{q.rewardPearls} لكل واحد
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  className={`shop-buy-btn ${q.claimed ? 'equipped-btn' : ready ? 'equip-btn' : ''}`}
                  style={{ width: 'auto', minWidth: 92 }}
                  disabled={!ready}
                  onClick={() => claimQuest(q.id)}
                >
                  {q.claimed ? '✓ اتستلمت' : ready ? 'استلم 🎁' : `${pct}%`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Fish Encyclopedia */}
      <div className="card">
        <div className="card-title-row">
          <h2 className="card-title">📖 ألبوم الصيد البحري</h2>
          <span className="card-hint">
            اكتشفتوا {discoveredCount} / {FISH_SPECIES.length} كائن
          </span>
        </div>

        <div className="fish-dex-grid">
          {FISH_SPECIES.map((sp) => {
            const entry = state.fishDex[sp.kind];
            const unlocked = Boolean(entry);
            return (
              <div key={sp.kind} className={`dex-card ${unlocked ? '' : 'locked'}`}>
                <div style={{ fontSize: '2rem', lineHeight: 1.1 }}>{unlocked ? sp.emoji : '❓'}</div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                  {unlocked ? sp.name : 'كائن غامض'}
                </div>
                <div className="card-hint" style={{ fontSize: '0.72rem' }}>
                  {sp.kind === 'shark'
                    ? '👑 فوز فوري بالجولة!'
                    : `${sp.points >= 0 ? '+' : ''}${sp.points} نقطة`}
                </div>
                {unlocked && entry ? (
                  <span className="mode-tag">
                    اتصادت {entry.count}× • آخر صياد:{' '}
                    {entry.caughtByLast === 'totti' ? 'توتي' : 'إيمي'}
                  </span>
                ) : (
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{sp.desc}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
