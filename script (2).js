const peer = new Peer();
let conn;
let playerHand = [];
let discardPile = null;
let isPlayerTurn = false;

// تهيئة الاتصال
peer.on('open', (id) => {
    document.getElementById('my-id').innerText = id;
});

peer.on('connection', (connection) => {
    conn = connection;
    setupGameListener();
    startGame(true); // المستضيف
});

function connectToFriend() {
    const friendId = document.getElementById('peer-id-input').value;
    conn = peer.connect(friendId);
    setupGameListener();
    startGame(false); // الضيف
}

function startGame(isHost) {
    document.getElementById('setup-screen').style.display = 'none';
    document.getElementById('game-play').style.display = 'block';
    
    for(let i=0; i<7; i++) playerHand.push(generateCard());
    
    if(isHost) {
        discardPile = generateCard();
        while(discardPile.color === 'wild') discardPile = generateCard();
        isPlayerTurn = true;
        updateStatus("دورك يا بطل!");
        syncData();
    }
    render();
}

function generateCard() {
    const colors = ['red', 'blue', 'green', 'yellow'];
    const types = ['0', '1', '2', '3', '4', '+2', 'Wild'];
    let type = types[Math.floor(Math.random() * types.length)];
    let color = type === 'Wild' ? 'wild' : colors[Math.floor(Math.random() * colors.length)];
    return { type, color };
}

function render() {
    const handDiv = document.getElementById('player-hand');
    handDiv.innerHTML = '';
    playerHand.forEach((card, i) => {
        const div = document.createElement('div');
        div.className = `card-in-hand ${card.color}-bg`;
        div.innerText = card.type;
        div.onclick = () => playCard(i);
        handDiv.appendChild(div);
    });

    const pileDiv = document.getElementById('discard-pile');
    pileDiv.className = `card-main ${discardPile.color}-bg`;
    pileDiv.innerText = discardPile.type;
}

function playCard(i) {
    if(!isPlayerTurn) return;
    const card = playerHand[i];
    
    if(card.color === discardPile.color || card.type === discardPile.type || card.color === 'wild') {
        playerHand.splice(i, 1);
        discardPile = card;
        
        if(card.type === 'Wild') {
            document.getElementById('color-picker').style.display = 'flex';
        } else {
            completeMove();
        }
    }
}

function selectWildColor(c) {
    discardPile.color = c;
    document.getElementById('color-picker').style.display = 'none';
    completeMove();
}

function drawCard() {
    if(!isPlayerTurn) return;
    playerHand.push(generateCard());
    completeMove();
}

function completeMove() {
    isPlayerTurn = false;
    updateStatus("انتظر دور الخصم...");
    syncData();
    render();
    checkWin();
}

function syncData() {
    conn.send({ type: 'SYNC', discard: discardPile, count: playerHand.length });
}

function setupGameListener() {
    conn.on('data', (data) => {
        if(data.type === 'SYNC') {
            discardPile = data.discard;
            document.getElementById('opp-count').innerText = data.count;
            isPlayerTurn = true;
            updateStatus("دورك الآن!");
            render();
        }
    });
}

function updateStatus(m) { document.getElementById('status-bar').innerText = m; }

function checkWin() {
    if(playerHand.length === 0) { alert("ألف مبروك يا عمي! فزت باللعبة!"); location.reload(); }
}