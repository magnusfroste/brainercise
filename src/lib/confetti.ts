import confetti from 'canvas-confetti';

export function triggerLevelUpCelebration() {
  // First burst - center
  confetti({
    particleCount: 100,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#FFD700', '#FFA500', '#FF6347', '#9370DB', '#00CED1'],
  });

  // Second burst - left side
  setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.6 },
      colors: ['#FFD700', '#FFA500', '#FF6347'],
    });
  }, 150);

  // Third burst - right side
  setTimeout(() => {
    confetti({
      particleCount: 50,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.6 },
      colors: ['#9370DB', '#00CED1', '#32CD32'],
    });
  }, 300);

  // Stars burst
  setTimeout(() => {
    confetti({
      particleCount: 30,
      spread: 360,
      ticks: 60,
      gravity: 0.5,
      decay: 0.94,
      startVelocity: 30,
      shapes: ['star'],
      colors: ['#FFD700', '#FFFF00'],
      origin: { y: 0.5 },
    });
  }, 450);
}

export function triggerBadgeEarnedCelebration() {
  confetti({
    particleCount: 60,
    spread: 50,
    origin: { y: 0.7 },
    colors: ['#FFD700', '#C0C0C0', '#CD7F32'],
    shapes: ['circle'],
  });
}
