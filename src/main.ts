import './style.css';
import { GameLoop } from './engine/GameLoop';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudLayer = document.getElementById('hud-layer');
const modalLayer = document.getElementById('modal-layer');
const bannerLayer = document.getElementById('banner-layer');
const debugLayer = document.getElementById('debug-layer');

if (!canvas || !hudLayer || !modalLayer || !bannerLayer || !debugLayer) {
  throw new Error('Required Knightmare Tower DOM mount elements are missing.');
}

const game = new GameLoop(canvas, hudLayer, modalLayer, bannerLayer, debugLayer);
game.start();
