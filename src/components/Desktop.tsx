"use client";

import React, { useState, useRef } from "react";
import styled, { createGlobalStyle, ThemeProvider } from "styled-components";
import {
  styleReset,
  MenuList,
  MenuListItem,
  Separator,
  Window,
  WindowContent,
} from "react95";
import { HtmlPage, Folder, FolderOpen, Logo, Winmine1 } from "@react95/icons";
import original from "react95/dist/themes/original";
import MinesweeperGame from "./Minesweeper";

const GlobalStyles = createGlobalStyle`
  ${styleReset}
  *, *::before, *::after {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
  }
`;

const DesktopWrapper = styled.div`
  width: 100vw;
  height: 100vh;
  background-color: #008080;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const DesktopArea = styled.div`
  flex: 1;
  position: relative;
`;

const DesktopIcon = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px;
  width: 72px;
  cursor: pointer;
  user-select: none;
  color: white;
  text-shadow: 1px 1px 1px black;

  &:hover {
    background: rgba(255, 255, 255, 0.15);
  }

  span {
    font-size: 11px;
    text-align: center;
    line-height: 1.2;
    word-break: break-word;
  }
`;

const Taskbar = styled.div`
  height: 40px;
  display: flex;
  align-items: stretch;
  border-top: 2px solid ${({ theme }) => theme.borderLight};
  background: ${({ theme }) => theme.material};
  flex-shrink: 0;
  padding: 2px 4px;
  gap: 4px;
`;

const StartMenuWrapper = styled.div`
  position: absolute;
  bottom: 44px;
  left: 4px;
  z-index: 9999;
  width: fit-content;
`;

const ClockPanel = styled.div`
  margin-left: auto;
  border: inset 2px;
  border-color: ${({ theme }) => theme.borderDark}
    ${({ theme }) => theme.borderLight} ${({ theme }) => theme.borderLight}
    ${({ theme }) => theme.borderDark};
  padding: 0 8px;
  display: flex;
  align-items: center;
  font-size: 12px;
  min-width: 72px;
  justify-content: center;
`;

// Replaces react95's WindowHeader — uses $active (transient) to avoid DOM boolean warning
const TitleBar = styled.div<{ $active?: boolean }>`
  height: 33px;
  display: flex;
  align-items: center;
  padding-left: 0.25rem;
  padding-right: 3px;
  font-weight: bold;
  border: 2px solid ${({ theme }) => theme.material};
  background: ${({ $active, theme }) =>
    $active === false
      ? theme.headerNotActiveBackground
      : theme.headerBackground};
  color: ${({ $active, theme }) =>
    $active === false ? theme.headerNotActiveText : theme.headerText};
`;

const Win95Button = styled.button`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: inherit;
  font-size: 12px;
  cursor: default;
  background: ${({ theme }) => theme.material};
  color: ${({ theme }) => theme.materialText};
  border-style: solid;
  border-width: 2px;
  border-top-color: ${({ theme }) => theme.borderLightest};
  border-left-color: ${({ theme }) => theme.borderLightest};
  border-bottom-color: ${({ theme }) => theme.borderDarkest};
  border-right-color: ${({ theme }) => theme.borderDarkest};
  box-shadow: inset -1px -1px ${({ theme }) => theme.borderDark},
    inset 1px 1px ${({ theme }) => theme.borderLight};
  &:active {
    border-top-color: ${({ theme }) => theme.borderDarkest};
    border-left-color: ${({ theme }) => theme.borderDarkest};
    border-bottom-color: ${({ theme }) => theme.borderLightest};
    border-right-color: ${({ theme }) => theme.borderLightest};
    box-shadow: inset 1px 1px ${({ theme }) => theme.borderDark},
      inset -1px -1px ${({ theme }) => theme.borderLight};
  }
`;

const StartButton = styled(Win95Button)<{ $active: boolean }>`
  gap: 6px;
  padding: 0 8px;
  min-width: 90px;
  height: 100%;
  font-weight: bold;
  border-top-color: ${({ $active, theme }) =>
    $active ? theme.borderDarkest : theme.borderLightest};
  border-left-color: ${({ $active, theme }) =>
    $active ? theme.borderDarkest : theme.borderLightest};
  border-bottom-color: ${({ $active, theme }) =>
    $active ? theme.borderLightest : theme.borderDarkest};
  border-right-color: ${({ $active, theme }) =>
    $active ? theme.borderLightest : theme.borderDarkest};
  box-shadow: ${({ $active, theme }) =>
    $active
      ? `inset 1px 1px ${theme.borderDark}, inset -1px -1px ${theme.borderLight}`
      : `inset -1px -1px ${theme.borderDark}, inset 1px 1px ${theme.borderLight}`};
  padding-top: ${({ $active }) => ($active ? "2px" : "0")};
  padding-left: ${({ $active }) => ($active ? "10px" : "8px")};
`;

const DraggableWindow = styled(Window)<{ $x: number; $y: number }>`
  position: absolute;
  left: ${({ $x }) => $x}px;
  top: ${({ $y }) => $y}px;
  z-index: 100;
`;

// Shared drag logic
function useDraggable(initial: { x: number; y: number }) {
  const [pos, setPos] = useState(initial);
  const dragStart = useRef<{
    mx: number;
    my: number;
    wx: number;
    wy: number;
  } | null>(null);

  function onHeaderMouseDown(e: React.MouseEvent) {
    dragStart.current = { mx: e.clientX, my: e.clientY, wx: pos.x, wy: pos.y };

    function onMouseMove(e: MouseEvent) {
      if (!dragStart.current) return;
      setPos({
        x: dragStart.current.wx + e.clientX - dragStart.current.mx,
        y: dragStart.current.wy + e.clientY - dragStart.current.my,
      });
    }

    function onMouseUp() {
      dragStart.current = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  return { pos, onHeaderMouseDown };
}

function TaskbarClock() {
  const [time, setTime] = React.useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );

  React.useEffect(() => {
    const id = setInterval(() => {
      setTime(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <ClockPanel>{time}</ClockPanel>;
}

function ProjectsWindow({ onClose }: { onClose: () => void }) {
  const { pos, onHeaderMouseDown } = useDraggable({ x: 80, y: 60 });
  const [size, setSize] = useState({ width: 400, height: 300 });
  const resizeStart = useRef<{
    mx: number;
    my: number;
    w: number;
    h: number;
  } | null>(null);
  const resizeHandleRef = useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const handle = resizeHandleRef.current;
    if (!handle) return;

    function onMouseDown(e: MouseEvent) {
      e.preventDefault();
      resizeStart.current = {
        mx: e.clientX,
        my: e.clientY,
        w: size.width,
        h: size.height,
      };

      function onMouseMove(e: MouseEvent) {
        if (!resizeStart.current) return;
        setSize({
          width: Math.max(
            200,
            resizeStart.current.w + e.clientX - resizeStart.current.mx
          ),
          height: Math.max(
            150,
            resizeStart.current.h + e.clientY - resizeStart.current.my
          ),
        });
      }

      function onMouseUp() {
        resizeStart.current = null;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      }

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    }

    handle.addEventListener("mousedown", onMouseDown);
    return () => handle.removeEventListener("mousedown", onMouseDown);
  }, [size.width, size.height]);

  return (
    <DraggableWindow
      $x={pos.x}
      $y={pos.y}
      resizable
      resizeRef={resizeHandleRef}
      style={{ width: size.width, height: size.height }}
    >
      <TitleBar
        $active
        style={{ gap: 4, cursor: "grab" }}
        onMouseDown={onHeaderMouseDown}
      >
        <FolderOpen
          variant="16x16_4"
          style={{ width: 16, height: 16, flexShrink: 0 }}
        />
        <span style={{ flex: 1 }}>Projects</span>
        <Win95Button
          onClick={onClose}
          style={{ marginLeft: "auto", width: 22, height: 22 }}
        >
          ✕
        </Win95Button>
      </TitleBar>
      <WindowContent
        style={{
          height: "calc(100% - 35px)",
          overflow: "auto",
          background: "white",
        }}
      >
        <div
          onDoubleClick={() =>
            window.open("https://www.kplanting.com", "_blank")
          }
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 4,
            padding: 8,
            width: 80,
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          <HtmlPage variant="16x16_8" style={{ width: 32, height: 32 }} />
          <span style={{ fontSize: 12, textAlign: "center" }}>
            K-Planting Website
          </span>
        </div>
      </WindowContent>
    </DraggableWindow>
  );
}

function MinesweeperWindow({ onClose }: { onClose: () => void }) {
  const { pos, onHeaderMouseDown } = useDraggable({ x: 120, y: 40 });
  const [gameKey] = useState(0);

  return (
    <DraggableWindow $x={pos.x} $y={pos.y}>
      <TitleBar
        $active
        style={{ gap: 4, cursor: "grab" }}
        onMouseDown={onHeaderMouseDown}
      >
        <Winmine1
          variant="16x16_4"
          style={{ width: 16, height: 16, flexShrink: 0 }}
        />
        <span style={{ flex: 1 }}>Minesweeper</span>
        <Win95Button
          onClick={onClose}
          style={{ marginLeft: "auto", width: 22, height: 22 }}
        >
          ✕
        </Win95Button>
      </TitleBar>
      <WindowContent style={{ padding: 0 }}>
        <MinesweeperGame key={gameKey} />
      </WindowContent>
    </DraggableWindow>
  );
}

function StartMenu({
  onClose,
  onOpenProjects,
  onOpenMinesweeper,
}: {
  onClose: () => void;
  onOpenProjects: () => void;
  onOpenMinesweeper: () => void;
}) {
  return (
    <StartMenuWrapper onClick={(e) => e.stopPropagation()}>
      <MenuList style={{ boxShadow: "4px 4px 8px rgba(0, 0, 0, 0.4)" }}>
        <MenuListItem style={{ fontWeight: "bold" }}>
          Mingchen Tang
        </MenuListItem>
        <Separator />
        <MenuListItem
          onClick={() => {
            onOpenProjects();
            onClose();
          }}
        >
          <Folder
            variant="16x16_4"
            style={{ width: 16, height: 16, marginRight: 8, flexShrink: 0 }}
          />
          Projects
        </MenuListItem>
        <MenuListItem
          onClick={() => {
            onOpenMinesweeper();
            onClose();
          }}
        >
          <Winmine1
            variant="16x16_4"
            style={{ width: 16, height: 16, marginRight: 8, flexShrink: 0 }}
          />
          Minesweeper
        </MenuListItem>
      </MenuList>
    </StartMenuWrapper>
  );
}

export default function Desktop() {
  const [startOpen, setStartOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [minesweeperOpen, setMinesweeperOpen] = useState(false);

  return (
    <ThemeProvider theme={original}>
      <GlobalStyles />
      <DesktopWrapper onClick={() => setStartOpen(false)}>
        <DesktopArea>
          {/* Desktop icons */}
          <div
            style={{
              position: "absolute",
              top: 16,
              left: 16,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <DesktopIcon onDoubleClick={() => setProjectsOpen(true)}>
              <Folder variant="32x32_4" style={{ width: 32, height: 32 }} />
              <span>Projects</span>
            </DesktopIcon>
            <DesktopIcon onDoubleClick={() => setMinesweeperOpen(true)}>
              <Winmine1 variant="32x32_4" style={{ width: 32, height: 32 }} />
              <span>Minesweeper</span>
            </DesktopIcon>
          </div>

          {projectsOpen && (
            <ProjectsWindow onClose={() => setProjectsOpen(false)} />
          )}
          {minesweeperOpen && (
            <MinesweeperWindow onClose={() => setMinesweeperOpen(false)} />
          )}
        </DesktopArea>

        {startOpen && (
          <StartMenu
            onClose={() => setStartOpen(false)}
            onOpenProjects={() => setProjectsOpen(true)}
            onOpenMinesweeper={() => setMinesweeperOpen(true)}
          />
        )}

        <Taskbar>
          <StartButton
            $active={startOpen}
            onClick={(e) => {
              e.stopPropagation();
              setStartOpen((prev) => !prev);
            }}
          >
            <Logo
              variant="32x32_4"
              style={{ width: 20, height: 20, flexShrink: 0 }}
            />
            Start
          </StartButton>
          <TaskbarClock />
        </Taskbar>
      </DesktopWrapper>
    </ThemeProvider>
  );
}
