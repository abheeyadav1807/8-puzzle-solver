// ===== 8-Puzzle Search Algorithms =====
// Each returns { path, nodesExplored, timeTaken, found }

// --- Min-Heap Priority Queue ---
class MinHeap {
    constructor(comparator) {
        this.data = [];
        this.cmp = comparator;
    }
    push(val) {
        this.data.push(val);
        this._bubbleUp(this.data.length - 1);
    }
    pop() {
        const top = this.data[0];
        const last = this.data.pop();
        if (this.data.length > 0) {
            this.data[0] = last;
            this._sinkDown(0);
        }
        return top;
    }
    get size() { return this.data.length; }
    _bubbleUp(i) {
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (this.cmp(this.data[i], this.data[p]) < 0) {
                [this.data[i], this.data[p]] = [this.data[p], this.data[i]];
                i = p;
            } else break;
        }
    }
    _sinkDown(i) {
        const n = this.data.length;
        while (true) {
            let smallest = i;
            const l = 2 * i + 1, r = 2 * i + 2;
            if (l < n && this.cmp(this.data[l], this.data[smallest]) < 0) smallest = l;
            if (r < n && this.cmp(this.data[r], this.data[smallest]) < 0) smallest = r;
            if (smallest !== i) {
                [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
                i = smallest;
            } else break;
        }
    }
}

const MAX_NODES = 300000;

// ============ 1. BFS ============
function solveBFS(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const queue = [start];
    const visited = new Set([start.key()]);
    let nodesExplored = 0;

    while (queue.length > 0 && nodesExplored < MAX_NODES) {
        const current = queue.shift();
        nodesExplored++;
        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            if (!visited.has(key)) {
                if (neighbor.isGoal()) {
                    return { path: neighbor.getPath(), nodesExplored: nodesExplored + 1, timeTaken: performance.now() - t0, found: true };
                }
                visited.add(key);
                queue.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 2. DFS ============
function solveDFS(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const stack = [start];
    const visited = new Set([start.key()]);
    let nodesExplored = 0;
    const DEPTH_LIMIT = 50;

    while (stack.length > 0 && nodesExplored < MAX_NODES) {
        const current = stack.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        if (current.depth < DEPTH_LIMIT) {
            for (const neighbor of current.getNeighbors()) {
                const key = neighbor.key();
                if (!visited.has(key)) {
                    visited.add(key);
                    stack.push(neighbor);
                }
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 3. A* Search ============
function solveAStar(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const open = new MinHeap((a, b) => a.f - b.f);
    start.f = manhattanDistance(start.board);
    open.push(start);
    const visited = new Map();
    visited.set(start.key(), 0);
    let nodesExplored = 0;

    while (open.size > 0 && nodesExplored < MAX_NODES) {
        const current = open.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            const g = neighbor.cost;
            if (!visited.has(key) || visited.get(key) > g) {
                visited.set(key, g);
                neighbor.f = g + manhattanDistance(neighbor.board);
                open.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 4. Iterative Deepening DFS ============
function solveIDDFS(startBoard) {
    const t0 = performance.now();
    let totalNodes = 0;

    function depthLimitedSearch(start, limit) {
        const stack = [start];
        const visited = new Set([start.key()]);

        while (stack.length > 0 && totalNodes < MAX_NODES) {
            const current = stack.pop();
            totalNodes++;

            if (current.isGoal()) return current;

            if (current.depth < limit) {
                for (const neighbor of current.getNeighbors()) {
                    const key = neighbor.key();
                    if (!visited.has(key)) {
                        visited.add(key);
                        stack.push(neighbor);
                    }
                }
            }
        }
        return null;
    }

    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    for (let depth = 0; depth <= 50; depth++) {
        const result = depthLimitedSearch(
            new PuzzleState(startBoard, startBoard.indexOf(0)),
            depth
        );
        if (result) {
            return { path: result.getPath(), nodesExplored: totalNodes, timeTaken: performance.now() - t0, found: true };
        }
        if (totalNodes >= MAX_NODES) break;
    }
    return { path: [], nodesExplored: totalNodes, timeTaken: performance.now() - t0, found: false };
}

// ============ 5. Uniform Cost Search ============
function solveUCS(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const open = new MinHeap((a, b) => a.cost - b.cost);
    open.push(start);
    const visited = new Map();
    visited.set(start.key(), 0);
    let nodesExplored = 0;

    while (open.size > 0 && nodesExplored < MAX_NODES) {
        const current = open.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            if (!visited.has(key) || visited.get(key) > neighbor.cost) {
                visited.set(key, neighbor.cost);
                open.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 6. Bidirectional BFS ============
function solveBidirectional(startBoard) {
    const t0 = performance.now();
    const goalBoard = PuzzleState.goal;

    const startState = new PuzzleState(startBoard, startBoard.indexOf(0));
    const goalState = new PuzzleState(goalBoard, goalBoard.indexOf(0));

    if (startState.isGoal()) return { path: startState.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    let forwardQueue = [startState];
    let backwardQueue = [goalState];

    const forwardVisited = new Map(); // key -> state
    const backwardVisited = new Map();
    forwardVisited.set(startState.key(), startState);
    backwardVisited.set(goalState.key(), goalState);

    let nodesExplored = 0;

    while (forwardQueue.length > 0 && backwardQueue.length > 0 && nodesExplored < MAX_NODES) {
        // Expand forward
        const nextForward = [];
        for (const current of forwardQueue) {
            nodesExplored++;
            for (const neighbor of current.getNeighbors()) {
                const key = neighbor.key();
                if (!forwardVisited.has(key)) {
                    forwardVisited.set(key, neighbor);
                    nextForward.push(neighbor);

                    if (backwardVisited.has(key)) {
                        // Reconstruct path
                        const fwdPath = neighbor.getPath();
                        let bwdState = backwardVisited.get(key);
                        const bwdMoves = [];
                        while (bwdState.parent) {
                            bwdMoves.push({ board: bwdState.parent.board.slice(), move: reverseMoveDir(bwdState.move) });
                            bwdState = bwdState.parent;
                        }
                        const combinedPath = fwdPath.concat(bwdMoves);
                        return { path: combinedPath, nodesExplored, timeTaken: performance.now() - t0, found: true };
                    }
                }
            }
            if (nodesExplored >= MAX_NODES) break;
        }
        forwardQueue = nextForward;

        // Expand backward
        const nextBackward = [];
        for (const current of backwardQueue) {
            nodesExplored++;
            for (const neighbor of current.getNeighbors()) {
                const key = neighbor.key();
                if (!backwardVisited.has(key)) {
                    backwardVisited.set(key, neighbor);
                    nextBackward.push(neighbor);

                    if (forwardVisited.has(key)) {
                        const fwdState = forwardVisited.get(key);
                        const fwdPath = fwdState.getPath();
                        let bwdCurrent = neighbor;
                        const bwdMoves = [];
                        while (bwdCurrent.parent) {
                            bwdMoves.push({ board: bwdCurrent.parent.board.slice(), move: reverseMoveDir(bwdCurrent.move) });
                            bwdCurrent = bwdCurrent.parent;
                        }
                        const combinedPath = fwdPath.concat(bwdMoves);
                        return { path: combinedPath, nodesExplored, timeTaken: performance.now() - t0, found: true };
                    }
                }
            }
            if (nodesExplored >= MAX_NODES) break;
        }
        backwardQueue = nextBackward;
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

function reverseMoveDir(move) {
    const rev = { 'Up': 'Down', 'Down': 'Up', 'Left': 'Right', 'Right': 'Left' };
    return rev[move] || move;
}

// ============ 7. Depth-Limited Search ============
function solveDepthLimited(startBoard, limit = 25) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const stack = [start];
    const visited = new Set([start.key()]);
    let nodesExplored = 0;

    while (stack.length > 0 && nodesExplored < MAX_NODES) {
        const current = stack.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        if (current.depth < limit) {
            for (const neighbor of current.getNeighbors()) {
                const key = neighbor.key();
                if (!visited.has(key)) {
                    visited.add(key);
                    stack.push(neighbor);
                }
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 8. Heuristic Search (A* with Linear Conflict) ============
function solveHeuristic(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const open = new MinHeap((a, b) => a.f - b.f);
    start.f = linearConflict(start.board);
    open.push(start);
    const visited = new Map();
    visited.set(start.key(), 0);
    let nodesExplored = 0;

    while (open.size > 0 && nodesExplored < MAX_NODES) {
        const current = open.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            const g = neighbor.cost;
            if (!visited.has(key) || visited.get(key) > g) {
                visited.set(key, g);
                neighbor.f = g + linearConflict(neighbor.board);
                open.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 9. Hill Climbing ============
function solveHillClimbing(startBoard) {
    const t0 = performance.now();
    let current = new PuzzleState(startBoard, startBoard.indexOf(0));
    let nodesExplored = 0;
    const path = [{ board: current.board.slice(), move: '' }];
    const visited = new Set([current.key()]);

    while (nodesExplored < MAX_NODES) {
        nodesExplored++;
        if (current.isGoal()) {
            return { path, nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        const neighbors = current.getNeighbors();
        let best = null;
        let bestH = manhattanDistance(current.board);

        for (const n of neighbors) {
            if (!visited.has(n.key())) {
                const h = manhattanDistance(n.board);
                if (h < bestH) {
                    bestH = h;
                    best = n;
                }
            }
        }

        if (!best) {
            // Stuck — try random restart with sideways moves
            let sideways = null;
            const currentH = manhattanDistance(current.board);
            for (const n of neighbors) {
                if (!visited.has(n.key()) && manhattanDistance(n.board) <= currentH) {
                    sideways = n;
                    break;
                }
            }
            if (!sideways) {
                return { path, nodesExplored, timeTaken: performance.now() - t0, found: false };
            }
            best = sideways;
        }

        visited.add(best.key());
        current = best;
        path.push({ board: current.board.slice(), move: current.move });
    }
    return { path, nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 10. Greedy Best-First Search ============
function solveGreedy(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const open = new MinHeap((a, b) => a.h - b.h);
    start.h = manhattanDistance(start.board);
    open.push(start);
    const visited = new Set([start.key()]);
    let nodesExplored = 0;

    while (open.size > 0 && nodesExplored < MAX_NODES) {
        const current = open.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            if (!visited.has(key)) {
                visited.add(key);
                neighbor.h = manhattanDistance(neighbor.board);
                open.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ 11. Best-First Search (Misplaced Tiles Heuristic) ============
function solveBestFirst(startBoard) {
    const t0 = performance.now();
    const start = new PuzzleState(startBoard, startBoard.indexOf(0));
    if (start.isGoal()) return { path: start.getPath(), nodesExplored: 1, timeTaken: 0, found: true };

    const open = new MinHeap((a, b) => a.h - b.h);
    start.h = misplacedTiles(start.board);
    open.push(start);
    const visited = new Set([start.key()]);
    let nodesExplored = 0;

    while (open.size > 0 && nodesExplored < MAX_NODES) {
        const current = open.pop();
        nodesExplored++;

        if (current.isGoal()) {
            return { path: current.getPath(), nodesExplored, timeTaken: performance.now() - t0, found: true };
        }

        for (const neighbor of current.getNeighbors()) {
            const key = neighbor.key();
            if (!visited.has(key)) {
                visited.add(key);
                neighbor.h = misplacedTiles(neighbor.board);
                open.push(neighbor);
            }
        }
    }
    return { path: [], nodesExplored, timeTaken: performance.now() - t0, found: false };
}

// ============ Algorithm Registry ============
const ALGORITHMS = {
    bfs: { name: 'BFS (Breadth-First)', fn: solveBFS, optimal: true, icon: '🔍' },
    dfs: { name: 'DFS (Depth-First)', fn: solveDFS, optimal: false, icon: '🌊' },
    astar: { name: 'A* Search', fn: solveAStar, optimal: true, icon: '⭐' },
    iddfs: { name: 'Iterative Deepening DFS', fn: solveIDDFS, optimal: true, icon: '🔄' },
    ucs: { name: 'Uniform Cost Search', fn: solveUCS, optimal: true, icon: '💰' },
    bidirectional: { name: 'Bidirectional BFS', fn: solveBidirectional, optimal: true, icon: '↔️' },
    dls: { name: 'Depth-Limited Search', fn: solveDepthLimited, optimal: false, icon: '📏' },
    heuristic: { name: 'Heuristic (Linear Conflict)', fn: solveHeuristic, optimal: true, icon: '🧠' },
    hillclimbing: { name: 'Hill Climbing', fn: solveHillClimbing, optimal: false, icon: '⛰️' },
    greedy: { name: 'Greedy Best-First', fn: solveGreedy, optimal: false, icon: '🏃' },
    bestfirst: { name: 'Best-First (Misplaced)', fn: solveBestFirst, optimal: false, icon: '🎯' },
};
