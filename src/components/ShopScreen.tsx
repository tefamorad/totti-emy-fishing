import React, { useState } from 'react';
import tottiAvatar from '../assets/totti.jpg';
import emyAvatar from '../assets/emy.jpg';
import { BAIT_ITEMS, HAT_ITEMS, POWERUP_ITEMS, ROD_ITEMS, THEME_ITEMS } from '../game/catalog';
import { sound } from '../game/sound';
import {
  buyOrEquipBait,
  buyOrEquipHat,
  buyOrEquipRod,
  buyOrSelectTheme,
  buyPowerUp,
} from '../game/store';
import type { PlayerId, SavedGameState } from '../game/types';

interface ShopScreenProps {
  state: SavedGameState;
  onChangeState: (next: SavedGameState) => void;
}

type ShopCategory = 'rods' | 'baits' | 'powerups' | 'hats' | 'themes';

export const ShopScreen: React.FC<ShopScreenProps> = ({ state, onChangeState }) => {
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerId>('totti');
  const [category, setCategory] = useState<ShopCategory>('rods');

  const profile = state.players[selectedPlayer];

  const handleUpdate = (next: SavedGameState) => {
    if (next !== state) {
      sound.playBuy();
      onChangeState(next);
    }
  };

  return (
    <div className="screen-stack">
      {/* Character Switcher */}
      <div className="card">
        <div className="card-title-row">
          <h2 className="card-title">🛍️ متجر الجسر والمعدات</h2>
          <span className="card-hint">رصيد {profile.name}: 🪙 {profile.pearls} لؤلؤة</span>
        </div>

        <div className="segmented-row" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`seg-btn ${selectedPlayer === 'totti' ? 'totti-active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            onClick={() => {
              sound.playTap();
              setSelectedPlayer('totti');
            }}
          >
            <img src={tottiAvatar} alt="توتي" className="mini-avatar" />
            <span>توتي (🪙 {state.players.totti.pearls})</span>
          </button>
          <button
            type="button"
            className={`seg-btn ${selectedPlayer === 'emy' ? 'emy-active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            onClick={() => {
              sound.playTap();
              setSelectedPlayer('emy');
            }}
          >
            <img src={emyAvatar} alt="إيمي" className="mini-avatar" />
            <span>إيمي (🪙 {state.players.emy.pearls})</span>
          </button>
        </div>

        <div className="segmented-row">
          {(
            [
              ['rods', '🎣 السنارات'],
              ['baits', '🦐 الطُعم'],
              ['powerups', '⚡ القدرات'],
              ['hats', '👑 الإكسسوار'],
              ['themes', '🌅 الأجواء'],
            ] as Array<[ShopCategory, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`seg-btn ${category === id ? 'active' : ''}`}
              style={{ minWidth: 88, padding: '8px 8px', fontSize: '0.8rem' }}
              onClick={() => {
                sound.playTap();
                setCategory(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Items Grid */}
      <div className="card">
        {category === 'rods' && (
          <div className="shop-grid">
            {ROD_ITEMS.map((rod) => {
              const owned = profile.ownedRods.includes(rod.id);
              const equipped = profile.equippedRod === rod.id;
              return (
                <div key={rod.id} className={`shop-item ${equipped ? 'equipped' : ''}`}>
                  <div>
                    <div className="shop-item-icon">{rod.emoji}</div>
                    <div className="shop-item-name">{rod.name}</div>
                    <p className="shop-item-desc">{rod.desc}</p>
                  </div>
                  <button
                    type="button"
                    className={`shop-buy-btn ${equipped ? 'equipped-btn' : owned ? 'equip-btn' : ''}`}
                    disabled={!owned && profile.pearls < rod.price}
                    onClick={() => handleUpdate(buyOrEquipRod(state, selectedPlayer, rod.id, rod.price))}
                  >
                    {equipped ? '✓ مفعّلة' : owned ? 'تفعيل السنارة' : `شراء • 🪙 ${rod.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {category === 'baits' && (
          <div className="shop-grid">
            {BAIT_ITEMS.map((bait) => {
              const owned = profile.ownedBaits.includes(bait.id);
              const equipped = profile.equippedBait === bait.id;
              return (
                <div key={bait.id} className={`shop-item ${equipped ? 'equipped' : ''}`}>
                  <div>
                    <div className="shop-item-icon">{bait.emoji}</div>
                    <div className="shop-item-name">{bait.name}</div>
                    <p className="shop-item-desc">{bait.desc}</p>
                  </div>
                  <button
                    type="button"
                    className={`shop-buy-btn ${equipped ? 'equipped-btn' : owned ? 'equip-btn' : ''}`}
                    disabled={!owned && profile.pearls < bait.price}
                    onClick={() => handleUpdate(buyOrEquipBait(state, selectedPlayer, bait.id, bait.price))}
                  >
                    {equipped ? '✓ مفعّل' : owned ? 'تفعيل الطُعم' : `شراء • 🪙 ${bait.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {category === 'powerups' && (
          <div className="shop-grid">
            {POWERUP_ITEMS.map((pw) => (
              <div key={pw.id} className="shop-item">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="shop-item-icon">{pw.emoji}</span>
                    <span className="mode-tag">معاك: {profile.powerUps[pw.id] ?? 0}</span>
                  </div>
                  <div className="shop-item-name" style={{ marginTop: 6 }}>
                    {pw.name}
                  </div>
                  <p className="shop-item-desc">{pw.desc}</p>
                </div>
                <button
                  type="button"
                  className="shop-buy-btn"
                  disabled={profile.pearls < pw.price}
                  onClick={() => handleUpdate(buyPowerUp(state, selectedPlayer, pw.id, pw.price))}
                >
                  شراء +1 • 🪙 {pw.price}
                </button>
              </div>
            ))}
          </div>
        )}

        {category === 'hats' && (
          <div className="shop-grid">
            {HAT_ITEMS.map((hat) => {
              const owned = profile.ownedHats.includes(hat.id);
              const equipped = profile.equippedHat === hat.id;
              return (
                <div key={hat.id} className={`shop-item ${equipped ? 'equipped' : ''}`}>
                  <div>
                    <div className="shop-item-icon">{hat.emoji}</div>
                    <div className="shop-item-name">{hat.name}</div>
                    <p className="shop-item-desc">{hat.desc}</p>
                  </div>
                  <button
                    type="button"
                    className={`shop-buy-btn ${equipped ? 'equipped-btn' : owned ? 'equip-btn' : ''}`}
                    disabled={!owned && profile.pearls < hat.price}
                    onClick={() => handleUpdate(buyOrEquipHat(state, selectedPlayer, hat.id, hat.price))}
                  >
                    {equipped ? '✓ لابسها' : owned ? 'لبس الإكسسوار' : `شراء • 🪙 ${hat.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {category === 'themes' && (
          <div className="shop-grid">
            {THEME_ITEMS.map((theme) => {
              const owned = state.ownedThemes.includes(theme.id);
              const active = state.activeTheme === theme.id;
              return (
                <div key={theme.id} className={`shop-item ${active ? 'equipped' : ''}`}>
                  <div>
                    <div
                      style={{
                        height: 36,
                        borderRadius: 10,
                        marginBottom: 8,
                        background: `linear-gradient(180deg, ${theme.skyTop}, ${theme.skyBottom} 52%, ${theme.waterTop} 52%, ${theme.waterDeep})`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                      }}
                    >
                      {theme.emoji}
                    </div>
                    <div className="shop-item-name">{theme.name}</div>
                    <p className="shop-item-desc">{theme.desc}</p>
                  </div>
                  <button
                    type="button"
                    className={`shop-buy-btn ${active ? 'equipped-btn' : owned ? 'equip-btn' : ''}`}
                    disabled={!owned && profile.pearls < theme.price}
                    onClick={() =>
                      handleUpdate(buyOrSelectTheme(state, selectedPlayer, theme.id, theme.price))
                    }
                  >
                    {active ? '✓ الجو الحالي' : owned ? 'تفعيل الجو' : `فتح بـ 🪙 ${theme.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
