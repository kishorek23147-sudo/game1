(function (ns) {
  function boot() {
    const canvas = document.getElementById("game-canvas");
    const stage = document.getElementById("canvas-stage");

    const btnLevel1 = document.getElementById("btn-level-1");
    const btnLevel2 = document.getElementById("btn-level-2");
    const btnPause = document.getElementById("btn-pause");
    const btnResume = document.getElementById("btn-resume");
    const btnReset = document.getElementById("btn-reset");
    const btnGrid = document.getElementById("btn-grid");

    const pauseOverlay = document.getElementById("pause-overlay");
    const fpsCounter = document.getElementById("fps-counter");
    const stateLabel = document.getElementById("state-label");
    const levelTitle = document.getElementById("level-title");
    const levelDescription = document.getElementById("level-description");

    const logicalWidth = 960;
    const logicalHeight = 540;

    // Register the two playable level scaffolds
    const levels = [
      new ns.Level1(logicalWidth, logicalHeight),
      new ns.Level2(logicalWidth, logicalHeight),
    ];

    const game = new ns.Game(canvas, stage, levels, {
      onLevelChange(index, info) {
        btnLevel1.classList.toggle("active", index === 0);
        btnLevel2.classList.toggle("active", index === 1);
        levelTitle.textContent = info.title;
        levelDescription.textContent = info.description;
      },
      onPauseChange(paused) {
        pauseOverlay.classList.toggle("hidden", !paused);
        btnPause.textContent = paused ? "Resume" : "Pause";
        stateLabel.textContent = paused ? "Paused" : "Running";
      },
      onGridChange(visible) {
        btnGrid.classList.toggle("active", visible);
      },
      onFpsUpdate(fps) {
        fpsCounter.textContent = `${fps} FPS`;
      },
    });

    // Wire UI buttons
    btnLevel1.addEventListener("click", () => game.loadLevel(0));
    btnLevel2.addEventListener("click", () => game.loadLevel(1));
    btnPause.addEventListener("click", () => game.togglePause());
    btnResume.addEventListener("click", () => game.togglePause());
    btnReset.addEventListener("click", () => game.resetLevel());
    btnGrid.addEventListener("click", () => game.toggleGrid());

    // Responsive canvas resize
    window.addEventListener("resize", () => game.resize());

    // Start the game loop
    game.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window.PhysicsPlayground);
