/**
 * Tic Tac Toe — Ultimate
 * PvP and PvAI (Minimax) with score tracking, animations, and win line rendering
 */

(function () {
    'use strict';

    // ==========================================
    // DOM Elements
    // ==========================================
    const board = document.getElementById('board');
    const cells = document.querySelectorAll('.cell');
    const statusText = document.getElementById('status-text');
    const statusIndicator = document.getElementById('status-indicator');
    const scoreXEl = document.getElementById('score-x');
    const scoreOEl = document.getElementById('score-o');
    const scoreDrawEl = document.getElementById('score-draw');
    const labelX = document.getElementById('label-x');
    const labelO = document.getElementById('label-o');
    const btnRestart = document.getElementById('btn-restart');
    const btnResetScores = document.getElementById('btn-reset-scores');
    const btnPvP = document.getElementById('btn-pvp');
    const btnPvAI = document.getElementById('btn-pvai');
    const winLineSvg = document.getElementById('win-line-svg');
    const winLine = document.getElementById('win-line');

    // ==========================================
    // Game State
    // ==========================================
    const X = 'X';
    const O = 'O';

    let boardState = Array(9).fill(null);
    let currentPlayer = X;
    let gameActive = true;
    let gameMode = 'pvp'; // 'pvp' or 'pvai'
    let scores = { X: 0, O: 0, draw: 0 };
    let aiThinking = false;

    // Win patterns: [index, index, index]
    const WIN_PATTERNS = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
        [0, 4, 8], [2, 4, 6],            // diags
    ];

    // Win line positions (start x,y → end x,y) mapped to each pattern
    // Based on 100px cells + 6px gaps in a 318px board (6px padding)
    const CELL_SIZE = 100;
    const GAP = 6;

    function getCellCenter(index) {
        const row = Math.floor(index / 3);
        const col = index % 3;
        const x = col * (CELL_SIZE + GAP) + CELL_SIZE / 2;
        const y = row * (CELL_SIZE + GAP) + CELL_SIZE / 2;
        return { x, y };
    }

    // ==========================================
    // Initialize
    // ==========================================
    function init() {
        cells.forEach(cell => {
            cell.addEventListener('click', handleCellClick);
        });
        btnRestart.addEventListener('click', restartGame);
        btnResetScores.addEventListener('click', resetScores);
        btnPvP.addEventListener('click', () => setMode('pvp'));
        btnPvAI.addEventListener('click', () => setMode('pvai'));

        updateStatusDisplay();
    }

    // ==========================================
    // Mode
    // ==========================================
    function setMode(mode) {
        gameMode = mode;
        btnPvP.classList.toggle('active', mode === 'pvp');
        btnPvAI.classList.toggle('active', mode === 'pvai');

        // Update labels
        if (mode === 'pvai') {
            labelX.textContent = 'You (X)';
            labelO.textContent = 'AI (O)';
        } else {
            labelX.textContent = 'Player X';
            labelO.textContent = 'Player O';
        }

        resetScores();
        restartGame();
    }

    // ==========================================
    // Cell Click
    // ==========================================
    function handleCellClick(e) {
        const cell = e.currentTarget;
        const index = parseInt(cell.dataset.index);

        if (!gameActive || boardState[index] || aiThinking) return;

        makeMove(index, currentPlayer);

        if (gameActive && gameMode === 'pvai' && currentPlayer === O) {
            aiThinking = true;
            disableBoard();
            setTimeout(() => {
                aiMove();
                aiThinking = false;
                enableBoard();
            }, 400);
        }
    }

    // ==========================================
    // Make Move
    // ==========================================
    function makeMove(index, player) {
        boardState[index] = player;
        const cell = cells[index];
        cell.classList.add('taken', player === X ? 'x-marker' : 'o-marker');

        // Check result
        const winResult = checkWin(boardState, player);

        if (winResult) {
            gameActive = false;
            highlightWin(winResult, player);
            scores[player]++;
            updateScoresDisplay();
            highlightScoreCard(player);
            updateStatus(`${getPlayerName(player)} wins!`, true);
            return;
        }

        if (checkDraw(boardState)) {
            gameActive = false;
            scores.draw++;
            updateScoresDisplay();
            highlightScoreCard('draw');
            updateStatus("It's a draw!", true);
            board.classList.add('shake');
            setTimeout(() => board.classList.remove('shake'), 500);
            return;
        }

        // Switch player
        currentPlayer = currentPlayer === X ? O : X;
        updateStatusDisplay();
    }

    // ==========================================
    // Win / Draw Detection
    // ==========================================
    function checkWin(state, player) {
        for (const pattern of WIN_PATTERNS) {
            if (pattern.every(i => state[i] === player)) {
                return pattern;
            }
        }
        return null;
    }

    function checkDraw(state) {
        return state.every(cell => cell !== null);
    }

    // ==========================================
    // Highlight Win
    // ==========================================
    function highlightWin(pattern, player) {
        // Highlight winning cells
        pattern.forEach((index, i) => {
            setTimeout(() => {
                cells[index].classList.add('win-cell');
            }, i * 100);
        });

        // Draw win line
        const start = getCellCenter(pattern[0]);
        const end = getCellCenter(pattern[2]);

        winLine.setAttribute('x1', start.x);
        winLine.setAttribute('y1', start.y);
        winLine.setAttribute('x2', end.x);
        winLine.setAttribute('y2', end.y);

        winLine.classList.remove('o-win');
        if (player === O) winLine.classList.add('o-win');

        // Trigger animation
        requestAnimationFrame(() => {
            winLine.classList.add('animate');
        });

        disableBoard();
    }

    // ==========================================
    // AI (Minimax)
    // ==========================================
    function aiMove() {
        if (!gameActive) return;

        const bestMove = minimax(boardState.slice(), O, 0);
        if (bestMove.index !== undefined) {
            makeMove(bestMove.index, O);
        }
    }

    function minimax(state, player, depth) {
        const opponent = player === O ? X : O;

        // Terminal checks
        if (checkWin(state, X)) return { score: -10 + depth };
        if (checkWin(state, O)) return { score: 10 - depth };
        if (checkDraw(state)) return { score: 0 };

        const moves = [];
        const available = state.reduce((acc, val, i) => {
            if (val === null) acc.push(i);
            return acc;
        }, []);

        for (const idx of available) {
            const newState = state.slice();
            newState[idx] = player;

            const result = minimax(newState, opponent, depth + 1);
            moves.push({ index: idx, score: result.score });
        }

        // Pick best move
        let bestMove;
        if (player === O) {
            let bestScore = -Infinity;
            for (const move of moves) {
                if (move.score > bestScore) {
                    bestScore = move.score;
                    bestMove = move;
                }
            }
        } else {
            let bestScore = Infinity;
            for (const move of moves) {
                if (move.score < bestScore) {
                    bestScore = move.score;
                    bestMove = move;
                }
            }
        }

        return bestMove;
    }

    // ==========================================
    // Board Enable/Disable
    // ==========================================
    function disableBoard() {
        cells.forEach(c => c.classList.add('disabled'));
    }

    function enableBoard() {
        cells.forEach(c => {
            if (!c.classList.contains('taken')) {
                c.classList.remove('disabled');
            }
        });
    }

    // ==========================================
    // Status & Score Display
    // ==========================================
    function getPlayerName(player) {
        if (gameMode === 'pvai') {
            return player === X ? 'You' : 'AI';
        }
        return `Player ${player}`;
    }

    function updateStatusDisplay() {
        const name = getPlayerName(currentPlayer);
        statusText.textContent = `${name}'s turn`;
        statusIndicator.classList.toggle('turn-o', currentPlayer === O);
        statusIndicator.classList.remove('game-over');
    }

    function updateStatus(text, isGameOver = false) {
        statusText.textContent = text;
        if (isGameOver) {
            statusIndicator.classList.add('game-over');
        }
    }

    function updateScoresDisplay() {
        scoreXEl.textContent = scores.X;
        scoreOEl.textContent = scores.O;
        scoreDrawEl.textContent = scores.draw;
    }

    function highlightScoreCard(type) {
        const card = document.querySelector(`.score-${type === X ? 'x' : type === O ? 'o' : 'draw'}`);
        card.classList.add('highlight');
        setTimeout(() => card.classList.remove('highlight'), 1500);
    }

    // ==========================================
    // Restart / Reset
    // ==========================================
    function restartGame() {
        boardState = Array(9).fill(null);
        currentPlayer = X;
        gameActive = true;
        aiThinking = false;

        cells.forEach(cell => {
            cell.classList.remove('taken', 'x-marker', 'o-marker', 'win-cell', 'disabled');
        });

        winLine.classList.remove('animate', 'o-win');
        winLine.setAttribute('x1', 0);
        winLine.setAttribute('y1', 0);
        winLine.setAttribute('x2', 0);
        winLine.setAttribute('y2', 0);

        board.classList.remove('shake');
        updateStatusDisplay();
    }

    function resetScores() {
        scores = { X: 0, O: 0, draw: 0 };
        updateScoresDisplay();
    }

    // ==========================================
    // Keyboard Support
    // ==========================================
    document.addEventListener('keydown', (e) => {
        // Numpad 1-9 maps to cells (1=bottom-left, 9=top-right like numpad layout)
        const numpadMap = {
            'Numpad7': 0, 'Numpad8': 1, 'Numpad9': 2,
            'Numpad4': 3, 'Numpad5': 4, 'Numpad6': 5,
            'Numpad1': 6, 'Numpad2': 7, 'Numpad3': 8,
        };
        // Also support number keys 1-9 (left to right, top to bottom)
        const digitMap = {
            'Digit1': 0, 'Digit2': 1, 'Digit3': 2,
            'Digit4': 3, 'Digit5': 4, 'Digit6': 5,
            'Digit7': 6, 'Digit8': 7, 'Digit9': 8,
        };

        const index = numpadMap[e.code] ?? digitMap[e.code];

        if (index !== undefined && gameActive && !aiThinking && !boardState[index]) {
            makeMove(index, currentPlayer);

            if (gameActive && gameMode === 'pvai' && currentPlayer === O) {
                aiThinking = true;
                disableBoard();
                setTimeout(() => {
                    aiMove();
                    aiThinking = false;
                    enableBoard();
                }, 400);
            }
        }

        if (e.code === 'KeyR') {
            e.preventDefault();
            restartGame();
        }
    });

    // ==========================================
    // Start
    // ==========================================
    init();

})();
