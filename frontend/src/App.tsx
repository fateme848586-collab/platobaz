import React, { useState, useEffect, useRef } from 'react';
import twemoji from 'twemoji';
import './App.css';

function App() {
  const wsRef = useRef<WebSocket | null>(null);
  const [platoId, setPlatoId] = useState('');
  const [selectedGame, setSelectedGame] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [status, setStatus] = useState<'initial' | 'waiting' | 'matched' | 'closed' | 'error'>('initial');
  const [opponentId, setOpponentId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [queueCounts, setQueueCounts] = useState<{ [key: string]: number }>({});
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [idError, setIdError] = useState('');

  const [showDots, setShowDots] = useState(false);
  const [waitingTimeoutReached, setWaitingTimeoutReached] = useState(false);

  const games = [
    'Ocho', 'Carrom', 'Pool', 'Bounce', 'Table Soccer', 'Bowling', 'Ludo',
    '4 in a Row', 'Skeeball', 'Backgammon', 'Dominoes', 'Chess', 'Sea Battle',
    'Dots & Boxes', 'Legions', 'Conquest', 'Cup Pong', 'Basketball', 'Go Fish',
    'Bankroll', 'Archery', 'Mini Golf', 'Brawlbots', 'Match Monsters'
  ];

  const getIconName = (game: string) => {
    const map: { [key: string]: string } = {
      'Ocho': 'ocho',
      'Carrom': 'carrom',
      'Pool': 'pool',
      'Bounce': 'bounce',
      'Table Soccer': 'tablesoccer',
      'Bowling': 'bowling',
      'Ludo': 'ludo',
      '4 in a Row': '4inarow',
      'Skeeball': 'skeeball',
      'Backgammon': 'backgammon',
      'Dominoes': 'dominoes',
      'Chess': 'chess',
      'Sea Battle': 'seabattle',
      'Dots & Boxes': 'dotsboxes',
      'Legions': 'legions',
      'Conquest': 'conquest',
      'Cup Pong': 'cuppong',
      'Basketball': 'basketball',
      'Go Fish': 'gofish',
      'Bankroll': 'bankroll',
      'Archery': 'archery',
      'Mini Golf': 'minigolf',
      'Brawlbots': 'brawlbots',
      'Match Monsters': 'matchmonsters'
    };
    return map[game] || 'default';
  };

  // Twemoji
  useEffect(() => {
    twemoji.parse(document.body, {
      folder: 'svg',
      ext: '.svg',
      base: 'https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/'
    });
  }, []);

  // WebSocket setup
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000/ws');
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket متصل شد');
      if ((wsRef.current as any)?.pendingJoin) {
        ws.send(JSON.stringify((wsRef.current as any).pendingJoin));
        delete (wsRef.current as any).pendingJoin;
      }
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'queue_counts') {
        setQueueCounts(data.counts);
      } else if (data.type === 'waiting') {
        setStatus('waiting');
      } else if (data.type === 'matched') {
        setOpponentId(data.opponent_id);
        setStatus('matched');
      } else if (data.type === 'closed') {
        setStatus('closed');
      } else if (data.type === 'error') {
        setErrorMessage(data.message);
        setStatus('error');
        setTimeout(() => setStatus('initial'), 5000);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error', err);
    };

    ws.onclose = () => {
      console.log('WebSocket بسته شد');
    };

    return () => {
      ws.close();
    };
  }, []);

  // waiting loader + timeout
  useEffect(() => {
    if (status === 'waiting') {
      setShowDots(true);
      const timeout = setTimeout(() => {
        setWaitingTimeoutReached(true);
        setShowDots(false);
      }, 30000);
      return () => clearTimeout(timeout);
    } else {
      setShowDots(false);
      setWaitingTimeoutReached(false);
    }
  }, [status]);

  const handleJoin = () => {
    if (!platoId || !selectedGame || platoId.length < 3) return;

    if (wsRef.current) {
      const payload = {
        type: 'join',
        plato_id: platoId.trim(),
        game: selectedGame
      };

      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(payload));
      } else {
        (wsRef.current as any).pendingJoin = payload;
        alert('WebSocket هنوز باز نیست یا بسته شده، لطفاً صفحه را رفرش کنید');
      }
    } else {
      alert('WebSocket هنوز باز نیست یا بسته شده، لطفاً صفحه را رفرش کنید');
    }
  };

  return (
    <div className={`App ${isDropdownOpen ? 'dropdown-open' : ''}`} dir="rtl">

      <div className="settings-icon" onClick={() => setIsMenuOpen(!isMenuOpen)}>
        <svg viewBox="0 0 24 24" width="28" height="28" fill="white">
          <path d="M19.14 12.94c.04-.3.06-.61.06-.92 0-.31-.02-.62-.06-.92l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.46h-3.84a.5.5 0 0 0-.5.46l-.36 2.54c-.59.24-1.12.56-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22l-1.92 3.32c-.12.22-.07.47.12.61l2.03 1.58c-.04.3-.06.61-.06.92 0 .31.02.62.06.92l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54a.5.5 0 0 0 .5.46h3.84a.5.5 0 0 0 .5-.46l.36-2.54c.59-.24 1.12-.56 1.62-.94l2.39.96c.22.07.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.03-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
        </svg>

        {isMenuOpen && (
          <div className="settings-menu">
            <a href="https://www.instagram.com/platobazi" target="_blank" rel="noopener noreferrer" className="menu-item">
              📸 ارتباط مستقیم (دایرکت)
            </a>
            <div className="menu-item" onClick={() => alert('راهنما:\n\n1. آیدی Plato خودت رو وارد کن\n2. بازی مورد نظرت رو انتخاب کن\n3. جستجوی حریف رو بزن\n4. حریف پیدا شد؟ برو Plato و بازی کن!\n5. برنده فیلم بازی رو فرست دایرکت پیج تا جایزه بگیری 💸')}>
              ❓ راهنما
            </div>
            <div
              className="menu-item"
              onClick={() => {
                alert(
                  'برای اضافه کردن به صفحه اصلی، روی دکمه اشتراک‌گذاری مرورگر بزنید و گزینه "Add to Home Screen" یا "به صفحه اصلی اضافه کن" را انتخاب کنید.'
                );
              }}
            >
              📲 افزودن به صفحه اصلی
            </div>
          </div>
        )}
      </div>

      <header className="hero">
        <h1>🎮 هماهنگی سریع بازیکنان Plato</h1>
        <p>بازی کن » برنده شدی » جایزه نقدی بگیر</p>
        <a href="https://www.instagram.com/platobazi?igsh=MWtwdDZrazQxaHAwZw==" target="_blank" rel="noopener noreferrer" className="instagram-button">
         ورود به پیج‌ پلاتو‌بازی
        </a>
        <div className="follow-warning-wrapper">
          <span className="follow-warning-icon">⚠️</span>
          <span className="follow-warning-text">
            در صورت فالو نداشتن پیج پلاتو بازی خبری از جایزه نیست 😎
          </span>
        </div>
      </header>

      {status === 'closed' ? (
        <div className="closed-message">
          <p>🚫 مچ‌میکینگ غیرفعال است</p>
          <p>⏰ ساعات فعالیت:</p>
          <p>هر روز از ۲۰:۰۰ تا ۲۴:۰۰</p>
        </div>
      ) : status === 'error' ? (
        <div className="closed-message">
          <p>⚠️ {errorMessage}</p>
        </div>
      ) : status === 'matched' ? (
        <div className="matched-message">
          <h2>🎉 حریف پیدا شد</h2>
          <p>🎮 بازی: {selectedGame}</p>
          <p>👤 آیدی حریف: <strong>{opponentId}</strong></p>
          <div className="instructions">
            <p>اپ Plato را باز کنید</p>
            <p>آیدی حریف را جستجو کنید</p>
            <p>بازی را برای حریف ارسال کنید</p>
          </div>
        </div>
      ) : status === 'waiting' && (
        <div className="waiting-message">
          <p>⏳ در حال جستجوی حریف</p>

          {showDots && (
            <div className="dots-loader">
              <span></span>
              <span></span>
              <span></span>
            </div>
          )}

          {waitingTimeoutReached && (
            <p className="suggestion-message">⚠️ فعلاً حریفی نیس! بازی دیگه ای انتخاب کن😍</p>
          )}
        </div>
      )}

      <div className="form-section">
        <div className="input-group">
          <label>آیدی Plato</label>
          <input
            type="text"
            placeholder="مانند: ali123 "
            value={platoId}
            onChange={(e) => {
              const value = e.target.value.slice(0, 20);
              if (/[^a-zA-Z0-9_]/.test(value)) {
                setIdError('استفاده از حروف لاتین و اعداد و (_) مجاز است');
              } else {
                setIdError('');
                setPlatoId(value);
              }
            }}
            style={{
              borderColor: idError ? 'red' : '#ccc',
              color: idError ? 'red' : '#333',
            }}
            maxLength={20}
          />
        </div>

        <div className="input-group">
          <label>بازی مورد نظر</label>
          <div className="custom-dropdown">
            <div className="dropdown-selected" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
              {selectedGame || 'انتخاب کنید'}
              <span className="dropdown-arrow">{isDropdownOpen ? '▲' : '▼'}</span>
            </div>
            {isDropdownOpen && (
              <div className="dropdown-options">
                {games.map(game => {
                  const iconName = getIconName(game);
                  const count = queueCounts[game] > 0 ? ` (${queueCounts[game]})` : '';
                  return (
                    <div
                      key={game}
                      className="dropdown-option"
                      onClick={() => {
                        setSelectedGame(game);
                        setIsDropdownOpen(false);
                      }}
                    >
                      <img 
                        src={`/icons/${iconName}.jpg`} 
                        alt=""
                        className="game-icon"
                        onError={(e) => e.currentTarget.style.display = 'none'}
                      />
                      <span>{game}{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <button 
          className="search-button" 
          onClick={handleJoin}
          disabled={!platoId || !selectedGame || platoId.length < 3}
        >
          🔍 جستجوی حریف
        </button>
      </div>

      {/* دو کادر تبلیغاتی ثابت */}
      <a 
        href="https://www.example-left.com" 
        target="_blank" 
        rel="noopener noreferrer"
        className="ad-banner left"
      >
        <img src="/icons/rez.jpg" alt="تبلیغ سمت چپ" />
      </a>

      <a 
        href="https://www.example-right.com" 
        target="_blank" 
        rel="noopener noreferrer"
        className="ad-banner right"
      >
        <img src="/icons/rez.jpg" alt="تبلیغ سمت راست" />
      </a>

      <footer className="footer">
        <p>این سایت فقط جهت هماهنگی بازیکنان میباشد</p>
        <p>بررسی نتیجه، داوری و پرداخت جوایز</p>
        <p>صرفاً توسط پیج رسمی اینستاگرام انجام می‌شود.</p>
        <p>📸 @platobazi</p>
      </footer>
    </div>
  );
}

export default App;