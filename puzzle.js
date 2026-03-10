// ===== 8-Puzzle Core Logic =====

class PuzzleState {
    constructor(board, blankIndex, parent = null, move = '', depth = 0, cost = 0) {
        this.board = board.slice();
        this.blankIndex = blankIndex;
        this.parent = parent;
        this.move = move;
        this.depth = depth;
        this.cost = cost;
    }

    static goal = [1, 2, 3, 4, 5, 6, 7, 8, 0];

    isGoal() {
        return this.board.every((v, i) => v === PuzzleState.goal[i]);
    }

    key() {
        return this.board.join(',');
    }

    getNeighbors() {
        const neighbors = [];
        const row = Math.floor(this.blankIndex / 3);
        const col = this.blankIndex % 3;

        const moves = [
            { dr: -1, dc: 0, name: 'Up' },
            { dr: 1, dc: 0, name: 'Down' },
            { dr: 0, dc: -1, name: 'Left' },
            { dr: 0, dc: 1, name: 'Right' },
        ];

        for (const { dr, dc, name } of moves) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {
                const ni = nr * 3 + nc;
                const newBoard = this.board.slice();
                [newBoard[this.blankIndex], newBoard[ni]] = [newBoard[ni], newBoard[this.blankIndex]];
                neighbors.push(new PuzzleState(newBoard, ni, this, name, this.depth + 1, this.cost + 1));
            }
        }
        return neighbors;
    }

    getPath() {
        const path = [];
        let current = this;
        while (current) {
            path.unshift({ board: current.board.slice(), move: current.move });
            current = current.parent;
        }
        return path;
    }
}

// --- Heuristics ---
function manhattanDistance(board) {
    let dist = 0;
    for (let i = 0; i < 9; i++) {
        if (board[i] !== 0) {
            const goalIdx = board[i] - 1;
            dist += Math.abs(Math.floor(i / 3) - Math.floor(goalIdx / 3)) +
                Math.abs((i % 3) - (goalIdx % 3));
        }
    }
    return dist;
}

function misplacedTiles(board) {
    let count = 0;
    for (let i = 0; i < 9; i++) {
        if (board[i] !== 0 && board[i] !== i + 1) count++;
    }
    return count;
}

function linearConflict(board) {
    let conflicts = 0;
    // Row conflicts
    for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 3; i++) {
            for (let j = i + 1; j < 3; j++) {
                const ti = board[row * 3 + i];
                const tj = board[row * 3 + j];
                if (ti !== 0 && tj !== 0) {
                    const goalRowI = Math.floor((ti - 1) / 3);
                    const goalRowJ = Math.floor((tj - 1) / 3);
                    const goalColI = (ti - 1) % 3;
                    const goalColJ = (tj - 1) % 3;
                    if (goalRowI === row && goalRowJ === row && goalColI > goalColJ) {
                        conflicts++;
                    }
                }
            }
        }
    }
    // Column conflicts
    for (let col = 0; col < 3; col++) {
        for (let i = 0; i < 3; i++) {
            for (let j = i + 1; j < 3; j++) {
                const ti = board[i * 3 + col];
                const tj = board[j * 3 + col];
                if (ti !== 0 && tj !== 0) {
                    const goalColI = (ti - 1) % 3;
                    const goalColJ = (tj - 1) % 3;
                    const goalRowI = Math.floor((ti - 1) / 3);
                    const goalRowJ = Math.floor((tj - 1) / 3);
                    if (goalColI === col && goalColJ === col && goalRowI > goalRowJ) {
                        conflicts++;
                    }
                }
            }
        }
    }
    return manhattanDistance(board) + 2 * conflicts;
}

// --- Solvability check ---
function isSolvable(board) {
    let inversions = 0;
    for (let i = 0; i < 9; i++) {
        for (let j = i + 1; j < 9; j++) {
            if (board[i] && board[j] && board[i] > board[j]) {
                inversions++;
            }
        }
    }
    return inversions % 2 === 0;
}

// --- Shuffle ---
function shuffleBoard() {
    let board;
    do {
        board = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        for (let i = board.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [board[i], board[j]] = [board[j], board[i]];
        }
    } while (!isSolvable(board) || board.every((v, i) => v === PuzzleState.goal[i]));
    return board;
}
