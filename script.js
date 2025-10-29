// ตัวแปรเกม
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const pauseScreen = document.getElementById('pauseScreen'); 
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const livesElement = document.getElementById('lives');
const scoreElement = document.getElementById('score');
const timeElement = document.getElementById('time');
const bestScoreElement = document.getElementById('bestScore');
const bestTimeElement = document.getElementById('bestTime');
const finalScoreElement = document.getElementById('finalScore');
const finalTimeElement = document.getElementById('finalTime');
const newRecordMessage = document.getElementById('newRecordMessage');
const resumeButton = document.getElementById('resumeButton'); 

// ⭐⭐⭐ การแก้ไข: ใช้ Audio Constructor และยืนยันนามสกุลไฟล์เป็น .wav ทั้งหมด ⭐⭐⭐
const collectAudio = new Audio('sounds/collect.wav');
const hitAudio = new Audio('sounds/hit.mp4');       // แก้ไขเป็น .wav
const buttonAudio = new Audio('sounds/button.mp3'); // แก้ไขเป็น .wav



// ตัวแปรเกม
let gameActive = false;
let isPaused = false; 
let score = 0;
let lives = 3;
let time = 0;
let gameTime = 0;
let gameInterval;
let obstacles = [];
let packages = [];
let lastObstacleTime = 0;
let lastPackageTime = 0;

let keysPressed = {}; 

// สถิติเก่า
let bestScore = localStorage.getItem('bestScore') || 0;
let bestTime = localStorage.getItem('bestTime') || 0;

//โหลดภาพ
const images = {
    car: new Image(),
    obstacle: new Image(),
    package: new Image()
};
images.car.src = 'images/car.png';
images.obstacle.src = 'images/obstacle.png';
images.package.src = 'images/package.png';

// ตัวแปรสำหรับการเคลื่อนที่ของถนน
let roadY = 0;
let roadSpeed = 5;

// รถ
const car = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 130,
    width: 60,
    height: 120,
    speed: 4, 
    color: '#FF0000',
    hitbox: {
        xOffset: 5,        
        yOffset: 5,        
        widthReduce: 10,   
        heightReduce: 10   
    }
};

bestScoreElement.textContent = bestScore;
bestTimeElement.textContent = bestTime;

// ⭐ ฟังก์ชัน PlaySound ที่ใช้ cloneNode เพื่อความเสถียร
function playSound(audioObject) {
    if (audioObject) {
        // ใช้ cloneNode เพื่อให้เล่นเสียงซ้ำได้ทันที
        const soundInstance = audioObject.cloneNode(true);
        soundInstance.currentTime = 0; 
        
        soundInstance.play().catch(e => {
            // แสดง Error ถ้าเบราว์เซอร์บล็อกการเล่น
            console.error(`ERROR playing audio: ${e.message}. Source: ${audioObject.src}`);
        });
    } else {
        console.error("Audio object is null or undefined.");
    }
}


// ฟังก์ชันวาดรถด้วยรูปภาพ
function drawCar() {
    if (images.car.complete) {
        ctx.drawImage(images.car, car.x, car.y, car.width, car.height);
    } else {
        ctx.fillStyle = car.color;
        ctx.fillRect(car.x, car.y, car.width, car.height);
    }
}
function drawObstacles() {
    obstacles.forEach(obstacle => {
        if (images.obstacle.complete) {
            ctx.drawImage(images.obstacle, obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        } else {
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        }
    });
}
function drawPackages() {
    packages.forEach(package => {
        if (images.package.complete) {
            ctx.drawImage(images.package, package.x, package.y, package.width, package.height);
        } else {
            ctx.fillStyle = '#1E90FF';
            ctx.fillRect(package.x, package.y, package.width, package.height);
        }
    });
}


function createObstacle() {
    const width = 65 + Math.random() * 30;
    const difficultyLevel = Math.floor(time / 10);
    
    obstacles.push({
        x: Math.random() * (canvas.width - width),
        y: -50,
        width: width,
        height: 80,
        speed: 3 + Math.random() * 2 + difficultyLevel * 0.3,
        hitbox: {
            hitboxType: 'circle', 
            r: 35, 
        }
    });
}

function createPackage() {
    const width = 40;
    const difficultyLevel = Math.floor(time / 10);
    
    packages.push({
        x: Math.random() * (canvas.width - width),
        y: -50,
        width: width,
        height: 40,
        speed: 2 + Math.random() * 2 + difficultyLevel * 0.2,
        hitbox: {
            xOffset: 5,
            yOffset: 5,
            widthReduce: 10,
            heightReduce: 10
        }
    });
}

function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].y += obstacles[i].speed;
        
        if (isColliding(car, obstacles[i])) {
            obstacles.splice(i, 1);
            lives--;
            livesElement.textContent = lives;
            
            // ⭐ เรียกใช้ hitAudio (ไฟล์ hit.wav) ⭐
            playSound(hitAudio);
            
            if (lives <= 0) {
                endGame();
            }
            continue;
        }
        
        if (obstacles[i].y > canvas.height) {
            obstacles.splice(i, 1);
        }
    }
}

function updatePackages() {
    for (let i = packages.length - 1; i >= 0; i--) {
        packages[i].y += packages[i].speed;
        
        if (isColliding(car, packages[i])) {
            packages.splice(i, 1);
            score += 10;
            scoreElement.textContent = score;
            
            // ⭐ เรียกใช้ collectAudio (ไฟล์ collect.wav) ⭐
            playSound(collectAudio);
            
            continue;
        }
        
        if (packages[i].y > canvas.height) {
            packages.splice(i, 1);
        }
    }
}

function isColliding(rect1, rect2) {
    const rect1Hitbox = {
        x: rect1.x + (rect1.hitbox?.xOffset || 0),
        y: rect1.y + (rect1.hitbox?.yOffset || 0),
        width: rect1.width - (rect1.hitbox?.widthReduce || 0),
        height: rect1.height - (rect1.hitbox?.heightReduce || 0)
    };

    if (rect2.hitbox && rect2.hitbox.hitboxType === 'circle') {
        const r = rect2.hitbox.r;
        const cx = rect2.x + (rect2.width / 2);
        const cy = rect2.y + (rect2.height / 2);

        const closestX = Math.max(rect1Hitbox.x, Math.min(cx, rect1Hitbox.x + rect1Hitbox.width));
        const closestY = Math.max(rect1Hitbox.y, Math.min(cy, rect1Hitbox.y + rect1Hitbox.height));

        const distanceX = cx - closestX;
        const distanceY = cy - closestY;

        return (distanceX * distanceX + distanceY * distanceY) < (r * r);

    } else {
        const rect2Hitbox = {
            x: rect2.x + (rect2.hitbox?.xOffset || 0),
            y: rect2.y + (rect2.hitbox?.yOffset || 0),
            width: rect2.width - (rect2.hitbox?.widthReduce || 0),
            height: rect2.height - (rect2.hitbox?.heightReduce || 0)
        };
        
        return rect1Hitbox.x < rect2Hitbox.x + rect2Hitbox.width &&
               rect1Hitbox.x + rect1Hitbox.width > rect2Hitbox.x &&
               rect1Hitbox.y < rect2Hitbox.y + rect2Hitbox.height &&
               rect1Hitbox.y + rect2Hitbox.height > rect2Hitbox.y;
    }
}

function drawCloud(x, y, size) {
    // ฟังก์ชันนี้ว่างไว้เพราะยังไม่ได้ใช้
}

function drawMovingBackground() {
    // ฟังก์ชันนี้ว่างไว้เพราะยังไม่ได้ใช้
}

function drawRoadMarks() {
    ctx.fillStyle = '#555';
    
    for (let i = 0; i < canvas.height; i += 60) {
        ctx.fillRect(30, (i + roadY * 1.5) % canvas.height, 5, 15);
    }
    
    for (let i = 0; i < canvas.height; i += 60) {
        ctx.fillRect(canvas.width - 35, (i + roadY * 1.5) % canvas.height, 5, 15);
    }
}

function drawRoad() {
    ctx.fillStyle = '#696969';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#FFFFFF';
    roadY += roadSpeed;
    if (roadY >= 40) roadY = 0;
    
    for (let i = -40; i < canvas.height; i += 40) {
        ctx.fillRect(canvas.width / 2 - 5, i + roadY, 10, 20);
    }
    
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(0, 0, 10, canvas.height);
    ctx.fillRect(canvas.width - 10, 0, 10, canvas.height);
    
    drawRoadMarks();
}

function updateGameDifficulty() {
    const difficultyLevel = Math.floor(time / 10); 
    roadSpeed = 2 + difficultyLevel * 0.5;
    
    obstacles.forEach(obstacle => {
        obstacle.speed = 3 + Math.random() * 2 + difficultyLevel * 0.3;
    });
    
    packages.forEach(package => {
        package.speed = 2 + Math.random() * 2 + difficultyLevel * 0.2;
    });
}

function togglePause() {
    if (!gameActive) return;

    isPaused = !isPaused;
    
    // ⭐ เรียกใช้ buttonAudio (ไฟล์ button.wav) ⭐
    playSound(buttonAudio);

    if (isPaused) {
        pauseScreen.classList.remove('hidden');
    } else {
        pauseScreen.classList.add('hidden');
    }
}


// ฟังก์ชันลูปเกมหลัก
function gameLoop() {
    if (!gameActive || isPaused) {
        return; 
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (keysPressed['ArrowLeft'] && car.x > 10) {
        car.x -= car.speed;
    }
    if (keysPressed['ArrowRight'] && car.x < canvas.width - car.width - 10) {
        car.x += car.speed;
    }

    gameTime += 16;
    time = Math.floor(gameTime / 1000);
    timeElement.textContent = time;
    updateGameDifficulty();

    drawMovingBackground();
    drawRoad();
    
    drawCar();
    drawObstacles();
    drawPackages();
    updateObstacles();
    updatePackages();
    
    if (gameTime - lastObstacleTime > 1000) { 
        createObstacle();
        lastObstacleTime = gameTime;
    }
    
    if (gameTime - lastPackageTime > 1500) {
        createPackage();
        lastPackageTime = gameTime;
    }
}

// ฟังก์ชันเริ่มเกม
function startGame() {
    gameActive = true;
    isPaused = false; 
    score = 0;
    lives = 3;
    gameTime = 0;
    time = 0;
    roadY = 0;
    roadSpeed = 2;
    obstacles = [];
    packages = [];
    keysPressed = {}; 
    
    livesElement.textContent = lives;
    scoreElement.textContent = score;
    timeElement.textContent = time;
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden'); 

    if (gameInterval) {
        clearInterval(gameInterval);
    }
    gameInterval = setInterval(gameLoop, 16);
    
    lastObstacleTime = gameTime; 
    lastPackageTime = gameTime; 
    
    createObstacle();
    createPackage();
}

// ฟังก์ชันจบเกม
function endGame() {
    gameActive = false;
    clearInterval(gameInterval);
    
    finalScoreElement.textContent = score;
    finalTimeElement.textContent = time;
    
    let isNewRecord = false;
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('bestScore', bestScore);
        isNewRecord = true;
    }
    
    if (time > bestTime) {
        bestTime = time;
        localStorage.setItem('bestTime', bestTime);
        isNewRecord = true;
    }
    
    bestScoreElement.textContent = bestScore;
    bestTimeElement.textContent = bestTime;
    
    if (isNewRecord) {
        newRecordMessage.classList.remove('hidden');
    } else {
        newRecordMessage.classList.add('hidden');
    }
    
    gameOverScreen.classList.remove('hidden');
}

// ⭐⭐ Event Listeners ⭐⭐
document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'escape' && gameActive) {
        togglePause();
        return; 
    }

    if (!gameActive || isPaused) return;

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        keysPressed[e.key] = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        keysPressed[e.key] = false;
    }
});

startButton.addEventListener('click', () => {
    // ⭐ เล่นเสียงปุ่ม ⭐
    playSound(buttonAudio);
    startGame();
});
restartButton.addEventListener('click', () => {
    // ⭐ เล่นเสียงปุ่ม ⭐
    playSound(buttonAudio);
    startGame();
});
if (resumeButton) {
    resumeButton.addEventListener('click', togglePause);
}