# south-eugene-high-school-net-canvas-login-portal
south eugene high school net canvas login portal
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Arcade Hub - 200+ HTML5 Games</title>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --card-hover: #334155;
      --accent: #38bdf8;
      --text: #f8fafc;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body { background: var(--bg); color: var(--text); padding: 20px; }
    header { max-width: 1200px; margin: 0 auto 24px; display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; }
    h1 { font-size: 1.8rem; color: var(--accent); }
    .controls { display: flex; gap: 10px; flex-wrap: wrap; }
    input, select {
      background: var(--card); border: 1px solid #334155; color: var(--text);
      padding: 10px 14px; border-radius: 8px; font-size: 1rem; outline: none;
    }
    input:focus, select:focus { border-color: var(--accent); }
    .grid {
      max-width: 1200px; margin: 0 auto;
      display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 18px;
    }
    .card {
      background: var(--card); border-radius: 12px; overflow: hidden; text-decoration: none;
      color: inherit; transition: transform 0.15s, background 0.15s; display: flex; flex-direction: column;
    }
    .card:hover { transform: translateY(-4px); background: var(--card-hover); }
    .thumb {
      width: 100%; height: 130px; background: #020617; object-fit: cover;
      display: flex; align-items: center; justify-content: center; color: var(--muted); font-size: 0.9rem;
    }
    .info { padding: 12px; }
    .title { font-weight: 600; font-size: 1.05rem; margin-bottom: 4px; }
    .tag { font-size: 0.75rem; color: var(--accent); text-transform: uppercase; letter-spacing: 0.05em; }
  </style>
</head>
<body>

  <header>
    <div>
      <h1>Arcade Hub</h1>
      <p style="color: var(--muted); font-size: 0.9rem;" id="count"></p>
    </div>
    <div class="controls">
      <input type="text" id="search" placeholder="Search games..." />
      <select id="category">
        <option value="all">All Categories</option>
        <option value="Action">Action</option>
        <option value="Puzzle">Puzzle</option>
        <option value="Racing">Racing</option>
        <option value="Arcade">Arcade</option>
      </select>
    </div>
  </header>

  <main class="grid" id="grid"></main>

  <script>
    // ADD YOUR 200+ GAMES HERE
    // folder = exact subfolder name inside /games/ (e.g., games/slope/index.html -> folder: "slope")
    const games = [
      { title: "Space Shooter", folder: "space-shooter", category: "Action", thumb: "" },
      { title: "Block Puzzle", folder: "block-puzzle", category: "Puzzle", thumb: "" },
      { title: "Drift Racer", folder: "drift-racer", category: "Racing", thumb: "" }
    ];

    const grid = document.getElementById("grid");
    const searchInput = document.getElementById("search");
    const categorySelect = document.getElementById("category");
    const countLabel = document.getElementById("count");

    function render() {
      const q = searchInput.value.toLowerCase();
      const cat = categorySelect.value;

      const filtered = games.filter(g =>
        g.title.toLowerCase().includes(q) && (cat === "all" || g.category === cat)
      );

      countLabel.textContent = `Showing ${filtered.length} of ${games.length} games`;

      grid.innerHTML = filtered.map(g => `
        <a class="card" href="play.html?game=${encodeURIComponent(g.folder)}&title=${encodeURIComponent(g.title)}">
          ${g.thumb
            ? `<img class="thumb" src="${g.thumb}" alt="${g.title}" loading="lazy" />`
            : `<div class="thumb">${g.title}</div>`
          }
          <div class="info">
            <div class="title">${g.title}</div>
            <div class="tag">${g.category}</div>
          </div>
        </a>
      `).join("");
    }

    searchInput.addEventListener("input", render);
    categorySelect.addEventListener("change", render);
    render();
  </script>
</body>
</html>
