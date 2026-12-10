import './style.css';
import { GameEngine } from './core/GameEngine';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  const engine = new GameEngine(canvas);

  const onResize = (): void => {
    engine.handleResize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && engine.state === 'playing') {
      engine.togglePause();
    }
  });

  onResize();
  engine.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
