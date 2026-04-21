import { useState, useEffect, useCallback } from 'react'
import '../styles/Tetrix.css'
import { tetrixResultados } from '../services/supabase'

const ROWS = 20
const COLS = 10
const BLOCK_SIZE = 30

const TETROMINOS = [
  { shape: [[1, 1, 1, 1]], color: '#00C7FF' }, // I
  { shape: [[1, 1], [1, 1]], color: '#FFD700' }, // O
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#FF006E' }, // S
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#00D926' }, // Z
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#FF8C00' }, // J
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#722ED1' }, // L
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#FA541C' }, // T
]

// Función para rotar una shape 90 grados en sentido horario
const rotateShape = (shape) => {
  const rows = shape.length
  const cols = shape[0].length
  const rotated = Array(cols).fill().map(() => Array(rows).fill(0))
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      rotated[j][rows - 1 - i] = shape[i][j]
    }
  }
  return rotated
}

function Tetrix() {
  const [playerName, setPlayerName] = useState('')
  const [gameStarted, setGameStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [board, setBoard] = useState(Array(ROWS).fill().map(() => Array(COLS).fill(null)))
  const [currentPiece, setCurrentPiece] = useState(null)
  const [gameOver, setGameOver] = useState(false)
  const [level, setLevel] = useState(1)
  const [totalLinesCleared, setTotalLinesCleared] = useState(0)
  const [speed, setSpeed] = useState(800)
  const [resultadoGuardado, setResultadoGuardado] = useState(false)

  // Inicializar pieza actual
  const spawnPiece = useCallback(() => {
    const newPiece = TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)]
    return {
      ...newPiece,
      row: 0,
      col: Math.floor(COLS / 2) - 1,
      rotation: 0,
    }
  }, [])

  // Iniciar juego
  const startGame = () => {
    if (!playerName.trim()) {
      alert('Por favor ingresa tu nombre')
      return
    }
    setGameStarted(true)
    setScore(0)
    setLevel(1)
    setTotalLinesCleared(0)
    setSpeed(800)
    setResultadoGuardado(false)
    setGameOver(false)
    setBoard(Array(ROWS).fill().map(() => Array(COLS).fill(null)))
    setCurrentPiece(spawnPiece())
  }

  // Finalizar juego manualmente
  const endGame = () => {
    guardarResultado()
    setGameStarted(false)
    setGameOver(false)
  }

  // Guardar resultado en la base de datos
  const guardarResultado = async () => {
    try {
      await tetrixResultados.guardar({
        nombre: playerName,
        puntaje: score,
        nivel: level,
        lineas: totalLinesCleared
      })
      setResultadoGuardado(true)
      console.log('Resultado guardado exitosamente')
    } catch (error) {
      console.error('Error al guardar resultado:', error)
      alert('Error al guardar el resultado. Intenta de nuevo.')
    }
  }

  // Rotar pieza
  const rotatePiece = useCallback(() => {
    if (!currentPiece || gameOver) return
    const newShape = rotateShape(currentPiece.shape)
    const testPiece = { ...currentPiece, shape: newShape, rotation: (currentPiece.rotation + 1) % 4 }
    if (canPlace(board, testPiece)) {
      setCurrentPiece(testPiece)
    }
  }, [currentPiece, gameOver, board])

  // Mover pieza
  const movePiece = useCallback((dx) => {
    if (!currentPiece || gameOver) return
    const newCol = currentPiece.col + dx
    if (newCol >= 0 && newCol < COLS) {
      setCurrentPiece({ ...currentPiece, col: newCol })
    }
  }, [currentPiece, gameOver])

  // Controles de teclado
  useEffect(() => {
    if (!gameStarted || gameOver) return

    const handleKeyPress = (e) => {
      switch (e.key) {
        case 'ArrowLeft':
          movePiece(-1)
          e.preventDefault()
          break
        case 'ArrowRight':
          movePiece(1)
          e.preventDefault()
          break
        case 'ArrowDown':
          dropPiece()
          e.preventDefault()
          break
        case ' ':
          rotatePiece()
          e.preventDefault()
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [gameStarted, gameOver, currentPiece])

  // Bajar pieza
  const dropPiece = useCallback(() => {
    if (!currentPiece || gameOver) return
    const testPiece = { ...currentPiece, row: currentPiece.row + 1 }
    if (canPlace(board, testPiece)) {
      setCurrentPiece(testPiece)
    } else {
      // Pieza se detiene
      placePiece()
    }
  }, [currentPiece, gameOver, board])

  // Colocar pieza
  const placePiece = useCallback(() => {
    if (!currentPiece) return
    
    const newBoard = board.map(row => [...row])
    const shape = currentPiece.shape

    shape.forEach((row, i) => {
      row.forEach((cell, j) => {
        if (cell && currentPiece.row + i < ROWS && currentPiece.col + j < COLS) {
          newBoard[currentPiece.row + i][currentPiece.col + j] = currentPiece.color
        }
      })
    })

    // Limpiar líneas completas
    let linesCleared = 0
    for (let i = newBoard.length - 1; i >= 0; i--) {
      if (newBoard[i].every(cell => cell !== null)) {
        newBoard.splice(i, 1)
        newBoard.unshift(Array(COLS).fill(null))
        linesCleared++
      }
    }

    // Actualizar puntos con bonus por líneas múltiples
    const lineBonus = [0, 100, 300, 500, 800][linesCleared] || 1000
    setScore(prev => prev + lineBonus)
    
    // Actualizar líneas totales, nivel y velocidad
    setTotalLinesCleared(prev => {
      const newTotal = prev + linesCleared
      const newLevel = Math.floor(newTotal / 5) + 1
      const newSpeed = Math.max(200, 800 - (newLevel - 1) * 50)
      setLevel(newLevel)
      setSpeed(newSpeed)
      return newTotal
    })
    
    setBoard(newBoard)
    
    const newPiece = spawnPiece()
    if (canPlace(newBoard, newPiece)) {
      setCurrentPiece(newPiece)
    } else {
      setGameOver(true)
    }
  }, [board, currentPiece, spawnPiece])

  // Verificar si se puede colocar pieza
  const canPlace = (checkBoard, piece) => {
    return piece.shape.every((row, i) => {
      return row.every((cell, j) => {
        const newRow = piece.row + i
        const newCol = piece.col + j
        if (cell) {
          if (newRow >= ROWS || newCol >= COLS || newCol < 0) return false
          if (checkBoard[newRow] && checkBoard[newRow][newCol] !== null) return false
        }
        return true
      })
    })
  }

  // Cuando el juego termina, guardar resultado
  useEffect(() => {
    if (gameOver && gameStarted) {
      guardarResultado()
    }
  }, [gameOver])

  // Game loop
  useEffect(() => {
    if (!gameStarted || gameOver) return

    const interval = setInterval(() => {
      dropPiece()
    }, speed)

    return () => clearInterval(interval)
  }, [gameStarted, gameOver, dropPiece, speed])

  return (
    <section id="tetrix" className="tetrix-section">
      <div className="tetrix-container">
        <div className="tetrix-content">
          <h2>🎮 TETRIX</h2>
          
          {!gameStarted ? (
            <div className="tetrix-setup">
              <input
                type="text"
                placeholder="Ingresa tu nombre"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={20}
                className="tetrix-input"
              />
              <button onClick={startGame} className="tetrix-btn-start">
                Comenzar Juego
              </button>
            </div>
          ) : (
            <div className="tetrix-game">
              <div className="tetrix-info">
                <div className="player-info">
                  <span className="info-label">Jugador:</span>
                  <span className="info-value">{playerName}</span>
                </div>
                <div className="score-info">
                  <span className="info-label">Puntaje:</span>
                  <span className="info-value">{score}</span>
                </div>
                <div className="level-info">
                  <span className="info-label">Nivel:</span>
                  <span className="info-value">{level}</span>
                </div>
                <div className="lines-info">
                  <span className="info-label">Líneas:</span>
                  <span className="info-value">{totalLinesCleared}</span>
                </div>
              </div>

              <div className="tetrix-board-wrapper">
                <div className="tetrix-board" style={{ width: COLS * BLOCK_SIZE, height: ROWS * BLOCK_SIZE }}>
                  {board.map((row, i) => (
                    row.map((cell, j) => (
                      <div
                        key={`${i}-${j}`}
                        className="tetrix-cell"
                        style={{
                          backgroundColor: cell || '#1a1a1a',
                          left: j * BLOCK_SIZE,
                          top: i * BLOCK_SIZE,
                        }}
                      />
                    ))
                  ))}
                  
                  {currentPiece && currentPiece.shape.map((row, i) => (
                    row.map((cell, j) => (
                      cell && (
                        <div
                          key={`piece-${i}-${j}`}
                          className="tetrix-piece"
                          style={{
                            backgroundColor: currentPiece.color,
                            left: (currentPiece.col + j) * BLOCK_SIZE,
                            top: (currentPiece.row + i) * BLOCK_SIZE,
                          }}
                        />
                      )
                    ))
                  ))}
                </div>
              </div>

              <div className="tetrix-controls">
                <button onClick={() => movePiece(-1)} className="tetrix-btn-control">← Izquierda</button>
                <button onClick={rotatePiece} className="tetrix-btn-control">⟲ Rotar</button>
                <button onClick={() => movePiece(1)} className="tetrix-btn-control">Derecha →</button>
              </div>
              <button onClick={endGame} className="tetrix-btn-end">Finalizar Juego</button>

              {gameOver && (
                <div className="tetrix-game-over">
                  <div className="game-over-modal">
                    <h3>¡GAME OVER!</h3>
                    <p>Puntaje Final: <strong>{score}</strong></p>
                    <p className="tetrix-final-stats">Nivel: {level} | Líneas: {totalLinesCleared}</p>
                    {resultadoGuardado && (
                      <p className="tetrix-saved">✓ Resultado guardado en la base de datos</p>
                    )}
                    <button onClick={() => {
                      setGameStarted(false)
                      setResultadoGuardado(false)
                    }} className="tetrix-btn-restart">
                      Jugar de Nuevo
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default Tetrix
