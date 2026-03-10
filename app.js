// ===== 8-Puzzle Application Controller =====

let currentBoard = [1, 2, 3, 4, 5, 6, 7, 8, 0];
let initialBoard = currentBoard.slice();
let solutionPath = null;
let replayIndex = 0;
let autoPlayInterval = null;
let isSolving = false;

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
    populateAlgoSelect();
    renderBoard(currentBoard);
    handleShuffle();
});

function populateAlgoSelect() {
    const sel = document.getElementById('algo-select');
    for (const [key, algo] of Object.entries(ALGORITHMS)) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = `${algo.icon} ${algo.name}`;
        sel.appendChild(opt);
    }
}

// ===== Render Board =====
function renderBoard(board) {
    const container = document.getElementById('puzzle-board');
    container.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.dataset.index = i;

        if (board[i] === 0) {
            tile.classList.add('tile-empty');
            tile.textContent = '';
        } else {
            tile.textContent = board[i];
            // Check if correct position
            if (board[i] === i + 1) {
                tile.classList.add('tile-correct');
            }
            tile.addEventListener('click', () => handleTileClick(i));
        }
        container.appendChild(tile);
    }
}

// ===== Handle Tile Click (manual play) =====
function handleTileClick(index) {
    if (isSolving) return;
    const blankIdx = currentBoard.indexOf(0);
    const row = Math.floor(index / 3), col = index % 3;
    const bRow = Math.floor(blankIdx / 3), bCol = blankIdx % 3;
    const dist = Math.abs(row - bRow) + Math.abs(col - bCol);

    if (dist === 1) {
        [currentBoard[index], currentBoard[blankIdx]] = [currentBoard[blankIdx], currentBoard[index]];
        renderBoard(currentBoard);

        // Check win
        if (currentBoard.every((v, i) => v === PuzzleState.goal[i])) {
            showStatus('🎉 Puzzle Solved!', 'success');
        }
    }
}

// ===== Shuffle =====
function handleShuffle() {
    if (isSolving) return;
    stopAutoPlay();
    currentBoard = shuffleBoard();
    initialBoard = currentBoard.slice();
    renderBoard(currentBoard);
    hideStats();
    hideReplay();
    hideComparison();
    hideStatus();
}

// ===== Reset =====
function handleReset() {
    if (isSolving) return;
    stopAutoPlay();
    currentBoard = initialBoard.slice();
    renderBoard(currentBoard);
    hideStats();
    hideReplay();
    hideStatus();
}

// ===== Solve =====
function handleSolve() {
    if (isSolving) return;
    stopAutoPlay();
    hideComparison();

    const algoKey = document.getElementById('algo-select').value;
    const algo = ALGORITHMS[algoKey];
    if (!algo) return;

    // Reset to initial state
    currentBoard = initialBoard.slice();
    renderBoard(currentBoard);

    isSolving = true;
    showSolvingOverlay();

    // Use setTimeout to allow the UI to update
    setTimeout(() => {
        const result = algo.fn(currentBoard.slice());
        hideSolvingOverlay();
        isSolving = false;

        if (result.found && result.path.length > 0) {
            solutionPath = result.path;
            replayIndex = 0;
            showStats(algo, result);
            showReplay();
            showStatus(`✅ ${algo.name} found a solution in ${result.path.length - 1} steps`, 'success');
            renderMoveList();
        } else {
            solutionPath = null;
            showStats(algo, result);
            showStatus(`❌ ${algo.name} could not find a solution`, 'error');
        }
    }, 50);
}

// ===== Compare All =====
function handleCompareAll() {
    if (isSolving) return;
    stopAutoPlay();

    const boardCopy = initialBoard.slice();
    currentBoard = initialBoard.slice();
    renderBoard(currentBoard);

    isSolving = true;
    showSolvingOverlay();
    hideStats();
    hideReplay();

    setTimeout(() => {
        const results = [];
        let idx = 1;
        for (const [key, algo] of Object.entries(ALGORITHMS)) {
            const result = algo.fn(boardCopy.slice());
            results.push({
                index: idx++,
                key,
                name: `${algo.icon} ${algo.name}`,
                steps: result.found ? result.path.length - 1 : '—',
                nodes: result.nodesExplored,
                time: result.timeTaken.toFixed(1),
                found: result.found,
                optimal: algo.optimal,
                path: result.path,
            });
        }

        hideSolvingOverlay();
        isSolving = false;
        showComparison(results);
        showStatus('📊 Comparison complete — click any row to view solution', 'info');
    }, 50);
}

// ===== Display Helpers =====

function showStats(algo, result) {
    const card = document.getElementById('stats-card');
    card.style.display = '';
    document.getElementById('stats-algo-name').textContent = `${algo.icon} ${algo.name}`;

    const steps = result.found ? result.path.length - 1 : '—';
    const nodes = result.nodesExplored.toLocaleString();
    const time = result.timeTaken.toFixed(1);

    document.getElementById('stat-steps-val').textContent = steps;
    document.getElementById('stat-nodes-val').textContent = nodes;
    document.getElementById('stat-time-val').textContent = time;

    const optEl = document.getElementById('stat-optimal');
    const optValEl = document.getElementById('stat-optimal-val');
    if (!result.found) {
        optValEl.textContent = '✗ Failed';
        optEl.className = 'stat-item failed';
    } else if (algo.optimal) {
        optValEl.textContent = '✓ Yes';
        optEl.className = 'stat-item optimal';
    } else {
        optValEl.textContent = '~ No';
        optEl.className = 'stat-item suboptimal';
    }
}

function hideStats() {
    document.getElementById('stats-card').style.display = 'none';
}

function showReplay() {
    document.getElementById('replay-card').style.display = '';
    updateStepCounter();
}

function hideReplay() {
    document.getElementById('replay-card').style.display = 'none';
    document.getElementById('move-list').innerHTML = '';
}

function showComparison(results) {
    const card = document.getElementById('comparison-card');
    card.style.display = '';
    const tbody = document.getElementById('comparison-tbody');
    tbody.innerHTML = '';

    // Find min steps among solutions
    const stepValues = results.filter(r => r.found).map(r => r.steps);
    const minSteps = Math.min(...stepValues);

    for (const r of results) {
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        tr.addEventListener('click', () => {
            if (r.found && r.path) {
                const algoKey = r.key;
                const algo = ALGORITHMS[algoKey];
                solutionPath = r.path;
                replayIndex = 0;
                currentBoard = initialBoard.slice();
                renderBoard(currentBoard);
                showStats(algo, { found: true, path: r.path, nodesExplored: r.nodes, timeTaken: parseFloat(r.time) });
                showReplay();
                renderMoveList();
                showStatus(`✅ Viewing ${algo.name} solution — ${r.steps} steps`, 'success');
                document.getElementById('stats-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });

        let statusBadge;
        if (!r.found) {
            statusBadge = '<span class="badge badge-failed">✗ Failed</span>';
        } else if (r.steps === minSteps && r.optimal) {
            statusBadge = '<span class="badge badge-optimal">★ Optimal</span>';
        } else if (r.optimal) {
            statusBadge = '<span class="badge badge-optimal">✓ Optimal</span>';
        } else {
            statusBadge = '<span class="badge badge-suboptimal">~ Suboptimal</span>';
        }

        tr.innerHTML = `
      <td>${r.index}</td>
      <td class="algo-name">${r.name}</td>
      <td style="font-weight:600;color:${r.found ? (r.steps === minSteps ? 'var(--accent-green)' : 'var(--text-primary)') : 'var(--accent-red)'}">${r.steps}</td>
      <td>${typeof r.nodes === 'number' ? r.nodes.toLocaleString() : r.nodes}</td>
      <td>${r.time}</td>
      <td>${statusBadge}</td>
    `;
        tbody.appendChild(tr);
    }
}

function hideComparison() {
    document.getElementById('comparison-card').style.display = 'none';
}

function showStatus(msg, type) {
    const el = document.getElementById('status-message');
    el.textContent = msg;
    el.className = `status-message visible ${type}`;
}

function hideStatus() {
    const el = document.getElementById('status-message');
    el.className = 'status-message';
}

function showSolvingOverlay() {
    const board = document.getElementById('puzzle-board');
    const overlay = document.createElement('div');
    overlay.className = 'solving-overlay';
    overlay.id = 'solving-overlay';
    overlay.innerHTML = '<div class="spinner"></div><span>Solving…</span>';
    board.appendChild(overlay);
}

function hideSolvingOverlay() {
    const overlay = document.getElementById('solving-overlay');
    if (overlay) overlay.remove();
}

// ===== Replay Controls =====

function renderMoveList() {
    const container = document.getElementById('move-list');
    container.innerHTML = '';
    if (!solutionPath) return;

    for (let i = 0; i < solutionPath.length; i++) {
        const chip = document.createElement('span');
        chip.className = 'move-chip' + (i === replayIndex ? ' active' : '');
        chip.textContent = i === 0 ? 'Start' : `${i}. ${solutionPath[i].move}`;
        chip.addEventListener('click', () => {
            replayIndex = i;
            goToStep(replayIndex);
        });
        container.appendChild(chip);
    }
}

function updateStepCounter() {
    if (!solutionPath) return;
    document.getElementById('step-counter').textContent = `${replayIndex} / ${solutionPath.length - 1}`;
}

function goToStep(idx) {
    if (!solutionPath || idx < 0 || idx >= solutionPath.length) return;
    replayIndex = idx;
    currentBoard = solutionPath[idx].board.slice();
    renderBoard(currentBoard);
    updateStepCounter();
    highlightMoveChip();
}

function highlightMoveChip() {
    const chips = document.querySelectorAll('.move-chip');
    chips.forEach((c, i) => c.classList.toggle('active', i === replayIndex));

    // Scroll active chip into view
    const active = document.querySelector('.move-chip.active');
    if (active) active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
}

function replayFirst() { goToStep(0); }
function replayLast() { goToStep(solutionPath ? solutionPath.length - 1 : 0); }
function replayPrev() { goToStep(replayIndex - 1); }
function replayNext() { goToStep(replayIndex + 1); }

function toggleAutoPlay() {
    if (autoPlayInterval) {
        stopAutoPlay();
    } else {
        startAutoPlay();
    }
}

function startAutoPlay() {
    if (!solutionPath) return;
    const btn = document.getElementById('btn-play');
    btn.textContent = '⏸ Pause';
    btn.classList.add('btn-danger');
    btn.classList.remove('btn-primary');

    const speed = parseInt(document.getElementById('speed-slider').value);

    // If at end, restart
    if (replayIndex >= solutionPath.length - 1) {
        replayIndex = 0;
        goToStep(0);
    }

    autoPlayInterval = setInterval(() => {
        if (replayIndex < solutionPath.length - 1) {
            replayNext();
        } else {
            stopAutoPlay();
        }
    }, speed);
}

function stopAutoPlay() {
    if (autoPlayInterval) {
        clearInterval(autoPlayInterval);
        autoPlayInterval = null;
    }
    const btn = document.getElementById('btn-play');
    btn.textContent = '▶ Play';
    btn.classList.remove('btn-danger');
    btn.classList.add('btn-primary');
}
