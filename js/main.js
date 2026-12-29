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
    const victoryOverlay = document.getElementById("victory-overlay");
    const loseOverlay = document.getElementById("lose-overlay");
    const btnBackL1 = document.getElementById("btn-back-l1");
    const btnRetryL2 = document.getElementById("btn-retry-l2");
    const victoryTitle = document.getElementById("victory-title");
    const victoryMessage = document.getElementById("victory-message");
    const statTime = document.getElementById("stat-time");
    const statTargets = document.getElementById("stat-targets");
    const statScore = document.getElementById("stat-score");
    const btnReplay = document.getElementById("btn-replay");
    const btnNextLevel = document.getElementById("btn-next-level");
    const fpsCounter = document.getElementById("fps-counter");
    const stateLabel = document.getElementById("state-label");
    const levelTitle = document.getElementById("level-title");
    const levelDescription = document.getElementById("level-description");
    const hudTargets = document.getElementById("hud-targets");
    const hudScore = document.getElementById("hud-score");
    const hudTimer = document.getElementById("hud-timer");

    const logicalWidth = 960;
    const logicalHeight = 540;

    // Register the two playable level scaffolds
    const levels = [
      new ns.Level1(logicalWidth, logicalHeight),
      new ns.Level2(logicalWidth, logicalHeight),
    ];

    const game = new ns.Game(canvas, stage, levels, {
      onLevelChange(index, info) {
        victoryOverlay.classList.add("hidden");
        loseOverlay.classList.add("hidden");
        btnLevel1.classList.toggle("active", index === 0);
        btnLevel2.classList.toggle("active", index === 1);
        levelTitle.textContent = info.title;
        levelDescription.textContent = info.description;
      },
      onReset() {
        victoryOverlay.classList.add("hidden");
        loseOverlay.classList.add("hidden");
      },
      onLevelFail() {
        if (ns.sound) ns.sound.lose();
        loseOverlay.classList.remove("hidden");
      },
      onLevelComplete(index, summary) {
        if (ns.sound) ns.sound.win();
        victoryTitle.textContent = summary.title || `Level ${index + 1} Complete!`;
        victoryMessage.textContent = summary.message || "Great job mastering these physics concepts!";
        statTime.textContent = `${summary.time.toFixed(1)}s`;
        statTargets.textContent = `${summary.matched} / ${summary.total}`;
        statScore.textContent = `${summary.score}`;
        victoryOverlay.classList.remove("hidden");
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
      onHudUpdate(index, level) {
        const matched = level.hits || 0;
        const total = (level.targets && level.targets.length) || 0;
        hudTargets.textContent = `Targets: ${matched}/${total}`;

        if (index === 1 && level.timeRemaining !== undefined) {
          const secs = Math.ceil(level.timeRemaining);
          hudTimer.textContent = `⏱ ${String(secs).padStart(2, "0")}s`;
          const liveScore = matched * 300 + Math.round(level.timeRemaining * 15);
          hudScore.textContent = `Score: ${liveScore}`;
        } else {
          const secs = Math.floor(level.elapsedTime || 0);
          hudTimer.textContent = `${String(secs).padStart(2, "0")}s`;
          const liveScore = matched * 200;
          hudScore.textContent = `Score: ${liveScore}`;
        }
      },
    });

    // Wire UI buttons with tactile sound feedback
    const withClick = (fn) => () => {
      if (ns.sound) ns.sound.click();
      fn();
    };
    btnLevel1.addEventListener("click", withClick(() => game.loadLevel(0)));
    btnLevel2.addEventListener("click", withClick(() => game.loadLevel(1)));
    btnPause.addEventListener("click", withClick(() => game.togglePause()));
    btnResume.addEventListener("click", withClick(() => game.togglePause()));
    btnReset.addEventListener("click", withClick(() => game.resetLevel()));
    btnReplay.addEventListener("click", withClick(() => game.resetLevel()));
    btnNextLevel.addEventListener("click", withClick(() => game.loadLevel(1)));
    btnBackL1.addEventListener("click", withClick(() => game.loadLevel(0)));
    btnRetryL2.addEventListener("click", withClick(() => game.resetLevel()));
    btnGrid.addEventListener("click", withClick(() => game.toggleGrid()));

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
