import React, { useEffect, useRef, useState } from 'react';
import type { DataConnection } from 'peerjs';
import { Volume2, VolumeX, LogOut, Sparkles, RotateCcw } from 'lucide-react';
import tottiAvatar from '../assets/totti.jpg';
import emyAvatar from '../assets/emy.jpg';
import {
  applySnapshot,
  createWorld,
  serializeSnapshot,
  stepWorld,
  triggerCastOrReel,
  triggerPowerUp,
  WORLD_H,
  WORLD_W,
  type GameWorld,
  type HookPhase,
  type SerializedSnapshot,
} from '../game/engine';
import { renderWorld } from '../game/renderer';
import { sound } from '../game/sound';
import type {
  BotDifficulty,
  FishKind,
  PlayMode,
  PlayerId,
  PlayerProfile,
  PowerUpType,
  RoundSummary,
  ThemeId,
} from '../game/types';

interface GameArenaProps {
  mode: PlayMode;
  humanSide: PlayerId; // used in 'bot' and 'online'
  botDifficulty: BotDifficulty;
  totalRounds: number;
  themeId: ThemeId;
  profiles: Record<PlayerId, PlayerProfile>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onlineConn?: DataConnection | null;
  isOnlineHost?: boolean;
  onFishCaught: (kind: FishKind, catcher: PlayerId) => void;
  onChestOpened: (catcher: PlayerId) => void;
  onPowerUpConsumed: (playerId: PlayerId, type: PowerUpType) => void;
  onRoundComplete: (summary: RoundSummary) => void;
  onFinishToWheel: (matchWinner: PlayerId | 'draw') => void;
  onExit: () => void;
}

interface HudState {
  timeLeft: number;
  scores: Record<PlayerId, number>;
  combos: Record<PlayerId, number>;
  phases: Record<PlayerId, HookPhase>;
  frozen: Record<PlayerId, boolean>;
  turbo: Record<PlayerId, boolean>;
  magnet: Record<PlayerId, boolean>;
  powerUps: Record<PlayerId, Record<PowerUpType, number>>;
  banner: { text: string; kind: 'shark' | 'fever' | 'info' } | null;
}

export const GameArena: React.FC<GameArenaProps> = ({
  mode,
  humanSide,
  botDifficulty,
  totalRounds,
  themeId,
  profiles,
  soundEnabled,
  onToggleSound,
  onlineConn,
  isOnlineHost,
  onFishCaught,
  onChestOpened,
  onPowerUpConsumed,
  onRoundComplete,
  onFinishToWheel,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<GameWorld | null>(null);
  const [roundNumber, setRoundNumber] = useState(1);
  const [seriesWins, setSeriesWins] = useState<Record<PlayerId, number>>({ totti: 0, emy: 0 });
  const [roundResult, setRoundResult] = useState<RoundSummary | null>(null);
  const [hud, setHud] = useState<HudState>({
    timeLeft: 60,
    scores: { totti: 0, emy: 0 },
    combos: { totti: 0, emy: 0 },
    phases: { totti: 'swinging', emy: 'swinging' },
    frozen: { totti: false, emy: false },
    turbo: { totti: false, emy: false },
    magnet: { totti: false, emy: false },
    powerUps: {
      totti: { ...profiles.totti.powerUps },
      emy: { ...profiles.emy.powerUps },
    },
    banner: null,
  });

  const isGuestOnline = mode === 'online' && !isOnlineHost;

  const callbacksRef = useRef({
    onFishCaught,
    onChestOpened,
    onPowerUpConsumed,
    onRoundComplete,
  });
  callbacksRef.current = { onFishCaught, onChestOpened, onPowerUpConsumed, onRoundComplete };

  // Initialize a round
  useEffect(() => {
    const botId: PlayerId | null =
      mode === 'bot' ? (humanSide === 'totti' ? 'emy' : 'totti') : null;

    const world = createWorld({
      profiles,
      themeId,
      roundNumber,
      totalRounds,
      duration: 60,
      botId,
      botDifficulty,
    });
    worldRef.current = world;
    setRoundResult(null);

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;
    let netTick = 0;

    const syncHud = (w: GameWorld) => {
      setHud({
        timeLeft: Math.ceil(w.timeLeft),
        scores: {
          totti: Math.round(w.anglers.totti.score),
          emy: Math.round(w.anglers.emy.score),
        },
        combos: {
          totti: w.anglers.totti.combo,
          emy: w.anglers.emy.combo,
        },
        phases: {
          totti: w.anglers.totti.phase,
          emy: w.anglers.emy.phase,
        },
        frozen: {
          totti: w.anglers.totti.freezeTimer > 0,
          emy: w.anglers.emy.freezeTimer > 0,
        },
        turbo: {
          totti: w.anglers.totti.turboTimer > 0,
          emy: w.anglers.emy.turboTimer > 0,
        },
        magnet: {
          totti: w.anglers.totti.magnetTimer > 0,
          emy: w.anglers.emy.magnetTimer > 0,
        },
        powerUps: {
          totti: { ...w.anglers.totti.powerUpsLeft },
          emy: { ...w.anglers.emy.powerUpsLeft },
        },
        banner: w.banner ? { text: w.banner.text, kind: w.banner.kind } : null,
      });
    };

    const handleRoundEnd = (summary: RoundSummary) => {
      setRoundResult(summary);
      setSeriesWins((prev) => {
        if (summary.winner === 'draw') return prev;
        return { ...prev, [summary.winner]: prev[summary.winner] + 1 };
      });
      callbacksRef.current.onRoundComplete(summary);
      if (mode === 'online' && isOnlineHost && onlineConn?.open) {
        onlineConn.send({ type: 'round_end', summary });
      }
    };

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const w = worldRef.current;
      if (w) {
        if (!isGuestOnline) {
          stepWorld(w, dt, {
            onFishCaught: (k, c) => callbacksRef.current.onFishCaught(k, c),
            onChestOpened: (c) => callbacksRef.current.onChestOpened(c),
            onPowerUpConsumed: (pid, pw) => callbacksRef.current.onPowerUpConsumed(pid, pw),
            onRoundEnd: handleRoundEnd,
          });
        } else {
          w.elapsed += Math.min(dt, 0.05);
        }

        // Uniform aspect-preserving DPR scaling — zero squishing on portrait phones!
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.max(300, Math.round(rect.width * dpr));
          const targetH = Math.max(200, Math.round(rect.height * dpr));
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const scale = Math.min(canvas.width / WORLD_W, canvas.height / WORLD_H);
            const offsetX = (canvas.width - WORLD_W * scale) / 2;
            const visibleWorldH = canvas.height / scale;
            const extraH = Math.max(0, visibleWorldH - WORLD_H);
            const extraTop = extraH * 0.25;
            const extraBottom = extraH * 0.75;

            ctx.save();
            ctx.translate(offsetX, extraTop * scale);
            ctx.scale(scale, scale);
            renderWorld(ctx, w, extraTop, extraBottom);
            ctx.restore();
          }
        }

        hudTick += dt;
        if (hudTick >= 0.1) {
          hudTick = 0;
          syncHud(w);
        }

        if (mode === 'online' && isOnlineHost && onlineConn?.open) {
          netTick += dt;
          if (netTick >= 0.05) {
            netTick = 0;
            onlineConn.send({ type: 'snapshot', snapshot: serializeSnapshot(w) });
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundNumber, themeId, mode, humanSide, botDifficulty, totalRounds]);

  // Online P2P Message listener
  useEffect(() => {
    if (mode !== 'online' || !onlineConn) return;
    const onData = (raw: unknown) => {
      const msg = raw as
        | { type: 'snapshot'; snapshot: SerializedSnapshot }
        | { type: 'action'; playerId: PlayerId; action: 'cast' | PowerUpType }
        | { type: 'round_end'; summary: RoundSummary }
        | { type: 'next_round'; round: number };

      const w = worldRef.current;
      if (!w) return;

      if (msg.type === 'snapshot' && isGuestOnline) {
        applySnapshot(w, msg.snapshot);
      } else if (msg.type === 'action' && isOnlineHost) {
        if (msg.action === 'cast') {
          triggerCastOrReel(w, msg.playerId);
        } else {
          triggerPowerUp(w, msg.playerId, msg.action, {
            onPowerUpConsumed: (pid, pw) => callbacksRef.current.onPowerUpConsumed(pid, pw),
          });
        }
      } else if (msg.type === 'round_end' && isGuestOnline) {
        setRoundResult(msg.summary);
        setSeriesWins((prev) =>
          msg.summary.winner === 'draw'
            ? prev
            : { ...prev, [msg.summary.winner]: prev[msg.summary.winner] + 1 }
        );
      } else if (msg.type === 'next_round' && isGuestOnline) {
        setRoundNumber(msg.round);
      }
    };
    onlineConn.on('data', onData);
    return () => {
      onlineConn.off('data', onData);
    };
  }, [mode, onlineConn, isOnlineHost, isGuestOnline]);

  const handleCast = (pid: PlayerId) => {
    if (isGuestOnline) {
      if (pid === humanSide && onlineConn?.open) {
        onlineConn.send({ type: 'action', playerId: pid, action: 'cast' });
        sound.playTap();
      }
      return;
    }
    if (worldRef.current) {
      triggerCastOrReel(worldRef.current, pid);
    }
  };

  const handlePowerUp = (pid: PlayerId, type: PowerUpType) => {
    if (isGuestOnline) {
      if (pid === humanSide && onlineConn?.open) {
        onlineConn.send({ type: 'action', playerId: pid, action: type });
        sound.playPowerUp();
      }
      return;
    }
    if (worldRef.current) {
      triggerPowerUp(worldRef.current, pid, type, {
        onPowerUpConsumed: (p, pw) => callbacksRef.current.onPowerUpConsumed(p, pw),
      });
    }
  };

  // Keyboard controls for laptop / desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (roundResult) return;
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      const canControlTotti = mode === 'local' || humanSide === 'totti';
      const canControlEmy = mode === 'local' || humanSide === 'emy';

      if (canControlTotti) {
        if (key === ' ' || key === 'w' || key === 's') {
          e.preventDefault();
          handleCast('totti');
        } else if (key === '1') handlePowerUp('totti', 'turbo');
        else if (key === '2') handlePowerUp('totti', 'magnet');
        else if (key === '3') handlePowerUp('totti', 'freeze');
      }

      if (canControlEmy) {
        if (key === 'enter' || key === 'arrowup' || key === 'arrowdown') {
          e.preventDefault();
          handleCast('emy');
        } else if (key === '8') handlePowerUp('emy', 'turbo');
        else if (key === '9') handlePowerUp('emy', 'magnet');
        else if (key === '0') handlePowerUp('emy', 'freeze');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const neededWins = Math.ceil(totalRounds / 2);
  const seriesFinished =
    roundResult !== null &&
    (roundNumber >= totalRounds ||
      seriesWins.totti >= neededWins ||
      seriesWins.emy >= neededWins);

  const matchWinner: PlayerId | 'draw' =
    seriesWins.totti > seriesWins.emy
      ? 'totti'
      : seriesWins.emy > seriesWins.totti
      ? 'emy'
      : roundResult?.winner ?? 'draw';

  const handleNextRound = () => {
    sound.playTap();
    const next = roundNumber + 1;
    setRoundNumber(next);
    if (mode === 'online' && isOnlineHost && onlineConn?.open) {
      onlineConn.send({ type: 'next_round', round: next });
    }
  };

  const renderPlayerPad = (pid: PlayerId) => {
    const isTotti = pid === 'totti';
    const isShark = hud.phases[pid] === 'shark_duel';
    const isFrozen = hud.frozen[pid];
    const isCastingOrReeling = hud.phases[pid] === 'casting' || hud.phases[pid] === 'reeling';
    const keyHint = isTotti ? 'Space / W' : 'Enter / ↑';

    return (
      <div className="player-pad" key={pid}>
        <button
          id={`cast-btn-${pid}`}
          type="button"
          className={`cast-btn ${pid} ${isShark ? 'shark-mash' : ''} ${isFrozen ? 'frozen' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            handleCast(pid);
          }}
        >
          <span>
            {isFrozen
              ? `❄️ ${profiles[pid].name} متجمّد!`
              : isShark
              ? `🦈 شدّ القرش بسرعة يا ${profiles[pid].name}!!`
              : hud.phases[pid] === 'reeling'
              ? `⚡ اضغط أسرع للسحب!`
              : isCastingOrReeling
              ? `🎣 الصنارة نازلة...`
              : `🎣 ارمي يا ${profiles[pid].name}!`}
          </span>
          <span className="cast-key-hint">
            {isShark
              ? 'اضغط بسرعة متتالية!'
              : hud.phases[pid] === 'reeling'
              ? 'كل ضغطة تسرّع السحب!'
              : `اختصار اللابتوب: ${keyHint}`}
          </span>
        </button>

        <div className="powerup-row">
          <button
            type="button"
            className={`pw-btn ${hud.turbo[pid] ? 'active-buff' : ''}`}
            disabled={hud.powerUps[pid].turbo <= 0 || isFrozen}
            onPointerDown={(e) => {
              e.preventDefault();
              handlePowerUp(pid, 'turbo');
            }}
          >
            <span>⚡ توربو</span>
            <span className="pw-count">{hud.powerUps[pid].turbo}</span>
          </button>
          <button
            type="button"
            className={`pw-btn ${hud.magnet[pid] ? 'active-buff' : ''}`}
            disabled={hud.powerUps[pid].magnet <= 0 || isFrozen}
            onPointerDown={(e) => {
              e.preventDefault();
              handlePowerUp(pid, 'magnet');
            }}
          >
            <span>🧲 جذب</span>
            <span className="pw-count">{hud.powerUps[pid].magnet}</span>
          </button>
          <button
            type="button"
            className="pw-btn"
            disabled={hud.powerUps[pid].freeze <= 0 || isFrozen}
            onPointerDown={(e) => {
              e.preventDefault();
              handlePowerUp(pid, 'freeze');
            }}
          >
            <span>❄️ تجميد</span>
            <span className="pw-count">{hud.powerUps[pid].freeze}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="arena-root">
      {/* Top Arena HUD */}
      <header className="arena-hud">
        <div className="hud-player">
          <div className="hud-pill totti">
            <span className="hud-name">
              <img src={tottiAvatar} alt="توتي" className="mini-avatar" />
              توتي {hud.combos.totti >= 2 ? `🔥×${hud.combos.totti}` : ''}
            </span>
            <span className="hud-score">{hud.scores.totti}</span>
          </div>
          {totalRounds > 1 && (
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#7dd3fc', whiteSpace: 'nowrap' }}>
              🏆 {seriesWins.totti}
            </span>
          )}
        </div>

        <div className="hud-center">
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <button
              type="button"
              className="icon-btn"
              title="رجوع للرئيسية"
              onClick={onExit}
              style={{ width: 28, height: 28, borderRadius: 9 }}
            >
              <LogOut size={14} />
            </button>
            <div className={`hud-timer ${hud.timeLeft <= 15 ? 'urgent' : ''}`}>
              00:{String(hud.timeLeft).padStart(2, '0')}
            </div>
            <button
              type="button"
              className="icon-btn"
              title="الصوت"
              onClick={onToggleSound}
              style={{ width: 28, height: 28, borderRadius: 9 }}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
          </div>
          <span className="hud-round">
            {hud.timeLeft <= 15
              ? '🔥 نقاط ×2 !!'
              : totalRounds > 1
              ? `جولة ${roundNumber} من ${totalRounds}`
              : 'جولة سريعة'}
          </span>
        </div>

        <div className="hud-player emy-side">
          <div className="hud-pill emy">
            <span className="hud-name">
              <img src={emyAvatar} alt="إيمي" className="mini-avatar" />
              إيمي {hud.combos.emy >= 2 ? `🔥×${hud.combos.emy}` : ''}
            </span>
            <span className="hud-score">{hud.scores.emy}</span>
          </div>
          {totalRounds > 1 && (
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fda4af', whiteSpace: 'nowrap' }}>
              {seriesWins.emy} 🏆
            </span>
          )}
        </div>
      </header>

      {/* 60fps Bridge & Ocean Canvas */}
      <div className="canvas-wrapper">
        <canvas ref={canvasRef} className="game-canvas" />
        {hud.banner && (
          <div className={`event-banner ${hud.banner.kind === 'shark' ? '' : hud.banner.kind}`}>
            {hud.banner.text}
          </div>
        )}
      </div>

      {/* Tactile Controls Dock */}
      <div className={`controls-dock ${mode !== 'local' ? 'single-control' : ''}`}>
        {mode === 'local' ? (
          <>
            {renderPlayerPad('totti')}
            {renderPlayerPad('emy')}
          </>
        ) : (
          renderPlayerPad(humanSide)
        )}
      </div>

      {/* Round / Match Result Modal */}
      {roundResult && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="winner-trophy">
              {roundResult.reason === 'shark' ? '🦈👑' : roundResult.winner === 'draw' ? '🤝❤️' : '🏆✨'}
            </div>
            <h2 className="winner-title">
              {roundResult.reason === 'shark' && roundResult.sharkCatcher
                ? `${profiles[roundResult.sharkCatcher].name} اصطاد القرش وكسب الجولة فوراً!`
                : roundResult.winner === 'draw'
                ? 'تعادل جميل بين توتي وإيمي!'
                : `مبروك الفوز لـ ${profiles[roundResult.winner].name}! 🎉`}
            </h2>
            <p className="card-hint">
              {roundResult.reason === 'shark'
                ? 'صيدة أسطورية حسمت الجولة بضربة قاضية! 🦈🔥'
                : 'صراع جميل على الجسر — واللؤلؤ اتضاف لرصيدكم في المتجر!'}
            </p>

            <div className="score-summary-grid">
              <div className="score-box totti">
                <strong>🧢 توتي</strong>
                <span style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                  {roundResult.scores.totti} نقطة
                </span>
                <span style={{ fontSize: '0.78rem' }}>
                  🐟 {roundResult.catches.totti} صيدة • 🪙 +{roundResult.pearlsEarned.totti} لؤلؤ
                </span>
              </div>
              <div className="score-box emy">
                <strong>🌺 إيمي</strong>
                <span style={{ fontSize: '1.35rem', fontWeight: 900 }}>
                  {roundResult.scores.emy} نقطة
                </span>
                <span style={{ fontSize: '0.78rem' }}>
                  🐟 {roundResult.catches.emy} صيدة • 🪙 +{roundResult.pearlsEarned.emy} لؤلؤ
                </span>
              </div>
            </div>

            {!seriesFinished ? (
              <button
                type="button"
                className="btn-primary"
                disabled={isGuestOnline}
                onClick={handleNextRound}
              >
                <RotateCcw size={18} />
                {isGuestOnline
                  ? 'في انتظار المضيف لبدء الجولة التالية...'
                  : `ابدأ الجولة ${roundNumber + 1} من ${totalRounds}`}
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  className={`btn-primary ${matchWinner === 'emy' ? 'emy' : 'totti'}`}
                  onClick={() => onFinishToWheel(matchWinner)}
                >
                  <Sparkles size={18} />
                  لف عجلة المكافآت للـ
                  {matchWinner === 'draw' ? 'اتنين ❤️' : `كسبان (${profiles[matchWinner].name}) 🎡`}
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => {
                      setSeriesWins({ totti: 0, emy: 0 });
                      setRoundNumber(1);
                      setRoundResult(null);
                    }}
                  >
                    إعادة المباراة 🔁
                  </button>
                  <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={onExit}>
                    الرئيسية 🏠
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
