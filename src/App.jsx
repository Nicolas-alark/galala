import React, { useState, useEffect, useCallback, useRef } from 'react';

const App = () => {
  const [screenSize, setScreenSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [playerX, setPlayerX] = useState(0);
  const [bullets, setBullets] = useState([]);
  const [enemyBullets, setEnemyBullets] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [isAutoShooting, setIsAutoShooting] = useState(false);
  
  const gameContainerRef = useRef(null);
  const touchStartRef = useRef(null);
  const lastShotRef = useRef(0);

  // Responsive game dimensions
  const gameWidth = Math.min(screenSize.width - 20, 500);
  const gameHeight = Math.min(screenSize.height - 100, 700);
  
  // Responsive sizes based on screen
  const scale = gameWidth / 500;
  const playerWidth = Math.max(30, 40 * scale);
  const playerHeight = Math.max(30, 40 * scale);
  const enemyWidth = Math.max(25, 35 * scale);
  const enemyHeight = Math.max(25, 35 * scale);
  const bulletWidth = Math.max(3, 4 * scale);
  const bulletHeight = Math.max(15, 20 * scale);

  const playerY = gameHeight - playerHeight - 15;

  // Initialize player position
  useEffect(() => {
    setPlayerX((gameWidth - playerWidth) / 2);
  }, [gameWidth, playerWidth]);

  // Handle screen resize
  useEffect(() => {
    const handleResize = () => {
      setScreenSize({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Función para detectar colisiones
  const checkCollision = useCallback((rect1, rect2) => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  }, []);

  // Touch controls
  useEffect(() => {
    const handleTouchStart = (e) => {
      e.preventDefault();
      if (gameOver) return;
      
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      };
    };

    const handleTouchMove = (e) => {
      e.preventDefault();
      if (gameOver || !touchStartRef.current) return;

      const touch = e.touches[0];
      const rect = gameContainerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const touchX = touch.clientX - rect.left;
      const newPlayerX = touchX - playerWidth / 2;
      
      setPlayerX(Math.max(0, Math.min(newPlayerX, gameWidth - playerWidth)));
    };

    const handleTouchEnd = (e) => {
      e.preventDefault();
      if (gameOver) return;

      if (touchStartRef.current) {
        const touchDuration = Date.now() - touchStartRef.current.time;
        
        // Si fue un tap rápido (menos de 300ms), disparar
        if (touchDuration < 300) {
          const now = Date.now();
          if (now - lastShotRef.current > 200) { // Límite de disparo
            setBullets(prev => [...prev, { 
              x: playerX + playerWidth / 2 - bulletWidth / 2, 
              y: playerY, 
              id: Date.now() 
            }]);
            lastShotRef.current = now;
          }
        }
        
        touchStartRef.current = null;
      }
    };

    const container = gameContainerRef.current;
    if (container) {
      container.addEventListener('touchstart', handleTouchStart, { passive: false });
      container.addEventListener('touchmove', handleTouchMove, { passive: false });
      container.addEventListener('touchend', handleTouchEnd, { passive: false });
    }

    return () => {
      if (container) {
        container.removeEventListener('touchstart', handleTouchStart);
        container.removeEventListener('touchmove', handleTouchMove);
        container.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [gameOver, playerX, playerWidth, playerY, gameWidth, bulletWidth]);

  // Keyboard controls (para desktop)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameOver && e.key === 'Enter') {
        restartGame();
        return;
      }

      if (!gameOver) {
        const moveSpeed = Math.max(15, 20 * scale);
        if (e.key === 'ArrowLeft') setPlayerX((prev) => Math.max(prev - moveSpeed, 0));
        if (e.key === 'ArrowRight') setPlayerX((prev) => Math.min(prev + moveSpeed, gameWidth - playerWidth));
        if (e.key === ' ') {
          e.preventDefault();
          const now = Date.now();
          if (now - lastShotRef.current > 200) {
            setBullets((prev) => [...prev, { 
              x: playerX + playerWidth / 2 - bulletWidth / 2, 
              y: playerY, 
              id: Date.now() 
            }]);
            lastShotRef.current = now;
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerX, gameOver, playerWidth, playerY, gameWidth, scale, bulletWidth]);

  // Auto-shooting para móviles
  useEffect(() => {
    if (!isAutoShooting || gameOver) return;

    const autoShootInterval = setInterval(() => {
      setBullets(prev => [...prev, { 
        x: playerX + playerWidth / 2 - bulletWidth / 2, 
        y: playerY, 
        id: Date.now() 
      }]);
    }, 300);

    return () => clearInterval(autoShootInterval);
  }, [isAutoShooting, gameOver, playerX, playerWidth, playerY, bulletWidth]);

  // Loop principal del juego
  useEffect(() => {
    if (gameOver) return;

    const gameLoop = setInterval(() => {
      const bulletSpeed = Math.max(8, 10 * scale);
      const enemyBulletSpeed = Math.max(5, 7 * scale);
      const enemySpeed = Math.max(1.5, 2 * scale);

      // Mover balas del jugador
      setBullets(prevBullets => 
        prevBullets
          .map(bullet => ({ ...bullet, y: bullet.y - bulletSpeed }))
          .filter(bullet => bullet.y > -bulletHeight)
      );

      // Mover balas enemigas
      setEnemyBullets(prevBullets => 
        prevBullets
          .map(bullet => ({ ...bullet, y: bullet.y + enemyBulletSpeed }))
          .filter(bullet => bullet.y < gameHeight + bulletHeight)
      );

      // Mover enemigos y verificar colisiones
      setEnemies(prevEnemies => {
        setBullets(prevBullets => {
          const survivingBullets = [];
          const survivingEnemies = [];
          let scoreIncrease = 0;

          prevEnemies.forEach(enemy => {
            const updatedEnemy = { ...enemy, y: enemy.y + enemySpeed };
            let enemyHit = false;

            // Verificar colisión con balas del jugador
            prevBullets.forEach(bullet => {
              if (!enemyHit && checkCollision(
                { x: bullet.x, y: bullet.y, width: bulletWidth, height: bulletHeight },
                { x: updatedEnemy.x, y: updatedEnemy.y, width: enemyWidth, height: enemyHeight }
              )) {
                enemyHit = true;
                scoreIncrease += 100;
              } else if (!enemyHit) {
                const bulletAlreadyAdded = survivingBullets.some(b => b.id === bullet.id);
                if (!bulletAlreadyAdded) {
                  survivingBullets.push(bullet);
                }
              }
            });

            if (!enemyHit) {
              if (updatedEnemy.y < gameHeight - enemyHeight) {
                survivingEnemies.push(updatedEnemy);
              } else {
                setLives(prevLives => {
                  const newLives = prevLives - 1;
                  if (newLives <= 0) {
                    setGameOver(true);
                  }
                  return newLives;
                });
              }
            }
          });

          if (scoreIncrease > 0) {
            setScore(prevScore => prevScore + scoreIncrease);
          }

          return survivingBullets;
        });

        return prevEnemies.map(enemy => ({ ...enemy, y: enemy.y + enemySpeed }))
          .filter(enemy => {
            let wasHit = false;
            bullets.forEach(bullet => {
              if (checkCollision(
                { x: bullet.x, y: bullet.y, width: bulletWidth, height: bulletHeight },
                { x: enemy.x, y: enemy.y, width: enemyWidth, height: enemyHeight }
              )) {
                wasHit = true;
              }
            });
            return !wasHit && enemy.y < gameHeight - enemyHeight;
          });
      });

      // Verificar colisiones de balas enemigas con jugador
      setEnemyBullets(prevBullets => {
        const survivingBullets = [];
        
        prevBullets.forEach(bullet => {
          if (checkCollision(
            { x: bullet.x, y: bullet.y, width: bulletWidth, height: bulletHeight },
            { x: playerX, y: playerY, width: playerWidth, height: playerHeight }
          )) {
            setLives(prevLives => {
              const newLives = prevLives - 1;
              if (newLives <= 0) {
                setGameOver(true);
              }
              return newLives;
            });
          } else {
            survivingBullets.push(bullet);
          }
        });

        return survivingBullets;
      });
    }, 50);

    return () => clearInterval(gameLoop);
  }, [gameOver, checkCollision, bullets, playerX, playerY, playerWidth, playerHeight, gameWidth, gameHeight, enemyWidth, enemyHeight, bulletWidth, bulletHeight, scale]);

  // Generar enemigos
  useEffect(() => {
    if (gameOver) return;

    const enemySpawner = setInterval(() => {
      setEnemies(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          x: Math.random() * (gameWidth - enemyWidth),
          y: -enemyHeight,
        },
      ]);
    }, Math.max(1000, 1500 / scale));

    return () => clearInterval(enemySpawner);
  }, [gameOver, gameWidth, enemyWidth, enemyHeight, scale]);

  // Enemigos disparan
  useEffect(() => {
    if (gameOver) return;

    const enemyShooting = setInterval(() => {
      setEnemies(currentEnemies => {
        currentEnemies.forEach(enemy => {
          if (Math.random() < 0.02) {
            setEnemyBullets(prev => [
              ...prev,
              { 
                x: enemy.x + enemyWidth / 2 - bulletWidth / 2, 
                y: enemy.y + enemyHeight,
                id: Date.now() + Math.random()
              },
            ]);
          }
        });
        return currentEnemies;
      });
    }, 1000);

    return () => clearInterval(enemyShooting);
  }, [gameOver, enemyWidth, enemyHeight, bulletWidth]);

  const restartGame = () => {
    setPlayerX((gameWidth - playerWidth) / 2);
    setBullets([]);
    setEnemies([]);
    setEnemyBullets([]);
    setScore(0);
    setLives(3);
    setGameOver(false);
    setIsAutoShooting(false);
  };

  const fontSize = {
    small: Math.max(10, 12 * scale),
    medium: Math.max(12, 16 * scale),
    large: Math.max(16, 24 * scale),
    xlarge: Math.max(24, 36 * scale)
  };

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center',
      backgroundColor: '#000014',
      margin: 0,
      padding: 0,
      overflow: 'hidden',
      fontFamily: 'monospace',
      userSelect: 'none',
      WebkitUserSelect: 'none',
      touchAction: 'none'
    }}>
      {/* Game Container */}
      <div
        ref={gameContainerRef}
        style={{
          width: gameWidth,
          height: gameHeight,
          background: 'linear-gradient(180deg, #000428 0%, #004e92 100%)',
          position: 'relative',
          overflow: 'hidden',
          border: `${Math.max(2, 3 * scale)}px solid #00ff00`,
          borderRadius: `${Math.max(5, 10 * scale)}px`,
          boxShadow: '0 0 30px rgba(0, 255, 0, 0.5)',
        }}
      >
        {/* Jugador */}
        <div
          style={{
            position: 'absolute',
            width: playerWidth,
            height: playerHeight,
            bottom: 15,
            left: playerX,
            backgroundColor: '#00ff00',
            clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
            border: `${Math.max(1, 2 * scale)}px solid #ffffff`,
            boxShadow: '0 0 15px rgba(0, 255, 0, 0.8)',
          }}
        />

        {/* Enemigos */}
        {enemies.map((e) => (
          <div
            key={e.id}
            style={{
              position: 'absolute',
              width: enemyWidth,
              height: enemyHeight,
              top: e.y,
              left: e.x,
              backgroundColor: '#ff0040',
              clipPath: 'polygon(50% 100%, 0% 0%, 100% 0%)',
              border: `${Math.max(1, 2 * scale)}px solid #ffffff`,
              boxShadow: '0 0 10px rgba(255, 0, 64, 0.8)',
            }}
          />
        ))}

        {/* Balas jugador */}
        {bullets.map((b) => (
          <div
            key={b.id}
            style={{
              position: 'absolute',
              width: bulletWidth,
              height: bulletHeight,
              top: b.y,
              left: b.x,
              backgroundColor: '#00ff00',
              borderRadius: `${bulletWidth / 2}px`,
              boxShadow: '0 0 8px #00ff00',
            }}
          />
        ))}

        {/* Balas enemigas */}
        {enemyBullets.map((b) => (
          <div
            key={b.id}
            style={{
              position: 'absolute',
              width: bulletWidth,
              height: bulletHeight,
              top: b.y,
              left: b.x,
              backgroundColor: '#ff0040',
              borderRadius: `${bulletWidth / 2}px`,
              boxShadow: '0 0 8px #ff0040',
            }}
          />
        ))}

        {/* HUD */}
        <div
          style={{
            position: 'absolute',
            top: Math.max(10, 15 * scale),
            left: Math.max(10, 15 * scale),
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: `${Math.max(4, 8 * scale)}px ${Math.max(6, 12 * scale)}px`,
            borderRadius: `${Math.max(4, 8 * scale)}px`,
            fontSize: `${fontSize.medium}px`,
            color: '#00ff00',
            fontWeight: 'bold',
            border: `${Math.max(1, 1 * scale)}px solid #00ff00`,
          }}
        >
          SCORE: {score}
        </div>
        <div
          style={{
            position: 'absolute',
            top: Math.max(10, 15 * scale),
            right: Math.max(10, 15 * scale),
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: `${Math.max(4, 8 * scale)}px ${Math.max(6, 12 * scale)}px`,
            borderRadius: `${Math.max(4, 8 * scale)}px`,
            fontSize: `${fontSize.medium}px`,
            color: '#00ff00',
            fontWeight: 'bold',
            border: `${Math.max(1, 1 * scale)}px solid #00ff00`,
          }}
        >
          LIVES: {lives}
        </div>

        {/* Game Over */}
        {gameOver && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              backgroundColor: 'rgba(0, 0, 0, 0.95)',
              padding: `${Math.max(20, 30 * scale)}px`,
              borderRadius: `${Math.max(10, 15 * scale)}px`,
              border: `${Math.max(2, 3 * scale)}px solid #ff0040`,
              textAlign: 'center',
              minWidth: '60%',
            }}
          >
            <div
              style={{
                color: '#ff0040',
                fontSize: `${fontSize.xlarge}px`,
                fontWeight: 'bold',
                marginBottom: `${Math.max(8, 10 * scale)}px`,
                textShadow: '0 0 10px #ff0040',
              }}
            >
              GAME OVER
            </div>
            <div
              style={{
                color: '#ffffff',
                fontSize: `${fontSize.large}px`,
                marginBottom: `${Math.max(4, 5 * scale)}px`,
              }}
            >
              Puntuación Final: {score}
            </div>
            <div
              style={{
                color: '#00ff00',
                fontSize: `${fontSize.medium}px`,
                cursor: 'pointer',
                padding: `${Math.max(6, 8 * scale)}px ${Math.max(12, 16 * scale)}px`,
                backgroundColor: 'rgba(0, 255, 0, 0.1)',
                borderRadius: `${Math.max(4, 6 * scale)}px`,
                border: `${Math.max(1, 1 * scale)}px solid #00ff00`,
                marginTop: `${Math.max(8, 10 * scale)}px`,
              }}
              onClick={restartGame}
              onTouchEnd={restartGame}
            >
              TOCAR PARA REINICIAR
            </div>
          </div>
        )}
      </div>

      {/* Mobile Controls */}
      <div style={{
        position: 'fixed',
        bottom: Math.max(10, 20 * scale),
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: `0 ${Math.max(10, 20 * scale)}px`,
        pointerEvents: gameOver ? 'none' : 'auto'
      }}>
        {/* Auto-shoot toggle */}
        <div
          style={{
            backgroundColor: isAutoShooting ? 'rgba(0, 255, 0, 0.3)' : 'rgba(255, 255, 255, 0.1)',
            color: isAutoShooting ? '#00ff00' : '#ffffff',
            padding: `${Math.max(8, 12 * scale)}px ${Math.max(12, 16 * scale)}px`,
            borderRadius: `${Math.max(6, 8 * scale)}px`,
            border: `${Math.max(1, 2 * scale)}px solid ${isAutoShooting ? '#00ff00' : '#ffffff'}`,
            fontSize: `${fontSize.small}px`,
            fontWeight: 'bold',
            cursor: 'pointer',
            userSelect: 'none',
            touchAction: 'manipulation',
          }}
          onClick={() => setIsAutoShooting(!isAutoShooting)}
          onTouchEnd={(e) => {
            e.preventDefault();
            setIsAutoShooting(!isAutoShooting);
          }}
        >
          AUTO: {isAutoShooting ? 'ON' : 'OFF'}
        </div>

        {/* Instructions */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            color: '#ffffff',
            padding: `${Math.max(6, 8 * scale)}px ${Math.max(8, 12 * scale)}px`,
            borderRadius: `${Math.max(4, 6 * scale)}px`,
            fontSize: `${fontSize.small}px`,
            textAlign: 'center',
            border: `${Math.max(1, 1 * scale)}px solid rgba(255, 255, 255, 0.3)`,
          }}
        >
          Mueve con el dedo • Toca rápido para disparar
        </div>
      </div>
    </div>
  );
};

export default App;