import { useEffect, useState } from 'react';
import type { DataConnection } from 'peerjs';
import {
  Anchor,
  BookOpen,
  Gift,
  ShoppingBag,
  Volume2,
  VolumeX,
  Play,
  Sparkles,
} from 'lucide-react';
import { AlbumScreen } from './components/AlbumScreen';
import { GameArena } from './components/GameArena';
import { OnlineRoomModal } from './components/OnlineRoomModal';
import { ShopScreen } from './components/ShopScreen';
import { WheelScreen } from './components/WheelScreen';
import { sound } from './game/sound';
import {
  loadGameState,
  recordFishCatch,
  saveGameState,
  updateQuestProgress,
} from './game/store';
import type {
  BotDifficulty,
  FishKind,
  PlayMode,
  PlayerId,
  PowerUpType,
  RoundSummary,
  SavedGameState,
} from './game/types';

type TabId = 'home' | 'shop' | 'album' | 'wheel';

export function App() {
  const [state, setState] = useState<SavedGameState>(() => loadGameState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [inArena, setInArena] = useState(false);

  // Match setup options
  const [playMode, setPlayMode] = useState<PlayMode>('local');
  const [humanSide, setHumanSide] = useState<PlayerId>('totti');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('medium');
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [lastWinner, setLastWinner] = useState<PlayerId | 'draw' | null>(null);

  // Online P2P room state
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [onlineConn, setOnlineConn] = useState<DataConnection | null>(null);
  const [isOnlineHost, setIsOnlineHost] = useState(true);

  useEffect(() => {
    sound.enabled = state.soundEnabled;
    saveGameState(state);
  }, [state]);

  const toggleSound = () => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      sound.enabled = next;
      if (next) sound.playTap();
      return { ...prev, soundEnabled: next };
    });
  };

  const handleFishCaught = (kind: FishKind, catcher: PlayerId) => {
    setState((prev) => {
      let next = recordFishCatch(prev, kind, catcher);
      next = updateQuestProgress(next, {
        fish: kind !== 'boot' && kind !== 'jellyfish' ? 1 : 0,
        sharks: kind === 'shark' ? 1 : 0,
      });
      if (kind === 'shark') {
        next = {
          ...next,
          players: {
            ...next.players,
            [catcher]: {
              ...next.players[catcher],
              sharksCaught: next.players[catcher].sharksCaught + 1,
            },
          },
        };
      }
      return next;
    });
  };

  const handleChestOpened = () => {
    setState((prev) => updateQuestProgress(prev, { chests: 1 }));
  };

  const handlePowerUpConsumed = (playerId: PlayerId, type: PowerUpType) => {
    setState((prev) => ({
      ...prev,
      players: {
        ...prev.players,
        [playerId]: {
          ...prev.players[playerId],
          powerUps: {
            ...prev.players[playerId].powerUps,
            [type]: Math.max(0, (prev.players[playerId].powerUps[type] ?? 0) - 1),
          },
        },
      },
    }));
  };

  const handleRoundComplete = (summary: RoundSummary) => {
    setState((prev) => {
      const t = prev.players.totti;
      const e = prev.players.emy;
      let next: SavedGameState = {
        ...prev,
        totalMatches: prev.totalMatches + 1,
        players: {
          totti: {
            ...t,
            pearls: t.pearls + summary.pearlsEarned.totti,
            wins: t.wins + (summary.winner === 'totti' ? 1 : 0),
            bestScore: Math.max(t.bestScore, summary.scores.totti),
          },
          emy: {
            ...e,
            pearls: e.pearls + summary.pearlsEarned.emy,
            wins: e.wins + (summary.winner === 'emy' ? 1 : 0),
            bestScore: Math.max(e.bestScore, summary.scores.emy),
          },
        },
      };
      next = updateQuestProgress(next, { matches: 1 });
      return next;
    });
  };

  const startGame = () => {
    sound.playPowerUp();
    if (playMode === 'online') {
      setShowOnlineModal(true);
      return;
    }
    setInArena(true);
  };

  const exitArena = () => {
    sound.playTap();
    if (onlineConn) {
      onlineConn.close();
      setOnlineConn(null);
    }
    setInArena(false);
  };

  const unclaimedQuests = state.quests.filter((q) => !q.claimed && q.current >= q.target).length;

  return (
    <div className="app-viewport">
      <div className={`app-shell ${inArena ? 'in-arena' : ''}`}>
        {inArena ? (
          <GameArena
            mode={playMode}
            humanSide={playMode === 'online' ? (isOnlineHost ? 'totti' : 'emy') : humanSide}
            botDifficulty={botDifficulty}
            totalRounds={totalRounds}
            themeId={state.activeTheme}
            profiles={state.players}
            soundEnabled={state.soundEnabled}
            onToggleSound={toggleSound}
            onlineConn={onlineConn}
            isOnlineHost={isOnlineHost}
            onFishCaught={handleFishCaught}
            onChestOpened={handleChestOpened}
            onPowerUpConsumed={handlePowerUpConsumed}
            onRoundComplete={handleRoundComplete}
            onFinishToWheel={(winner) => {
              setLastWinner(winner);
              exitArena();
              setActiveTab('wheel');
            }}
            onExit={exitArena}
          />
        ) : (
          <>
            {/* Top Mobile App Header */}
            <header className="topbar">
              <div className="brand-group">
                <div className="brand-emblem">🎣</div>
                <div>
                  <div className="brand-title">صنارة توتي وإيمي</div>
                  <div className="brand-sub">تحدي الجسر والقرش الأسطوري 🦈</div>
                </div>
              </div>

              <div className="wallet-strip">
                <span className="wallet-chip totti" title="لؤلؤ توتي">
                  🧢 {state.players.totti.pearls} 🪙
                </span>
                <span className="wallet-chip emy" title="لؤلؤ إيمي">
                  🌺 {state.players.emy.pearls} 🪙
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="تبديل الصوت"
                  onClick={toggleSound}
                >
                  {state.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
              </div>
            </header>

            {/* Main Scrollable Screen */}
            <main className="screen-body">
              {activeTab === 'home' && (
                <div className="screen-stack">
                  {/* Hero Scenic Card */}
                  <section className="hero-pier-card">
                    <div className="hero-pier-header">
                      <div>
                        <h1 className="hero-heading">توتي ضد إيمي على الجسر! 🌅</h1>
                        <p className="hero-desc">
                          كل واحد بيقف في طرف الجسر بسنارته… اللي يجمع نقط أكتر يفوز، واللي يصطاد
                          <strong> القرش الأسطوري 🦈</strong> يكسب الجولة فوراً!
                        </p>
                      </div>
                    </div>

                    <div className="hero-scoreboard">
                      <div className="couple-badge">
                        <div className="avatar-circle totti">🧢</div>
                        <div>
                          <div className="couple-name">توتي</div>
                          <div className="couple-meta">
                            🏆 {state.players.totti.wins} فوز • 🦈 {state.players.totti.sharksCaught} قرش
                          </div>
                        </div>
                      </div>

                      <div className="vs-heart">
                        <span style={{ fontSize: '1.35rem' }}>❤️</span>
                        <span>VS</span>
                      </div>

                      <div className="couple-badge emy-side">
                        <div className="avatar-circle emy">🌺</div>
                        <div>
                          <div className="couple-name">إيمي</div>
                          <div className="couple-meta">
                            🏆 {state.players.emy.wins} فوز • 🦈 {state.players.emy.sharksCaught} قرش
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Play Mode Picker */}
                  <section className="card">
                    <div className="card-title-row">
                      <h2 className="card-title">🎮 اختاروا طريقة اللعب</h2>
                      <span className="card-hint">تعمل على الموبايل واللابتوب</span>
                    </div>

                    <div className="mode-grid">
                      <button
                        type="button"
                        className={`mode-card ${playMode === 'local' ? 'active' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setPlayMode('local');
                        }}
                      >
                        <div className="mode-card-top">
                          <span className="mode-emoji">📱❤️</span>
                          <span className="mode-tag">الأمتع سوا</span>
                        </div>
                        <div className="mode-title">توتي ضد إيمي (نفس الجهاز)</div>
                        <p className="mode-desc">
                          قاعدين مع بعض! لكل واحد زراره وقدراته في نفس الشاشة (أو Space و Enter على اللابتوب).
                        </p>
                      </button>

                      <button
                        type="button"
                        className={`mode-card ${playMode === 'online' ? 'active' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setPlayMode('online');
                        }}
                      >
                        <div className="mode-card-top">
                          <span className="mode-emoji">🌐📲</span>
                          <span className="mode-tag">موبايلين أونلاين</span>
                        </div>
                        <div className="mode-title">غرفة خاصة بكود (موبايلين)</div>
                        <p className="mode-desc">
                          كل واحد في بيته؟ اعمل غرفة بكود من 4 أرقام والعبوا لايف قصاد بعض على الجسر!
                        </p>
                      </button>

                      <button
                        type="button"
                        className={`mode-card ${playMode === 'bot' ? 'active' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setPlayMode('bot');
                        }}
                      >
                        <div className="mode-card-top">
                          <span className="mode-emoji">🤖🎣</span>
                          <span className="mode-tag">تدريب وتجميع</span>
                        </div>
                        <div className="mode-title">لعب فردي ضد البوت</div>
                        <p className="mode-desc">
                          اتمرّن وجمّع لؤلؤ عشان تشتري سنارة القبطان الذهبية قبل ما تلاعب التاني!
                        </p>
                      </button>
                    </div>

                    {/* Bot Options */}
                    {playMode === 'bot' && (
                      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="segmented-row">
                          <button
                            type="button"
                            className={`seg-btn ${humanSide === 'totti' ? 'totti-active' : ''}`}
                            onClick={() => setHumanSide('totti')}
                          >
                            العب بشخصية توتي 🧢
                          </button>
                          <button
                            type="button"
                            className={`seg-btn ${humanSide === 'emy' ? 'emy-active' : ''}`}
                            onClick={() => setHumanSide('emy')}
                          >
                            العب بشخصية إيمي 🌺
                          </button>
                        </div>
                        <div className="segmented-row">
                          {(
                            [
                              ['easy', 'بوت سهل 😊'],
                              ['medium', 'بوت متوسط 😎'],
                              ['hard', 'بوت محترف 🔥'],
                            ] as Array<[BotDifficulty, string]>
                          ).map(([lvl, label]) => (
                            <button
                              key={lvl}
                              type="button"
                              className={`seg-btn ${botDifficulty === lvl ? 'active' : ''}`}
                              onClick={() => setBotDifficulty(lvl)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Match Length + Launch */}
                  <section className="card">
                    <div className="card-title-row">
                      <h2 className="card-title">⏱️ نظام المباراة</h2>
                      <span className="card-hint">كل جولة 60 ثانية + قرش مفاجئ 🦈</span>
                    </div>

                    <div className="segmented-row" style={{ marginBottom: 14 }}>
                      <button
                        type="button"
                        className={`seg-btn ${totalRounds === 1 ? 'active' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setTotalRounds(1);
                        }}
                      >
                        ⚡ جولة واحدة سريعة
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${totalRounds === 3 ? 'active' : ''}`}
                        onClick={() => {
                          sound.playTap();
                          setTotalRounds(3);
                        }}
                      >
                        🏆 تحدي 3 جولات (الأفضل من 3)
                      </button>
                    </div>

                    <button
                      id="start-fishing-btn"
                      type="button"
                      className="btn-primary"
                      onClick={startGame}
                    >
                      <Play size={22} fill="currentColor" />
                      {playMode === 'online' ? 'افتح الغرفة الأونلاين 🌐' : 'ابدأ الصيد دلوقتي! 🎣'}
                    </button>
                  </section>

                  {/* Quick Tips Card */}
                  <section className="card" style={{ background: 'var(--gold-soft)' }}>
                    <div className="card-title" style={{ fontSize: '0.94rem', marginBottom: 6 }}>
                      <Sparkles size={17} color="#d97706" /> إضافات وتفنين جوه اللعبة:
                    </div>
                    <p style={{ fontSize: '0.8rem', lineHeight: 1.65, color: '#78350f', fontWeight: 700 }}>
                      🦈 <strong>القرش الأسطوري:</strong> لما يمسك في خطافك اضغط بسرعة لشدّه — لو طلعته تكسب الجولة فوراً! • 💖 <strong>سمكة القلوب:</strong> تفعّل حمّى الحب ×1.5 نقاط • 🎁 <strong>صندوق الكنز:</strong> مفاجآت عشوائية • ❄️ <strong>رشة التجميد:</strong> مقلب لطيف يوقف سنارة التاني 3 ثواني!
                    </p>
                  </section>
                </div>
              )}

              {activeTab === 'shop' && <ShopScreen state={state} onChangeState={setState} />}
              {activeTab === 'album' && <AlbumScreen state={state} onChangeState={setState} />}
              {activeTab === 'wheel' && (
                <WheelScreen state={state} lastWinner={lastWinner} onChangeState={setState} />
              )}
            </main>

            {/* Mobile App Bottom Navigation */}
            <nav className="bottom-nav" aria-label="التنقل الرئيسي">
              <button
                type="button"
                className={`nav-item ${activeTab === 'home' ? 'active' : ''}`}
                onClick={() => {
                  sound.playTap();
                  setActiveTab('home');
                }}
              >
                <Anchor size={20} />
                <span>العب</span>
              </button>
              <button
                type="button"
                className={`nav-item ${activeTab === 'shop' ? 'active' : ''}`}
                onClick={() => {
                  sound.playTap();
                  setActiveTab('shop');
                }}
              >
                <ShoppingBag size={20} />
                <span>المتجر</span>
              </button>
              <button
                type="button"
                className={`nav-item ${activeTab === 'album' ? 'active' : ''}`}
                onClick={() => {
                  sound.playTap();
                  setActiveTab('album');
                }}
              >
                <BookOpen size={20} />
                <span>الألبوم {unclaimedQuests > 0 ? `(${unclaimedQuests})` : ''}</span>
              </button>
              <button
                type="button"
                className={`nav-item ${activeTab === 'wheel' ? 'active' : ''}`}
                onClick={() => {
                  sound.playTap();
                  setActiveTab('wheel');
                }}
              >
                <Gift size={20} />
                <span>المكافآت</span>
              </button>
            </nav>
          </>
        )}

        {/* Online P2P Room Modal */}
        {showOnlineModal && (
          <OnlineRoomModal
            onConnected={(conn, host) => {
              setOnlineConn(conn);
              setIsOnlineHost(host);
              setShowOnlineModal(false);
              setInArena(true);
            }}
            onClose={() => setShowOnlineModal(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
