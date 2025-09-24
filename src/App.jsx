import React, { useState, useEffect, useCallback } from 'react';

const App = () => {
  const [playerX, setPlayerX] = useState(230);
  const [bullets, setBullets] = useState([]);
  const [enemyBullets, setEnemyBullets] = useState([]);
  const [enemies, setEnemies] = useState([]);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);

  const gameWidth = 500;
  const gameHeight = 600;

  const playerWidth = 40;
  const playerHeight = 40;
  const enemyWidth = 40;
  const enemyHeight = 40;

  const playerY = gameHeight - playerHeight - 10;

  // Función para detectar colisiones
  const checkCollision = useCallback((rect1, rect2) => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  }, []);

  // Teclado
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameOver && e.key === 'Enter') {
        restartGame();
        return;
      }

      if (!gameOver) {
        if (e.key === 'ArrowLeft') setPlayerX((prev) => Math.max(prev - 20, 0));
        if (e.key === 'ArrowRight') setPlayerX((prev) => Math.min(prev + 20, gameWidth - playerWidth));
        if (e.key === ' ') {
          e.preventDefault();
          setBullets((prev) => [...prev, { x: playerX + playerWidth / 2 - 5, y: playerY, id: Date.now() }]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerX, gameOver, playerWidth, playerY, gameWidth]);

  // Loop principal del juego
  useEffect(() => {
    if (gameOver) return;

    const gameLoop = setInterval(() => {
      // Mover balas del jugador
      setBullets(prevBullets => 
        prevBullets
          .map(bullet => ({ ...bullet, y: bullet.y - 10 }))
          .filter(bullet => bullet.y > -20)
      );

      // Mover balas enemigas
      setEnemyBullets(prevBullets => 
        prevBullets
          .map(bullet => ({ ...bullet, y: bullet.y + 7 }))
          .filter(bullet => bullet.y < gameHeight + 20)
      );

      // Mover enemigos y verificar colisiones
      setEnemies(prevEnemies => {
        setBullets(prevBullets => {
          const survivingBullets = [];
          const survivingEnemies = [];
          let scoreIncrease = 0;

          prevEnemies.forEach(enemy => {
            const updatedEnemy = { ...enemy, y: enemy.y + 2 };
            let enemyHit = false;

            // Verificar colisión con balas del jugador
            prevBullets.forEach(bullet => {
              if (!enemyHit && checkCollision(
                { x: bullet.x, y: bullet.y, width: 10, height: 20 },
                { x: updatedEnemy.x, y: updatedEnemy.y, width: enemyWidth, height: enemyHeight }
              )) {
                enemyHit = true;
                scoreIncrease += 100;
              } else if (!enemyHit) {
                // Solo agregar la bala si no golpeó a ningún enemigo
                const bulletAlreadyAdded = survivingBullets.some(b => b.id === bullet.id);
                if (!bulletAlreadyAdded) {
                  survivingBullets.push(bullet);
                }
              }
            });

            // Solo agregar enemigo si no fue golpeado y no salió de la pantalla
            if (!enemyHit) {
              if (updatedEnemy.y < gameHeight - enemyHeight) {
                survivingEnemies.push(updatedEnemy);
              } else {
                // Enemigo llegó al final, quitar vida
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

          // Actualizar score
          if (scoreIncrease > 0) {
            setScore(prevScore => prevScore + scoreIncrease);
          }

          return survivingBullets;
        });

        return prevEnemies.map(enemy => ({ ...enemy, y: enemy.y + 2 }))
          .filter(enemy => {
            // Filtrar enemigos que fueron golpeados o salieron de pantalla
            let wasHit = false;
            bullets.forEach(bullet => {
              if (checkCollision(
                { x: bullet.x, y: bullet.y, width: 10, height: 20 },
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
            { x: bullet.x, y: bullet.y, width: 10, height: 20 },
            { x: playerX, y: playerY, width: playerWidth, height: playerHeight }
          )) {
            // Bala golpeó al jugador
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
  }, [gameOver, checkCollision, bullets, playerX, playerY, playerWidth, playerHeight, gameWidth, gameHeight, enemyWidth, enemyHeight]);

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
    }, 1500);

    return () => clearInterval(enemySpawner);
  }, [gameOver, gameWidth, enemyWidth, enemyHeight]);

  // Enemigos disparan
  useEffect(() => {
    if (gameOver) return;

    const enemyShooting = setInterval(() => {
      setEnemies(currentEnemies => {
        currentEnemies.forEach(enemy => {
          if (Math.random() < 0.03) {
            setEnemyBullets(prev => [
              ...prev,
              { 
                x: enemy.x + enemyWidth / 2 - 5, 
                y: enemy.y + enemyHeight,
                id: Date.now() + Math.random()
              },
            ]);
          }
        });
        return currentEnemies;
      });
    }, 800);

    return () => clearInterval(enemyShooting);
  }, [gameOver, enemyWidth, enemyHeight]);

  const restartGame = () => {
    setPlayerX(230);
    setBullets([]);
    setEnemies([]);
    setEnemyBullets([]);
    setScore(0);
    setLives(3);
    setGameOver(false);
  };

  return (
    <div
      style={{
        width: gameWidth,
        height: gameHeight,
        background: 'linear-gradient(180deg, #000428 0%, #004e92 100%)',
        position: 'relative',
        margin: '20px auto',
        overflow: 'hidden',
        border: '3px solid #00ff00',
        borderRadius: '10px',
        fontFamily: 'monospace',
        boxShadow: '0 0 30px rgba(0, 255, 0, 0.5)',
      }}
    >
      {/* Jugador */}
      <div
        style={{
          position: 'absolute',
          width: playerWidth,
          height: playerHeight,
          bottom: 10,
          left: playerX,
          backgroundColor: '#00ff00',
          clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
          border: '2px solid #ffffff',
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
            border: '2px solid #ffffff',
          }}
        />
      ))}

      {/* Balas jugador */}
      {bullets.map((b) => (
        <div
          key={b.id}
          style={{
            position: 'absolute',
            width: 4,
            height: 20,
            top: b.y,
            left: b.x + 3,
            backgroundColor: '#00ff00',
            borderRadius: '2px',
            boxShadow: '0 0 10px #00ff00',
          }}
        />
      ))}

      {/* Balas enemigas */}
      {enemyBullets.map((b) => (
        <div
          key={b.id}
          style={{
            position: 'absolute',
            width: 4,
            height: 20,
            top: b.y,
            left: b.x + 3,
            backgroundColor: '#ff0040',
            borderRadius: '2px',
            boxShadow: '0 0 10px #ff0040',
          }}
        />
      ))}

      {/* HUD */}
      <div
        style={{
          position: 'absolute',
          top: 15,
          left: 15,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          padding: '8px 12px',
          borderRadius: '8px',
          fontSize: '16px',
          color: '#00ff00',
          fontWeight: 'bold',
          border: '1px solid #00ff00',
        }}
      >
        SCORE: {score}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 15,
          right: 15,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          padding: '8px 12px',
          borderRadius: '8px',
          fontSize: '16px',
          color: '#00ff00',
          fontWeight: 'bold',
          border: '1px solid #00ff00',
        }}
      >
        LIVES: {lives}
      </div>

      {/* Instrucciones */}
      <div
        style={{
          position: 'absolute',
          bottom: 15,
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '12px',
          color: '#ffffff',
          textAlign: 'center',
        }}
      >
        ← → para mover | ESPACIO para disparar
      </div>

      {/* Game Over */}
      {gameOver && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            padding: '30px',
            borderRadius: '15px',
            border: '3px solid #ff0040',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              color: '#ff0040',
              fontSize: '36px',
              fontWeight: 'bold',
              marginBottom: '10px',
              textShadow: '0 0 10px #ff0040',
            }}
          >
            GAME OVER
          </div>
          <div
            style={{
              color: '#ffffff',
              fontSize: '18px',
              marginBottom: '5px',
            }}
          >
            Puntuación Final: {score}
          </div>
          <div
            style={{
              color: '#00ff00',
              fontSize: '14px',
            }}
          >
            Presiona ENTER para reiniciar
          </div>
        </div>
      )}
    </div>
  );
};

export default App;