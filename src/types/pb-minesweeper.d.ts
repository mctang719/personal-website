declare module "pb-minesweeper" {
  import React from "react";
  interface MinesweeperProps {
    gridSize?: [number, number];
    mines?: number;
  }
  const Minesweeper: React.FC<MinesweeperProps>;
  export default Minesweeper;
}
