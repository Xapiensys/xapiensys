export function createFilm(
  canvas: HTMLCanvasElement,
  script: [number, string][],
): {
  frame(time: number): void;
  dispose(): void;
};
