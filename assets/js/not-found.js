/* Canvas runner mini-game controls and collision loop */
const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    const status = document.getElementById("status");
    const player = { x: 54, y: 126, velocity: 0, grounded: true };
    let obstacle = { x: 570, width: 20, height: 28 };
    let active = false;
    let startTime = 0;
    let previous = 0;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#00f5d4";
      ctx.fillRect(0, 150, canvas.width, 2);
      ctx.fillStyle = "#9ca8ba";
      ctx.fillRect(player.x, player.y, 22, 24);
      ctx.fillStyle = "#ff647c";
      ctx.fillRect(obstacle.x, 150 - obstacle.height, obstacle.width, obstacle.height);
      ctx.fillStyle = "#9ca8ba";
      ctx.font = "12px system-ui";
      ctx.fillText(active ? `${Math.max(0, 10 - (performance.now() - startTime) / 1000).toFixed(1)}s` : "10.0s", 505, 22);
    }

    function jump() {
      if (!active) return;
      if (player.grounded) {
        player.velocity = -330;
        player.grounded = false;
      }
    }

    function tick(now) {
      if (!active) return;
      const delta = Math.min((now - previous) / 1000, .04);
      previous = now;
      player.velocity += 900 * delta;
      player.y += player.velocity * delta;
      if (player.y >= 126) {
        player.y = 126;
        player.velocity = 0;
        player.grounded = true;
      }
      obstacle.x -= 230 * delta;
      if (obstacle.x < -obstacle.width) {
        obstacle.x = canvas.width + Math.random() * 150;
        obstacle.height = 22 + Math.random() * 22;
      }
      const hit = player.x + 22 > obstacle.x && player.x < obstacle.x + obstacle.width && player.y + 24 > 150 - obstacle.height;
      if (hit) {
        active = false;
        status.textContent = "Bonk! Try again, or head back to the library.";
      } else if (now - startTime >= 10000) {
        active = false;
        status.textContent = "You survived the glitch! Victory.";
      }
      draw();
      if (active) requestAnimationFrame(tick);
    }

    document.getElementById("start").addEventListener("click", () => {
      player.y = 126;
      player.velocity = 0;
      player.grounded = true;
      obstacle.x = 570;
      active = true;
      startTime = previous = performance.now();
      status.textContent = "Go! Jump over the glitch sprites.";
      requestAnimationFrame(tick);
    });
    document.addEventListener("keydown", event => {
      if (["Space", "ArrowUp"].includes(event.code)) {
        event.preventDefault();
        jump();
      }
    });
    canvas.addEventListener("pointerdown", jump);
    draw();
