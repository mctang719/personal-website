"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import styled from "styled-components";

const COLS = 30;
const ROWS = 16;
const MINES = 99;

type FlagState = "none" | "flag" | "question";
type GameState = "idle" | "playing" | "won" | "lost";

interface Cell {
  isMine: boolean;
  isRevealed: boolean;
  flagState: FlagState;
  adjacentMines: number;
}

function getNeighbors(idx: number): number[] {
  const row = Math.floor(idx / COLS);
  const col = idx % COLS;
  const result: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) result.push(r * COLS + c);
    }
  }
  return result;
}

function makeEmptyBoard(): Cell[] {
  return Array.from({ length: COLS * ROWS }, () => ({
    isMine: false,
    isRevealed: false,
    flagState: "none" as FlagState,
    adjacentMines: 0,
  }));
}

function placeMines(board: Cell[], safeIdx: number): Cell[] {
  const copy = board.map((c) => ({ ...c }));
  const safe = new Set([safeIdx, ...getNeighbors(safeIdx)]);
  let placed = 0;
  while (placed < MINES) {
    const idx = Math.floor(Math.random() * COLS * ROWS);
    if (!copy[idx].isMine && !safe.has(idx)) {
      copy[idx].isMine = true;
      placed++;
    }
  }
  for (let i = 0; i < copy.length; i++) {
    if (!copy[i].isMine) {
      copy[i].adjacentMines = getNeighbors(i).filter((n) => copy[n].isMine).length;
    }
  }
  return copy;
}

function cascadeReveal(board: Cell[], startIdx: number): Cell[] {
  const copy = board.map((c) => ({ ...c }));
  const queue = [startIdx];
  while (queue.length > 0) {
    const i = queue.shift()!;
    if (copy[i].isRevealed || copy[i].flagState !== "none") continue;
    copy[i].isRevealed = true;
    if (!copy[i].isMine && copy[i].adjacentMines === 0) {
      getNeighbors(i).forEach((n) => {
        if (!copy[n].isRevealed) queue.push(n);
      });
    }
  }
  return copy;
}

function checkWin(board: Cell[]): boolean {
  return board.every((c) => c.isMine || c.isRevealed);
}

function revealAllMines(board: Cell[]): Cell[] {
  return board.map((c) => (c.isMine ? { ...c, isRevealed: true } : c));
}

// ─── Styled components ────────────────────────────────────────────────────────

const Wrapper = styled.div`
  display: inline-block;
  background: #c0c0c0;
  padding: 6px;
  border-top: 3px solid #ffffff;
  border-left: 3px solid #ffffff;
  border-right: 3px solid #808080;
  border-bottom: 3px solid #808080;
  user-select: none;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 6px;
  margin-bottom: 6px;
  border-top: 2px solid #808080;
  border-left: 2px solid #808080;
  border-right: 2px solid #ffffff;
  border-bottom: 2px solid #ffffff;
`;

const LcdDisplay = styled.div`
  background: #000;
  color: #ff0000;
  font-family: "Courier New", monospace;
  font-size: 20px;
  font-weight: bold;
  letter-spacing: 2px;
  padding: 2px 4px;
  min-width: 48px;
  text-align: right;
  border-top: 1px solid #808080;
  border-left: 1px solid #808080;
  border-right: 1px solid #ffffff;
  border-bottom: 1px solid #ffffff;
`;

const SmileyButton = styled.button`
  width: 28px;
  height: 28px;
  font-size: 16px;
  line-height: 1;
  cursor: default;
  background: #c0c0c0;
  border-top: 2px solid #ffffff;
  border-left: 2px solid #ffffff;
  border-right: 2px solid #808080;
  border-bottom: 2px solid #808080;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  &:active {
    border-top: 2px solid #808080;
    border-left: 2px solid #808080;
    border-right: 2px solid #ffffff;
    border-bottom: 2px solid #ffffff;
  }
`;

const Board = styled.div`
  display: grid;
  grid-template-columns: repeat(${COLS}, 16px);
  grid-template-rows: repeat(${ROWS}, 16px);
  border-top: 3px solid #808080;
  border-left: 3px solid #808080;
  border-right: 3px solid #ffffff;
  border-bottom: 3px solid #ffffff;
`;

const NUMBER_COLORS: Record<number, string> = {
  1: "#0000ff",
  2: "#007b00",
  3: "#ff0000",
  4: "#00007b",
  5: "#7b0000",
  6: "#007b7b",
  7: "#000000",
  8: "#7b7b7b",
};

const CellBtn = styled.button<{
  $revealed: boolean;
  $isLossMine?: boolean;
}>`
  width: 16px;
  height: 16px;
  padding: 0;
  margin: 0;
  font-size: 10px;
  font-weight: bold;
  font-family: "Arial", sans-serif;
  line-height: 16px;
  text-align: center;
  cursor: default;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $isLossMine }) => ($isLossMine ? "#ff0000" : "#c0c0c0")};
  border: none;
  outline: none;
  box-shadow: ${({ $revealed }) =>
    $revealed
      ? "inset 1px 1px #808080"
      : "inset -1px -1px #808080, inset 1px 1px #ffffff, inset -2px -2px #c0c0c0, inset 2px 2px #ffffff"};
`;

// ─── Main component ───────────────────────────────────────────────────────────

export default function MinesweeperGame() {
  const [board, setBoard] = useState<Cell[]>(makeEmptyBoard);
  const [gameState, setGameState] = useState<GameState>("idle");
  const [time, setTime] = useState(0);
  const [mouseDown, setMouseDown] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const flagCount = board.filter((c) => c.flagState === "flag").length;
  const displayMines = Math.max(-99, MINES - flagCount);

  // Timer
  useEffect(() => {
    if (gameState === "playing") {
      timerRef.current = setInterval(() => setTime((t) => Math.min(999, t + 1)), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  const newGame = useCallback(() => {
    setBoard(makeEmptyBoard());
    setGameState("idle");
    setTime(0);
  }, []);

  const handleCellClick = useCallback(
    (idx: number) => {
      if (gameState === "won" || gameState === "lost") return;
      const cell = board[idx];
      if (cell.isRevealed || cell.flagState !== "none") return;

      let nextBoard = board;

      if (gameState === "idle") {
        nextBoard = placeMines(board, idx);
        setGameState("playing");
      }

      if (nextBoard[idx].isMine) {
        const lost = revealAllMines(nextBoard);
        setBoard(lost);
        setGameState("lost");
        return;
      }

      const revealed = cascadeReveal(nextBoard, idx);
      setBoard(revealed);
      if (checkWin(revealed)) setGameState("won");
    },
    [board, gameState]
  );

  const handleCellRightClick = useCallback(
    (e: React.MouseEvent, idx: number) => {
      e.preventDefault();
      if (gameState === "won" || gameState === "lost") return;
      const cell = board[idx];
      if (cell.isRevealed) return;

      const cycle: FlagState[] = ["none", "flag", "question"];
      const next = cycle[(cycle.indexOf(cell.flagState) + 1) % cycle.length];
      setBoard((prev) =>
        prev.map((c, i) => (i === idx ? { ...c, flagState: next } : c))
      );
    },
    [board, gameState]
  );

  const handleCellDoubleClick = useCallback(
    (idx: number) => {
      if (gameState !== "playing") return;
      const cell = board[idx];
      if (!cell.isRevealed || cell.adjacentMines === 0) return;

      const neighbors = getNeighbors(idx);
      const adjacentFlags = neighbors.filter((n) => board[n].flagState === "flag").length;
      if (adjacentFlags !== cell.adjacentMines) return;

      // Chord: reveal all non-flagged neighbors
      let nextBoard = board;
      let lost = false;
      for (const n of neighbors) {
        if (!nextBoard[n].isRevealed && nextBoard[n].flagState === "none") {
          if (nextBoard[n].isMine) {
            nextBoard = revealAllMines(nextBoard);
            lost = true;
            break;
          }
          nextBoard = cascadeReveal(nextBoard, n);
        }
      }

      setBoard(nextBoard);
      if (lost) {
        setGameState("lost");
      } else if (checkWin(nextBoard)) {
        setGameState("won");
      }
    },
    [board, gameState]
  );

  function renderCell(cell: Cell, idx: number) {
    const isLossMine = gameState === "lost" && cell.isMine && cell.isRevealed;

    let content: React.ReactNode = null;
    if (cell.isRevealed) {
      if (cell.isMine) {
        content = "💣";
      } else if (cell.adjacentMines > 0) {
        content = (
          <span style={{ color: NUMBER_COLORS[cell.adjacentMines] }}>
            {cell.adjacentMines}
          </span>
        );
      }
    } else if (cell.flagState === "flag") {
      content = "🚩";
    } else if (cell.flagState === "question") {
      content = "?";
    }

    return (
      <CellBtn
        key={idx}
        $revealed={cell.isRevealed}
        $isLossMine={isLossMine}
        onClick={() => handleCellClick(idx)}
        onDoubleClick={() => handleCellDoubleClick(idx)}
        onContextMenu={(e) => handleCellRightClick(e, idx)}
        onMouseDown={() => setMouseDown(true)}
        onMouseUp={() => setMouseDown(false)}
      >
        {content}
      </CellBtn>
    );
  }

  const smiley =
    gameState === "won" ? "😎" : gameState === "lost" ? "😵" : mouseDown ? "😮" : "🙂";

  const lcdFormat = (n: number) =>
    n < 0 ? "-" + String(Math.abs(n)).padStart(2, "0") : String(n).padStart(3, "0");

  return (
    <Wrapper>
      <Header>
        <LcdDisplay>{lcdFormat(displayMines)}</LcdDisplay>
        <SmileyButton onClick={newGame}>{smiley}</SmileyButton>
        <LcdDisplay>{lcdFormat(time)}</LcdDisplay>
      </Header>
      <Board>{board.map((cell, idx) => renderCell(cell, idx))}</Board>
    </Wrapper>
  );
}
