export type Screen = 'title' | 'options' | 'game' | 'ending';

export interface Controls {
  up: string;
  down: string;
  left: string;
  right: string;
  action: string;
  jump: string;
}

export const defaultControls: Controls = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  action: 'Z',
  jump: 'X',
};
