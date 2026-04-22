let gameState = {
    username: "Guest",
    gold: 0,
    level: 1,
    clickDamage: 1,
    autoDamage: 0,
    enemyMaxHp: 10,
    enemyCurrentHp: 10,
    costClick: 10,
    costAuto: 50
};

const enemies = ['👾', '💀', '👹', '🤖', '🐉', '🧛', '👽', '🦂'];

function startGame() {
    const inputName = document.getElementById('username').value.trim();
    if (!inputName) return alert("Введите имя, боец!");

    gameState.username = inputName;
    
    const savedData = localStorage.getItem('neonArena_' + gameState.username);
    if (savedData) {
        gameState = JSON.parse(savedData);
    } else {
        resetGameState();
    }

    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('game-ui').classList.remove('hidden');
    
    updateUI();
    renderLeaderboard();
    
    // Таймеры
    setInterval(autoAttackTick, 1000);
    setInterval(saveGame, 15000); // Автосохранение реже, чтобы не лагало
}

function resetGameState() {
    gameState.gold = 0;
    gameState.level = 1;
    gameState.clickDamage = 1;
    gameState.autoDamage = 0;
    gameState.enemyMaxHp = 10;
    gameState.enemyCurrentHp = 10;
    gameState.costClick = 10;
    gameState.costAuto = 50;
}

function saveGame() {
    localStorage.setItem('neonArena_' + gameState.username, JSON.stringify(gameState));
    updateLeaderboardEntry();
}

function playerAttack(e) {
    dealDamage(gameState.clickDamage);
    
    // Эффект всплывающего урона
    spawnFloatingText(e.clientX, e.clientY, `-${gameState.clickDamage}`, '#fff');
    
    // Анимация тряски врага
    const box = document.getElementById('enemy-box');
    box.style.transform = "scale(0.9) rotate(5deg)";
    setTimeout(() => box.style.transform = "scale(1) rotate(0deg)", 100);
}

function spawnFloatingText(x, y, text, color) {
    const container = document.body;
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.innerText = text;
    el.style.left = (x - 20) + 'px'; // Центрируем относительно курсора
    el.style.top = (y - 40) + 'px';
    el.style.color = color;
    
    container.appendChild(el);
    setTimeout(() => el.remove(), 800);
}

function autoAttackTick() {
    if (gameState.autoDamage > 0) {
        dealDamage(gameState.autoDamage);
        // Визуал авто-атаки (по центру врага)
        const box = document.getElementById('enemy-box');
        const rect = box.getBoundingClientRect();
        spawnFloatingText(rect.left + rect.width/2, rect.top, `-${gameState.autoDamage}`, '#00f2ff');
    }
}

function dealDamage(amount) {
    if (gameState.enemyCurrentHp <= 0) return;

    gameState.enemyCurrentHp -= amount;
    if (gameState.enemyCurrentHp < 0) gameState.enemyCurrentHp = 0;

    updateUI();

    if (gameState.enemyCurrentHp <= 0) {
        enemyDefeated();
    }
}

function enemyDefeated() {
    // Награда растет экспоненциально
    const reward = Math.floor(gameState.enemyMaxHp / 3) + gameState.level;
    gameState.gold += reward;
    
    showNotification(`Победа! +${reward} 💎`);

    gameState.level++;
    
    gameState.enemyMaxHp = Math.floor(gameState.enemyMaxHp * 1.4);
    gameState.enemyCurrentHp = gameState.enemyMaxHp;

    // Смена скина
    const randomEnemy = enemies[Math.floor(Math.random() * enemies.length)];
    document.getElementById('enemy-emoji').innerText = randomEnemy;

    updateUI();
    saveGame();
}

function buyClickUpgrade() {
    if (gameState.gold >= gameState.costClick) {
        gameState.gold -= gameState.costClick;
        gameState.clickDamage += Math.ceil(gameState.clickDamage * 0.2) + 1; // Динамический рост урона
        gameState.costClick = Math.floor(gameState.costClick * 1.6);
        updateUI();
    }
}

function buyAutoUpgrade() {
    if (gameState.gold >= gameState.costAuto) {
        gameState.gold -= gameState.costAuto;
        gameState.autoDamage += Math.ceil(gameState.autoDamage * 0.2) + 1;
        gameState.costAuto = Math.floor(gameState.costAuto * 1.6);
        updateUI();
    }
}

function updateUI() {
    document.getElementById('player-name').innerText = gameState.username;
    document.getElementById('gold-display').innerText = formatNumber(gameState.gold);
    document.getElementById('level-display').innerText = gameState.level;
    document.getElementById('damage-display').innerText = formatNumber(gameState.clickDamage);
    document.getElementById('auto-damage-display').innerText = formatNumber(gameState.autoDamage);

    const hpPercent = (gameState.enemyCurrentHp / gameState.enemyMaxHp) * 100;
    document.getElementById('enemy-hp-bar').style.width = hpPercent + "%";
    document.getElementById('hp-current').innerText = formatNumber(gameState.enemyCurrentHp);
    document.getElementById('hp-max').innerText = formatNumber(gameState.enemyMaxHp);

    document.getElementById('cost-click').innerText = formatNumber(gameState.costClick);
    document.getElementById('cost-auto').innerText = formatNumber(gameState.costAuto);

    const btnClick = document.querySelector('#card-click .btn-buy');
    const btnAuto = document.querySelector('#card-auto .btn-buy');

    btnClick.disabled = gameState.gold < gameState.costClick;
    btnAuto.disabled = gameState.gold < gameState.costAuto;
}

function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num;
}

function showNotification(msg) {
    const area = document.getElementById('notification-area');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = msg;
    area.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
function updateLeaderboardEntry() {
    let leaderboard = JSON.parse(localStorage.getItem('neonArena_leaderboard')) || [];
    let existingUserIndex = leaderboard.findIndex(u => u.name === gameState.username);
    
    const userData = {
        name: gameState.username,
        level: gameState.level,
        score: gameState.clickDamage + gameState.autoDamage + (gameState.level * 10)
    };

    if (existingUserIndex !== -1) {
        if (userData.score > leaderboard[existingUserIndex].score) {
            leaderboard[existingUserIndex] = userData;
        }
    } else {
        leaderboard.push(userData);
    }

    leaderboard.sort((a, b) => b.score - a.score);
    if (leaderboard.length > 5) leaderboard.pop();

    localStorage.setItem('neonArena_leaderboard', JSON.stringify(leaderboard));
    renderLeaderboard();
}

function renderLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    tbody.innerHTML = "";
    
    const leaderboard = JSON.parse(localStorage.getItem('neonArena_leaderboard')) || [];
    leaderboard.forEach((user, index) => {
        tbody.innerHTML += `
            <tr>
                <td style="color: ${index===0?'gold':(index===1?'silver':'#cd7f32')}">#${index+1}</td>
                <td>${user.name}</td>
                <td>${user.level}</td>
                <td>${formatNumber(user.score)}</td>
            </tr>`;
    });
}