import { useEffect, useReducer, useRef } from "react";
import { Icon } from "../components/Icon";

const BOARD_SIZE = 20;
const CANVAS_SIZE = 600;
const INITIAL_SPEED = 145;
const MINIMUM_SPEED = 65;
const SPEED_STEP = 5;
const HIGH_SCORE_KEY = "fanqie-snake-high-score";

type Point = {
  x: number;
  y: number;
};

type Direction = Point;
type GameStatus = "ready" | "running" | "paused" | "over";

interface GameState {
  snake: Point[];
  food: Point;
  direction: Direction;
  queuedDirection: Direction;
  status: GameStatus;
  score: number;
  foodsEaten: number;
  highScore: number;
}

type GameAction =
  | { type: "start" }
  | { type: "turn"; direction: Direction }
  | { type: "tick" }
  | { type: "toggle-pause" }
  | { type: "restart" };

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} satisfies Record<string, Direction>;

function readHighScore(): number {
  try {
    const stored = Number.parseInt(
      window.localStorage.getItem(HIGH_SCORE_KEY) ?? "0",
      10,
    );
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

function placeFood(snake: Point[]): Point {
  const freeCells: Point[] = [];
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) {
        freeCells.push({ x, y });
      }
    }
  }
  return freeCells[Math.floor(Math.random() * freeCells.length)] ?? { x: 0, y: 0 };
}

function createGame(highScore: number, running = false): GameState {
  const snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  return {
    snake,
    food: placeFood(snake),
    direction: DIRECTIONS.right,
    queuedDirection: DIRECTIONS.right,
    status: running ? "running" : "ready",
    score: 0,
    foodsEaten: 0,
    highScore,
  };
}

function isOpposite(first: Direction, second: Direction): boolean {
  return first.x + second.x === 0 && first.y + second.y === 0;
}

function isSameDirection(first: Direction, second: Direction): boolean {
  return first.x === second.x && first.y === second.y;
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start":
      if (state.status === "ready") {
        return { ...state, status: "running" };
      }
      if (state.status === "over") {
        return createGame(state.highScore, true);
      }
      return state;
    case "toggle-pause":
      if (state.status === "running") {
        return { ...state, status: "paused" };
      }
      if (state.status === "paused") {
        return { ...state, status: "running" };
      }
      return state;
    case "restart":
      return createGame(state.highScore);
    case "turn":
      if (
        state.status !== "running" ||
        !isSameDirection(state.direction, state.queuedDirection) ||
        isSameDirection(state.direction, action.direction) ||
        isOpposite(state.direction, action.direction)
      ) {
        return state;
      }
      return { ...state, queuedDirection: action.direction };
    case "tick": {
      if (state.status !== "running") {
        return state;
      }

      const direction = state.queuedDirection;
      const head = {
        x: state.snake[0].x + direction.x,
        y: state.snake[0].y + direction.y,
      };
      const willEat = head.x === state.food.x && head.y === state.food.y;
      const occupiedBody = willEat ? state.snake : state.snake.slice(0, -1);
      const hitWall =
        head.x < 0 ||
        head.x >= BOARD_SIZE ||
        head.y < 0 ||
        head.y >= BOARD_SIZE;
      const hitBody = occupiedBody.some(
        (part) => part.x === head.x && part.y === head.y,
      );

      if (hitWall || hitBody) {
        return {
          ...state,
          direction,
          queuedDirection: direction,
          status: "over",
          highScore: Math.max(state.highScore, state.score),
        };
      }

      const snake = [head, ...state.snake];
      if (!willEat) {
        snake.pop();
      }

      if (!willEat) {
        return {
          ...state,
          snake,
          direction,
          queuedDirection: direction,
        };
      }

      const score = state.score + 10;
      return {
        ...state,
        snake,
        food: placeFood(snake),
        direction,
        queuedDirection: direction,
        score,
        foodsEaten: state.foodsEaten + 1,
        highScore: Math.max(state.highScore, score),
      };
    }
  }
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function drawGame(
  canvas: HTMLCanvasElement,
  snake: Point[],
  food: Point,
  direction: Direction,
) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const cell = CANVAS_SIZE / BOARD_SIZE;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_SIZE * scale;
  canvas.height = CANVAS_SIZE * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  context.fillStyle = "#17181c";
  context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if ((x + y) % 2 === 0) {
        context.fillStyle = "rgba(255, 255, 255, 0.018)";
        context.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  const foodX = food.x * cell + cell / 2;
  const foodY = food.y * cell + cell / 2;
  context.save();
  context.shadowColor = "rgba(244, 119, 67, 0.45)";
  context.shadowBlur = 18;
  context.fillStyle = "#f47743";
  context.beginPath();
  context.arc(foodX, foodY + 1, cell * 0.29, 0, Math.PI * 2);
  context.fill();
  context.restore();
  context.fillStyle = "#ffae8d";
  context.beginPath();
  context.arc(foodX - cell * 0.09, foodY - cell * 0.09, cell * 0.07, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#76a875";
  context.beginPath();
  context.ellipse(
    foodX + cell * 0.04,
    foodY - cell * 0.28,
    cell * 0.14,
    cell * 0.07,
    -0.55,
    0,
    Math.PI * 2,
  );
  context.fill();

  snake.forEach((part, index) => {
    const inset = Math.max(2.5, cell * 0.12);
    const x = part.x * cell + inset;
    const y = part.y * cell + inset;
    const size = cell - inset * 2;
    context.fillStyle =
      index === 0
        ? "#ff976e"
        : index % 2 === 0
          ? "#dc6737"
          : "#ea7544";
    roundedRect(context, x, y, size, size, cell * 0.22);
    context.fill();

    if (index === 0) {
      const centerX = x + size / 2;
      const centerY = y + size / 2;
      const eyeOffset = size * 0.19;
      const forwardOffset = size * 0.16;
      const sideX = direction.y !== 0 ? eyeOffset : 0;
      const sideY = direction.x !== 0 ? eyeOffset : 0;
      const forwardX = direction.x * forwardOffset;
      const forwardY = direction.y * forwardOffset;
      context.fillStyle = "#17181c";
      context.beginPath();
      context.arc(centerX + forwardX + sideX, centerY + forwardY + sideY, size * 0.065, 0, Math.PI * 2);
      context.arc(centerX + forwardX - sideX, centerY + forwardY - sideY, size * 0.065, 0, Math.PI * 2);
      context.fill();
    }
  });
}

function statusText(status: GameStatus): string {
  switch (status) {
    case "ready":
      return "准备开始";
    case "running":
      return "游戏进行中";
    case "paused":
      return "已暂停";
    case "over":
      return "本局结束";
  }
}

export function SnakeGamePage() {
  const [state, dispatch] = useReducer(
    gameReducer,
    undefined,
    () => createGame(readHighScore()),
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speed = Math.max(
    MINIMUM_SPEED,
    INITIAL_SPEED - state.foodsEaten * SPEED_STEP,
  );
  const level = Math.floor(state.foodsEaten / 5) + 1;

  useEffect(() => {
    if (state.status !== "running") {
      return;
    }
    const timer = window.setInterval(
      () => dispatch({ type: "tick" }),
      speed,
    );
    return () => window.clearInterval(timer);
  }, [speed, state.status]);

  useEffect(() => {
    if (canvasRef.current) {
      drawGame(
        canvasRef.current,
        state.snake,
        state.food,
        state.direction,
      );
    }
  }, [state.direction, state.food, state.snake]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HIGH_SCORE_KEY, String(state.highScore));
    } catch {
      // The game still works if local storage is unavailable.
    }
  }, [state.highScore]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const direction =
        key === "arrowup" || key === "w"
          ? DIRECTIONS.up
          : key === "arrowdown" || key === "s"
            ? DIRECTIONS.down
            : key === "arrowleft" || key === "a"
              ? DIRECTIONS.left
              : key === "arrowright" || key === "d"
                ? DIRECTIONS.right
                : null;

      if (direction) {
        event.preventDefault();
        dispatch({ type: "turn", direction });
        return;
      }
      if (key === " " || key === "p") {
        event.preventDefault();
        dispatch({ type: "toggle-pause" });
        return;
      }
      if (key === "enter" && (state.status === "ready" || state.status === "over")) {
        event.preventDefault();
        dispatch({ type: "start" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.status]);

  const overlay =
    state.status === "ready"
      ? {
          title: "准备好了吗？",
          copy: "吃下番茄，让蛇变成更长。撞到墙或自己时，本局结束。",
        }
      : state.status === "paused"
        ? {
            title: "暂停一下",
            copy: "按空格键或下方按钮继续游戏。",
          }
        : state.status === "over"
          ? {
              title: "这一局结束啦",
              copy: `本局得分 ${state.score}，再试一次刷新纪录。`,
            }
          : null;

  return (
    <div className="page snake-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">小游戏 · 放松一下</p>
          <h1>记完一笔，来吃颗番茄。</h1>
        </div>
      </div>

      <div className="snake-layout">
        <section className="panel snake-stage-card">
          <div className="snake-stage-heading">
            <div className="snake-status">
              <span
                className={`snake-status-dot snake-status-dot--${state.status}`}
              />
              <div>
                <span>游戏状态</span>
                <strong>{statusText(state.status)}</strong>
              </div>
            </div>
            <div className="snake-live-scores">
              <div>
                <span>本局</span>
                <strong>{state.score}</strong>
              </div>
              <div>
                <span>最高</span>
                <strong>{state.highScore}</strong>
              </div>
            </div>
          </div>

          <div className="snake-board-shell">
            <canvas
              ref={canvasRef}
              className="snake-board"
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              aria-label="贪吃蛇游戏区域"
            />
            {overlay && (
              <div className={`snake-overlay snake-overlay--${state.status}`}>
                <span className="snake-overlay-mark">
                  <Icon name={state.status === "over" ? "gamepad" : "play"} size={22} />
                </span>
                <h2>{overlay.title}</h2>
                <p>{overlay.copy}</p>
                {state.status === "ready" || state.status === "over" ? (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => dispatch({ type: "start" })}
                  >
                    <Icon name="play" size={17} />
                    {state.status === "over" ? "再来一局" : "开始游戏"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => dispatch({ type: "toggle-pause" })}
                  >
                    继续游戏
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="snake-actions">
            {state.status === "running" || state.status === "paused" ? (
              <button
                type="button"
                className="button button--primary"
                onClick={() => dispatch({ type: "toggle-pause" })}
              >
                {state.status === "running" ? "暂停" : "继续"}
              </button>
            ) : (
              <button
                type="button"
                className="button button--primary"
                onClick={() => dispatch({ type: "start" })}
              >
                <Icon name="play" size={17} />
                {state.status === "over" ? "再来一局" : "开始游戏"}
              </button>
            )}
            <button
              type="button"
              className="button button--soft"
              onClick={() => dispatch({ type: "restart" })}
              disabled={state.status === "ready"}
            >
              重新开始
            </button>
          </div>
        </section>

        <aside className="snake-side-column">
          <section className="panel snake-info-card">
            <div className="snake-info-heading">
              <span>
                <Icon name="gamepad" size={21} />
              </span>
              <div>
                <p className="eyebrow">本局信息</p>
                <h2>灵活一点，再长一点。</h2>
              </div>
            </div>
            <div className="snake-stat-grid">
              <div>
                <span>速度等级</span>
                <strong>{level}</strong>
              </div>
              <div>
                <span>蛇身长度</span>
                <strong>{state.snake.length}</strong>
              </div>
              <div>
                <span>吃掉番茄</span>
                <strong>{state.foodsEaten}</strong>
              </div>
              <div>
                <span>下个等级</span>
                <strong>{5 - (state.foodsEaten % 5)} 颗</strong>
              </div>
            </div>
          </section>

          <section className="panel snake-help-card">
            <h2>操作方式</h2>
            <div className="snake-shortcuts">
              <div>
                <span>移动</span>
                <p>
                  <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd>
                  或 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>
                </p>
              </div>
              <div>
                <span>暂停</span>
                <p><kbd>空格</kbd> 或 <kbd>P</kbd></p>
              </div>
            </div>
            <div className="snake-dpad" aria-label="方向控制按钮">
              <button type="button" className="snake-dpad-up" onClick={() => dispatch({ type: "turn", direction: DIRECTIONS.up })}>↑</button>
              <button type="button" className="snake-dpad-left" onClick={() => dispatch({ type: "turn", direction: DIRECTIONS.left })}>←</button>
              <button type="button" className="snake-dpad-down" onClick={() => dispatch({ type: "turn", direction: DIRECTIONS.down })}>↓</button>
              <button type="button" className="snake-dpad-right" onClick={() => dispatch({ type: "turn", direction: DIRECTIONS.right })}>→</button>
            </div>
          </section>

          <div className="snake-privacy-note">
            <Icon name="shield" size={17} />
            <span>小游戏不读取或修改账本；只有最高分保存在本机。</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
