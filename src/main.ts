import './styles/main.css';
import { GameEngine } from './core/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-root') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('Required DOM mount nodes (#game-canvas, #ui-root) are missing.');
}

const engine = new GameEngine(canvas, uiRoot);

window.addEventListener('beforeunload', () => {
  engine.dispose();
});
