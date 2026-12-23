// Plot positions on the board art, in percent of the image. Measured on a 2212x1659 render.
const IMG_W = 2212;
const IMG_H = 1659;
const COL_PITCH = 120;
const ROW_PITCH = 118;
const PLOT_PX = 104;

/** Centre x of map column 0 for each block (the art's blocks do not share one grid). */
const BLOCK_X0: Readonly<Record<string, number>> = { A: 131, B: 104, C: 110, D: 39, E: 64, F: 66 };
const UPPER_Y0 = 415;
const LOWER_Y0 = 1084;
const LOWER_FIRST_ROW = 6;

export const PLOT_SIZE = { w: (PLOT_PX / IMG_W) * 100, h: (PLOT_PX / IMG_H) * 100 } as const;
export const BOARD_RATIO = 4 / 3;

/** Top-left corner of a plot, percent of the board image. */
export const plotBox = (block: string, row: number, col: number): { left: number; top: number } => {
  const x0 = BLOCK_X0[block] ?? 0;
  const cy = row < LOWER_FIRST_ROW ? UPPER_Y0 + row * ROW_PITCH : LOWER_Y0 + (row - LOWER_FIRST_ROW) * ROW_PITCH;
  const cx = x0 + col * COL_PITCH;
  return { left: ((cx - PLOT_PX / 2) / IMG_W) * 100, top: ((cy - PLOT_PX / 2) / IMG_H) * 100 };
};
