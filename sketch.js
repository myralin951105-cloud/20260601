let monsters = [];
let bullets = [];
let particles = [];
let palette = ["#ffe5ec", "#ffc2d1", "#ffb3c6", "#ff8fab", "#fb6f92"];
let lastSpawnTime = 0;
let lastFireTime = 0;
let score = 0;
let gameDuration = 30000; // 30秒
let startTime;
let gameState = "PLAY"; // PLAY 或 END

function setup() {
  createCanvas(windowWidth, windowHeight);
  resetGame();
}

function resetGame() {
  monsters = [];
  bullets = [];
  particles = [];
  score = 0;
  // 初始產生 40 個物件
  for (let i = 0; i < 40; i++) {
    monsters.push(new Monster());
  }
  lastSpawnTime = millis();
  startTime = millis();
  gameState = "PLAY";
}

function draw() {
  background("#212529");

  if (gameState === "PLAY") {
    let elapsed = millis() - startTime;
    let remaining = max(0, ceil((gameDuration - elapsed) / 1000));

    // 每隔 0.4 秒產生一個新物件
    if (millis() - lastSpawnTime > 400) {
      monsters.push(new Monster());
      lastSpawnTime = millis();
    }

    // 自動射擊邏輯：每 0.2 秒發射一顆子彈
    if (millis() - lastFireTime > 200) {
      let arrowX = width / 2;
      let arrowY = height - 50;
      bullets.push(new Bullet(arrowX, arrowY, mouseX, mouseY));
      lastFireTime = millis();
    }

    for (let m of monsters) {
      m.update();
      m.display();
    }

    // 處理爆破粒子邏輯
    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].update();
      particles[i].display();
      if (particles[i].isFinished()) {
        particles.splice(i, 1);
      }
    }

    // 繪製箭頭發射器
    drawArrow();

    // 處理子彈邏輯
    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].update();
      bullets[i].display();

      let bulletHit = false;
      for (let j = monsters.length - 1; j >= 0; j--) {
        if (monsters[j].isClicked(bullets[i].x, bullets[i].y)) {
          // 產生爆破特效
          for (let k = 0; k < 15; k++) {
            particles.push(new Particle(monsters[j].x, monsters[j].y, monsters[j].color));
          }
          monsters.splice(j, 1);
          score++;
          bulletHit = true;
          break;
        }
      }

      if (bulletHit || bullets[i].isOffScreen()) {
        bullets.splice(i, 1);
      }
    }

    // 顯示資訊介面
    displayUI(remaining);

    if (remaining <= 0) {
      gameState = "END";
    }
  } else {
    displayResult();
  }
}

function mousePressed() {
  if (gameState === "END") {
    // 點擊畫面重新開始
    resetGame();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

class Monster {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.size = random(40, 80);
    this.color = color(random(palette));
    this.nPoints = floor(random(5, 9)); // 星狀邊角的數量
    this.rotation = random(TWO_PI);
    this.speedX = random(-1, 1);
    this.speedY = random(-1, 1);
  }

  update() {
    // 簡單的漂浮移動
    this.x += this.speedX;
    this.y += this.speedY;

    // 邊界檢查
    if (this.x < 0 || this.x > width) this.speedX *= -1;
    if (this.y < 0 || this.y > height) this.speedY *= -1;
  }

  display() {
    push();
    translate(this.x, this.y);

    let d = dist(mouseX, mouseY, this.x, this.y);
    let isNear = d < 150;

    // 繪製身體
    fill(this.color);
    noStroke();
    beginShape();
    for (let a = 0; a < TWO_PI; a += 0.1) {
      let r = this.size;
      if (!isNear) {
        // 星狀面弧：利用正弦波改變半徑
        let offset = map(sin(a * this.nPoints), -1, 1, -this.size * 0.2, this.size * 0.2);
        r += offset;
      }
      let vx = r * cos(a);
      let vy = r * sin(a);
      vertex(vx, vy);
    }
    endShape(CLOSE);

    // 繪製眼睛
    let eyeOffset = this.size * 0.35;
    let eyeSize = this.size * 0.3;
    this.drawEye(-eyeOffset, -eyeOffset * 0.5, eyeSize);
    this.drawEye(eyeOffset, -eyeOffset * 0.5, eyeSize);

    // 繪製笑嘴
    noFill();
    stroke(0);
    strokeWeight(2);
    arc(0, this.size * 0.2, this.size * 0.6, this.size * 0.4, 0, PI);

    pop();
  }

  drawEye(ox, oy, sz) {
    // 眼白
    fill(255);
    noStroke();
    ellipse(ox, oy, sz, sz);
    // 眼珠 (跟隨滑鼠方向)
    let angle = atan2(mouseY - (this.y + oy), mouseX - (this.x + ox));
    let pupilX = ox + cos(angle) * (sz * 0.2);
    let pupilY = oy + sin(angle) * (sz * 0.2);
    fill(0);
    ellipse(pupilX, pupilY, sz * 0.5, sz * 0.5);
  }

  isClicked(mx, my) {
    let d = dist(mx, my, this.x, this.y);
    return d < this.size;
  }
}

class Bullet {
  constructor(x, y, targetX, targetY) {
    this.x = x;
    this.y = y;
    let angle = atan2(targetY - y, targetX - x);
    this.speed = 12;
    this.vx = cos(angle) * this.speed;
    this.vy = sin(angle) * this.speed;
    this.r = 6;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
  }

  display() {
    fill("#fb6f92");
    noStroke();
    ellipse(this.x, this.y, this.r * 2);
  }

  isOffScreen() {
    return (this.x < 0 || this.x > width || this.y < 0 || this.y > height);
  }
}

function drawArrow() {
  push();
  let centerX = width / 2;
  let centerY = height - 50;
  translate(centerX, centerY);
  let angle = atan2(mouseY - centerY, mouseX - centerX);
  rotate(angle);
  
  fill(255);
  stroke(255, 100);
  strokeWeight(2);
  // 畫出箭頭形狀
  triangle(40, 0, 10, -15, 10, 15);
  rect(-10, -8, 20, 16);
  pop();
}

class Particle {
  constructor(x, y, col) {
    this.x = x;
    this.y = y;
    this.col = col;
    this.vx = random(-4, 4);
    this.vy = random(-4, 4);
    this.alpha = 255;
    this.size = random(2, 6);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 10; // 消失速度
  }

  display() {
    push();
    noStroke();
    let c = color(this.col);
    fill(red(c), green(c), blue(c), this.alpha);
    ellipse(this.x, this.y, this.size);
    pop();
  }

  isFinished() {
    return this.alpha <= 0;
  }
}

function displayUI(time) {
  fill(255);
  noStroke();
  textSize(24);
  textAlign(LEFT, TOP);
  text(`Score: ${score}`, 20, 20);
  textAlign(RIGHT, TOP);
  text(`Time: ${time}s`, width - 20, 20);
}

function displayResult() {
  push();
  fill(0, 0, 0, 150);
  rect(0, 0, width, height);
  
  fill(255);
  textAlign(CENTER, CENTER);
  
  textSize(64);
  text("GAME OVER", width / 2, height / 2 - 50);
  
  textSize(32);
  fill("#fb6f92");
  text(`Final Score: ${score}`, width / 2, height / 2 + 20);
  
  textSize(16);
  fill(200);
  text("Click anywhere to Restart", width / 2, height / 2 + 80);
  pop();
}
