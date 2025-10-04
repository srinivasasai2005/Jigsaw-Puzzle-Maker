// script.js - Jigsaw Puzzle Maker with image input fix and dynamic board sizing

const imageInput = document.getElementById('imageInput');
const uploadBtn = document.getElementById('uploadBtn');
const filename = document.getElementById('filename');
const previewImg = document.getElementById('previewImg');
const difficultySelect = document.getElementById('difficulty');
const startBtn = document.getElementById('startBtn');
const board = document.getElementById('board');
const pieces = document.getElementById('pieces');
const message = document.getElementById('message');

let img = new window.Image();
let imgDataUrl = '';
let pieceCount = 5;
let rows = 1, cols = 5;
let pieceWidth, pieceHeight;
let pieceData = [];
let boardState = [];
let puzzleStarted = false;

function getGrid(n) {
    // Returns [rows, cols] for a given n (tries to be as square as possible)
    let best = [1, n];
    let minDiff = n;
    for (let r = 1; r <= Math.sqrt(n); r++) {
        if (n % r === 0) {
            let c = n / r;
            if (Math.abs(r - c) < minDiff) {
                minDiff = Math.abs(r - c);
                best = [r, c];
            }
        }
    }
    return best;
}

function clearPuzzle() {
    board.innerHTML = '';
    pieces.innerHTML = '';
    message.textContent = '';
    message.classList.remove('error');
    pieceData = [];
    boardState = [];
    puzzleStarted = false;
}

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        message.textContent = 'Please select a valid image file.';
        message.classList.add('error');
        previewImg.style.display = 'none';
        startBtn.disabled = true;
        filename.textContent = 'No image selected';
        // Clear value so same file can be reselected triggering change event
        imageInput.value = '';
        return;
    }
    message.textContent = '';
    message.classList.remove('error');
    filename.textContent = file.name;
    const reader = new FileReader();
    reader.onload = function(evt) {
        imgDataUrl = evt.target.result;
        previewImg.src = imgDataUrl;
        previewImg.style.display = 'block';
        startBtn.disabled = false;
        // Clear value so same file can be reselected triggering change event
        imageInput.value = '';
    };
    reader.onerror = function() {
        message.textContent = 'Error loading image.';
        message.classList.add('error');
        previewImg.style.display = 'none';
        startBtn.disabled = true;
        filename.textContent = 'No image selected';
        // Clear value so same file can be reselected triggering change event
        imageInput.value = '';
    };
    reader.readAsDataURL(file);
}

function startPuzzle() {
    if (!imgDataUrl) {
        message.textContent = 'Please upload an image.';
        message.classList.add('error');
        return;
    }
    pieceCount = parseInt(difficultySelect.value, 10);
    [rows, cols] = getGrid(pieceCount);
    clearPuzzle();
    message.textContent = 'Loading puzzle...';
    message.classList.remove('error');
    img = new window.Image();
    img.onload = () => {
        message.textContent = '';
        createPuzzle();
    };
    img.onerror = () => {
        message.textContent = 'Failed to load image.';
        message.classList.add('error');
    };
    img.src = imgDataUrl;
}

function createPuzzle() {
    const basePieceSize = 90;
    const minBoardSize = 320;
    const maxBoardSize = 900;

    const boardWidth = Math.min(maxBoardSize, Math.max(minBoardSize, Math.ceil(cols * basePieceSize)));
    const boardHeight = Math.min(maxBoardSize, Math.max(minBoardSize, Math.ceil(rows * basePieceSize)));

    board.style.width = boardWidth + 'px';
    board.style.height = boardHeight + 'px';

    pieceWidth = Math.floor(boardWidth / cols);
    pieceHeight = Math.floor(boardHeight / rows);

    board.style.gridTemplateRows = `repeat(${rows}, ${pieceHeight}px)`;
    board.style.gridTemplateColumns = `repeat(${cols}, ${pieceWidth}px)`;
    board.style.gap = '0px';

    pieces.style.maxWidth = board.style.width;

    const canvas = document.createElement('canvas');
    const drawWidth = pieceWidth * cols;
    const drawHeight = pieceHeight * rows;
    canvas.width = drawWidth;
    canvas.height = drawHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, drawWidth, drawHeight);

    pieceData = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const pieceCanvas = document.createElement('canvas');
            pieceCanvas.width = pieceWidth;
            pieceCanvas.height = pieceHeight;
            const pieceCtx = pieceCanvas.getContext('2d');
            pieceCtx.drawImage(
                canvas,
                c * pieceWidth, r * pieceHeight, pieceWidth, pieceHeight,
                0, 0, pieceWidth, pieceHeight
            );
            pieceData.push({
                row: r,
                col: c,
                img: pieceCanvas.toDataURL(),
                id: r * cols + c,
                width: pieceWidth,
                height: pieceHeight
            });
        }
    }

    const shuffled = [...pieceData].sort(() => Math.random() - 0.5);

    pieces.innerHTML = '';
    shuffled.forEach(piece => {
        const el = document.createElement('img');
        el.src = piece.img;
        el.className = 'puzzle-piece';
        el.draggable = true;
        el.dataset.id = piece.id;
        el.style.width = pieceWidth + 'px';
        el.style.height = pieceHeight + 'px';
        el.addEventListener('dragstart', handleDragStart);
        el.addEventListener('dragend', handleDragEnd);
        pieces.appendChild(el);
    });

    board.innerHTML = '';
    boardState = Array(pieceCount).fill(null);
    for (let i = 0; i < pieceCount; i++) {
        const slot = document.createElement('div');
        slot.className = 'puzzle-piece';
        slot.style.background = '#eaf6ff';
        slot.style.width = pieceWidth + 'px';
        slot.style.height = pieceHeight + 'px';
        slot.dataset.slot = i;
        slot.addEventListener('dragover', handleDragOver);
        slot.addEventListener('drop', handleDrop);
        board.appendChild(slot);
    }
    puzzleStarted = true;
}

let draggedPiece = null;


function handleDragStart(e) {
    draggedPiece = e.target;
    setTimeout(() => draggedPiece.classList.add('dragging'), 0);
}

function handleDragEnd(e) {
    if (draggedPiece) draggedPiece.classList.remove('dragging');
    draggedPiece = null;
}

// Allow dropping pieces back to tray
pieces.addEventListener('dragover', function(e) {
    e.preventDefault();
});
pieces.addEventListener('drop', function(e) {
    e.preventDefault();
    if (!draggedPiece) return;
    // Remove from board if it was in a slot
    const parentSlot = draggedPiece.parentElement;
    if (parentSlot && parentSlot.classList.contains('puzzle-piece') && parentSlot !== pieces) {
        // Find slot index
        const slotIndex = parseInt(parentSlot.dataset.slot, 10);
        if (!isNaN(slotIndex)) {
            boardState[slotIndex] = null;
            parentSlot.innerHTML = '';
        }
    }
    // Add back to tray if not already there
    if (!pieces.contains(draggedPiece)) {
        pieces.appendChild(draggedPiece);
    }
});

function handleDragOver(e) {
    e.preventDefault();
}

function handleDrop(e) {
    e.preventDefault();
    if (!draggedPiece) return;
    const slot = e.currentTarget;
    const slotIndex = parseInt(slot.dataset.slot, 10);
    const pieceId = parseInt(draggedPiece.dataset.id, 10);

    // If slot already has a piece, move that piece back to the tray
    if (boardState[slotIndex] !== null) {
        const occupyingPieceId = boardState[slotIndex];
        const occupyingPiece = slot.querySelector(`.puzzle-piece[data-id='${occupyingPieceId}']`);
        if (occupyingPiece) {
            slot.removeChild(occupyingPiece);
            pieces.appendChild(occupyingPiece);
        }
    }

    // Remove draggedPiece from its current parent (tray or another slot)
    if (draggedPiece.parentElement && draggedPiece.parentElement !== slot) {
        if (draggedPiece.parentElement.classList.contains('puzzle-piece')) {
            // If from another slot, clear that slot's state
            const prevSlotIndex = parseInt(draggedPiece.parentElement.dataset.slot, 10);
            if (!isNaN(prevSlotIndex)) {
                boardState[prevSlotIndex] = null;
                draggedPiece.parentElement.innerHTML = '';
            }
        } else if (draggedPiece.parentElement === pieces) {
            pieces.removeChild(draggedPiece);
        }
    }

    // Snap dragged piece into slot
    slot.innerHTML = '';
    slot.appendChild(draggedPiece);

    // Update board state
    boardState[slotIndex] = pieceId;

    // Check if puzzle is solved
    if (boardState.every((id, idx) => id === idx)) {
        message.textContent = '🎉 Puzzle Completed!';
        puzzleStarted = false;
    }
}


uploadBtn.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', (e) => {
    previewImg.style.display = 'none';
    filename.textContent = 'No image selected';
    startBtn.disabled = true;
    message.textContent = '';
    message.classList.remove('error');
    handleImageUpload(e);
});
startBtn.addEventListener('click', startPuzzle);
