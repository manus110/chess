import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Chess, type Square } from "chess.js";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import {
  ArrowDownUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cuboid,
  Grid2X2,
  Headphones,
  Lightbulb,
  Maximize2,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { TextureLoader } from "three";
import engineUrl from "stockfish/bin/stockfish-19-asm.js?url";
import { Library, type SavedGame } from "./Library";
import "./Studio.css";

type Piece = { square: Square; type: string; color: "w" | "b" };
type Theme = "studio" | "forest" | "midnight";
type CameraView = "front" | "back" | "left" | "right" | "top";
const files = "abcdefgh";
const symbols: Record<string, string> = {
  wk: "♔",
  wq: "♕",
  wr: "♖",
  wb: "♗",
  wn: "♘",
  wp: "♙",
  bk: "♚",
  bq: "♛",
  br: "♜",
  bb: "♝",
  bn: "♞",
  bp: "♟",
};
const themes: Record<
  Theme,
  {
    label: string;
    background: string;
    floor: string;
    light: string;
    dark: string;
  }
> = {
  studio: {
    label: "The Studio",
    background: "#dedbd2",
    floor: "#b5ada0",
    light: "#e8d8ba",
    dark: "#8a634e",
  },
  forest: {
    label: "Forest",
    background: "#b8c5ae",
    floor: "#778b73",
    light: "#e4dfc8",
    dark: "#5e7664",
  },
  midnight: {
    label: "Midnight",
    background: "#333a3c",
    floor: "#252e30",
    light: "#c4c7bd",
    dark: "#4c6260",
  },
};
const cameras: Record<CameraView, [number, number, number]> = {
  front: [8, 10, 12],
  back: [-8, 10, -12],
  left: [-12, 9, 0],
  right: [12, 9, 0],
  top: [0, 15, 0.01],
};

function Camera({ view }: { view: CameraView }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const scale = Math.max(1, 1.25 / (size.width / size.height));
    camera.position.set(...cameras[view]).multiplyScalar(scale);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, view, size.width, size.height]);
  return null;
}
function SceneBackground({ image }: { image: string }) {
  const texture = useLoader(TextureLoader, image);
  return <primitive attach="background" object={texture} />;
}
function ChessPiece({ piece, onClick }: { piece: Piece; onClick: () => void }) {
  const color = piece.color === "w" ? "#eee5d3" : "#303b37";
  const height = (
    { p: 0.9, r: 1.05, n: 1.18, b: 1.3, q: 1.42, k: 1.55 } as Record<
      string,
      number
    >
  )[piece.type];
  return (
    <group
      position={[
        files.indexOf(piece.square[0]) - 3.5,
        0.18,
        4.5 - Number(piece.square[1]),
      ]}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.18, 32]} />
        <meshStandardMaterial color={color} roughness={0.37} />
      </mesh>
      <mesh position={[0, 0.23, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.33, 0.12, 32]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, height * 0.47, 0]} castShadow>
        <cylinderGeometry
          args={[piece.type === "n" ? 0.2 : 0.14, 0.26, height * 0.55, 24]}
        />
        <meshStandardMaterial color={color} />
      </mesh>
      {piece.type === "n" ? (
        <group
          position={[0, height * 0.83, 0]}
          rotation={[0, piece.color === "w" ? 0 : Math.PI, 0]}
        >
          <mesh rotation={[0.3, 0, 0]} castShadow>
            <boxGeometry args={[0.26, 0.42, 0.38]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.02, -0.24]} rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.22, 0.18, 0.3]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      ) : (
        <>
          <mesh position={[0, height * 0.77, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.15, 0.12, 24]} />
            <meshStandardMaterial color={color} />
          </mesh>
          <mesh position={[0, height * 0.89, 0]} castShadow>
            <sphereGeometry args={[piece.type === "p" ? 0.19 : 0.16, 24, 16]} />
            <meshStandardMaterial color={color} />
          </mesh>
          {(piece.type === "k" || piece.type === "q") && (
            <mesh position={[0, height * 1.02, 0]} castShadow>
              <sphereGeometry args={[0.07, 16, 12]} />
              <meshStandardMaterial color={color} />
            </mesh>
          )}
          {piece.type === "r" && (
            <mesh position={[0, height * 0.94, 0]} castShadow>
              <cylinderGeometry args={[0.22, 0.22, 0.14, 6]} />
              <meshStandardMaterial color={color} />
            </mesh>
          )}
        </>
      )}
    </group>
  );
}
function Board3D({
  pieces,
  selected,
  legal,
  onSquare,
  theme,
  view,
  background,
}: {
  pieces: Piece[];
  selected: Square | null;
  legal: Square[];
  onSquare: (square: Square) => void;
  theme: Theme;
  view: CameraView;
  background: string;
}) {
  const palette = themes[theme];
  return (
    <Canvas
      shadows
      camera={{ position: cameras.front, fov: 36 }}
      dpr={[1, 1.7]}
    >
      <color attach="background" args={[palette.background]} />
      {background && <SceneBackground image={background} />}
      <Camera view={view} />
      <ambientLight intensity={1.4} />
      <directionalLight
        position={[4, 12, 7]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.33, 0]}
        receiveShadow
      >
        <planeGeometry args={background ? [11.5, 11.5] : [200, 200]} />
        <meshStandardMaterial color={palette.floor} />
      </mesh>
      <mesh position={[0, -0.13, 0]} receiveShadow castShadow>
        <boxGeometry args={[8.45, 0.36, 8.45]} />
        <meshStandardMaterial color="#504b40" roughness={0.7} />
      </mesh>
      {Array.from({ length: 64 }, (_, index) => {
        const file = index % 8;
        const rank = 8 - Math.floor(index / 8);
        const square = `${files[file]}${rank}` as Square;
        return (
          <group key={square} position={[file - 3.5, 0.06, 4.5 - rank]}>
            <mesh
              receiveShadow
              onClick={(event) => {
                event.stopPropagation();
                onSquare(square);
              }}
            >
              <boxGeometry args={[1, 0.05, 1]} />
              <meshStandardMaterial
                color={
                  selected === square
                    ? "#b9b66f"
                    : (file + rank) % 2 === 0
                      ? palette.dark
                      : palette.light
                }
              />
            </mesh>
            {legal.includes(square) && (
              <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.13, 24]} />
                <meshBasicMaterial color="#566e4f" transparent opacity={0.75} />
              </mesh>
            )}
          </group>
        );
      })}
      {pieces.map((piece) => (
        <ChessPiece
          key={piece.square}
          piece={piece}
          onClick={() => onSquare(piece.square)}
        />
      ))}
      <ContactShadows
        position={[0, -0.31, 0]}
        opacity={0.35}
        scale={16}
        blur={2.5}
        far={5}
      />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={9}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2.1}
      />
    </Canvas>
  );
}
function App() {
  const [chess] = useState(() => {
    const game = new Chess();
    try {
      const saved = localStorage.getItem("chess-studio-game");
      if (saved) game.loadPgn(saved);
    } catch {
      return new Chess();
    }
    return game;
  });
  const [fen, setFen] = useState(chess.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [mode, setMode] = useState<"3d" | "2d">(() =>
    localStorage.getItem("chess-studio-mode") === "2d" ? "2d" : "3d",
  );
  const [view, setView] = useState<CameraView>(() => {
    const saved = localStorage.getItem("chess-studio-view");
    return saved && saved in cameras ? (saved as CameraView) : "front";
  });
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("chess-studio-theme");
    return saved && saved in themes ? (saved as Theme) : "studio";
  });
  const [background, setBackground] = useState(
    () => localStorage.getItem("chess-studio-background") || "",
  );
  const [backgroundMessage, setBackgroundMessage] = useState("");
  const [panel, setPanel] = useState<
    "game" | "appearance" | "music" | "library"
  >("game");
  const [flipped, setFlipped] = useState(false);
  const [replay, setReplay] = useState<number | null>(null);
  const [games, setGames] = useState<SavedGame[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("chess-studio-library") || "[]",
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [opponent, setOpponent] = useState<"local" | "computer">("local");
  const [difficulty, setDifficulty] = useState(5);
  const [hint, setHint] = useState("");
  const [hintLoading, setHintLoading] = useState(false);
  const [promotion, setPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);
  const [tracks, setTracks] = useState<{ name: string; url: string }[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const audio = useRef<HTMLAudioElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const backgroundUpload = useRef<HTMLInputElement>(null);
  const hintWorker = useRef<Worker | null>(null);
  const history = chess.history({ verbose: true });
  const display = replay === null ? chess : new Chess();
  if (replay !== null)
    history.slice(0, replay).forEach((move) => display.move(move.san));
  const pieces = display
    .board()
    .flat()
    .filter(
      (piece): piece is NonNullable<typeof piece> => piece !== null,
    ) as Piece[];
  const legal =
    selected && replay === null
      ? chess.moves({ square: selected, verbose: true }).map((move) => move.to)
      : [];
  const status = chess.isCheckmate()
    ? "Checkmate"
    : chess.isDraw()
      ? "Draw"
      : chess.isCheck()
        ? "Check"
        : "In progress";
  const currentPlayer = chess.turn() === "w" ? "White" : "Black";
  const thinking = opponent === "computer" && chess.turn() === "b" && !chess.isGameOver();
  useEffect(() => {
    localStorage.setItem("chess-studio-game", chess.pgn());
  }, [chess, fen]);
  useEffect(() => {
    localStorage.setItem("chess-studio-theme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem("chess-studio-mode", mode);
  }, [mode]);
  useEffect(() => {
    localStorage.setItem("chess-studio-view", view);
  }, [view]);
  useEffect(() => {
    localStorage.setItem("chess-studio-library", JSON.stringify(games));
  }, [games]);
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  useEffect(() => {
    if (!audio.current || !tracks.length) return;
    if (playing) void audio.current.play().catch(() => setPlaying(false));
    else audio.current.pause();
  }, [playing, trackIndex, tracks.length]);
  useEffect(
    () => () => {
      hintWorker.current?.terminate();
      hintWorker.current = null;
    },
    [fen],
  );
  useEffect(() => {
    if (opponent !== "computer" || chess.turn() !== "b" || chess.isGameOver())
      return;
    const worker = new Worker(engineUrl);
    let active = true;
    worker.onmessage = (event: MessageEvent<string>) => {
      const match = /^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/.exec(
        event.data,
      );
      if (!match || !active) return;
      try {
        chess.move({
          from: match[1],
          to: match[2],
          promotion: match[3] || "q",
        });
        setFen(chess.fen());
        setSelected(null);
      } catch {
        setSelected(null);
      }
    };
    worker.postMessage("uci");
    worker.postMessage(`setoption name Skill Level value ${difficulty}`);
    worker.postMessage(`position fen ${chess.fen()}`);
    worker.postMessage("go depth 8");
    return () => {
      active = false;
      worker.terminate();
    };
  }, [chess, fen, opponent, difficulty]);
  function update() {
    setFen(chess.fen());
    setSelected(null);
    setHint("");
    setHintLoading(false);
    setReplay(null);
  }
  function move(from: Square, to: Square, promote = "q") {
    try {
      chess.move({ from, to, promotion: promote });
      update();
    } catch {
      setSelected(null);
    }
  }
  function onSquare(square: Square) {
    if (
      replay !== null ||
      chess.isGameOver() ||
      (opponent === "computer" && chess.turn() === "b")
    )
      return;
    const piece = chess.get(square);
    if (selected && legal.includes(square)) {
      const moving = chess.get(selected);
      if (moving?.type === "p" && (square[1] === "8" || square[1] === "1")) {
        setPromotion({ from: selected, to: square });
        return;
      }
      move(selected, square);
    } else if (piece?.color === chess.turn())
      setSelected(selected === square ? null : square);
    else setSelected(null);
  }
  function newGame() {
    if (
      history.length &&
      !window.confirm("Start a new game? Your current game will be replaced.")
    )
      return;
    chess.reset();
    update();
  }
  function undo() {
    chess.undo();
    if (opponent === "computer" && chess.turn() === "b") chess.undo();
    update();
  }
  function toggleMusic() {
    if (!audio.current || !tracks.length) {
      upload.current?.click();
      return;
    }
    setPlaying(!playing);
  }
  function addTracks(fileList: FileList | null) {
    if (!fileList) return;
    setTracks((old) => [
      ...old,
      ...Array.from(fileList).map((file) => ({
        name: file.name.replace(/\.[^.]+$/, ""),
        url: URL.createObjectURL(file),
      })),
    ]);
    setPanel("music");
  }
  function addBackground(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = String(reader.result);
      setBackground(image);
      try {
        localStorage.setItem("chess-studio-background", image);
        setBackgroundMessage("Background saved on this device.");
      } catch {
        localStorage.removeItem("chess-studio-background");
        setBackgroundMessage(
          "Image is too large to save; it will remain until you close this page.",
        );
      }
    };
    reader.readAsDataURL(file);
  }
  function clearBackground() {
    setBackground("");
    localStorage.removeItem("chess-studio-background");
    setBackgroundMessage("");
  }
  function saveGame() {
    if (!history.length) return;
    setGames((old) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        pgn: chess.pgn(),
        date: new Date().toISOString(),
        moves: history.length,
        notes: "",
      },
      ...old,
    ]);
  }
  function openGame(game: SavedGame) {
    if (
      history.length &&
      !window.confirm(
        "Open this game? Your current game will be replaced unless you saved it.",
      )
    )
      return;
    try {
      chess.loadPgn(game.pgn);
      setOpponent("local");
      update();
      setPanel("game");
    } catch {
      window.alert("This saved game could not be opened.");
    }
  }
  function suggestMove() {
    if (chess.isGameOver() || (opponent === "computer" && chess.turn() === "b"))
      return;
    hintWorker.current?.terminate();
    const worker = new Worker(engineUrl);
    hintWorker.current = worker;
    setHintLoading(true);
    worker.onmessage = (event: MessageEvent<string>) => {
      const match = /^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/.exec(
        event.data,
      );
      if (!match) return;
      const analysis = new Chess(chess.fen()).move({
        from: match[1],
        to: match[2],
        promotion: match[3] || "q",
      });
      const name = (
        {
          p: "pawn",
          n: "knight",
          b: "bishop",
          r: "rook",
          q: "queen",
          k: "king",
        } as Record<string, string>
      )[analysis.piece];
      setSelected(match[1] as Square);
      setHint(
        `Consider ${analysis.san}: move your ${name} to ${analysis.to}${analysis.captured ? " and capture a piece" : ""}.`,
      );
      setHintLoading(false);
      worker.terminate();
      hintWorker.current = null;
    };
    worker.onerror = () => {
      setHint("The chess engine could not start.");
      setHintLoading(false);
      worker.terminate();
      hintWorker.current = null;
    };
    worker.postMessage("uci");
    worker.postMessage(`position fen ${chess.fen()}`);
    worker.postMessage("go depth 8");
  }
  function changeTrack(index: number) {
    if (!tracks.length) return;
    if (tracks.length === 1 && audio.current) {
      audio.current.currentTime = 0;
      if (playing) void audio.current.play();
      return;
    }
    setTrackIndex((index + tracks.length) % tracks.length);
  }
  const rows = Array.from({ length: 8 }, (_, row) =>
    flipped ? row + 1 : 8 - row,
  );
  const columns = flipped ? [...files].reverse() : [...files];
  return (
    <div className="app-shell">
      <aside className="rail">
        <div className="brand">
          <div className="brand-mark">♞</div>
          <div>
            <strong>THE CHESS CLUB</strong>
            <span>YOUR SPACE TO PLAY</span>
          </div>
        </div>
        <div className="rail-label">YOUR STUDIO</div>
        <nav className="rail-nav" aria-label="Studio navigation">
          <button
            className={panel === "game" ? "active" : ""}
            onClick={() => setPanel("game")}
            title="Play chess"
          >
            <Grid2X2 size={18} /> Play chess <span className="nav-dot" />
          </button>
          <button
            className={panel === "library" ? "active" : ""}
            onClick={() => setPanel("library")}
            title="Game library"
          >
            <BookOpen size={18} /> Game library
          </button>
          <button
            className={panel === "appearance" ? "active" : ""}
            onClick={() => setPanel("appearance")}
            title="Customize"
          >
            <Settings2 size={18} /> Customize
          </button>
          <button
            className={panel === "music" ? "active" : ""}
            onClick={() => setPanel("music")}
            title="Your music"
          >
            <Headphones size={18} /> Your music
          </button>
        </nav>
        <div className="rail-bottom">
          <div className="rail-quote">
            “Every move is a<br />
            <em>new possibility.</em>”
          </div>
          <div className="rail-foot">
            A LITTLE SPACE FOR BIG THINKING <span>✳</span>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            YOUR STUDIO <span>/</span> <b>PLAY CHESS</b>
          </div>
          <div className="top-actions">
            <span className="saved">
              <span /> GAME SAVED LOCALLY
            </span>
            <div className="avatar">Y</div>
          </div>
        </header>
        <div className="workspace">
          <section className="play-area">
            <div className="heading">
              <div>
                <div className="eyebrow">
                  <span /> YOUR TABLE IS READY
                </div>
                <h1>
                  A little room to <em>think.</em>
                </h1>
                <p>Make your next move a good one.</p>
              </div>
              <button className="new-game" onClick={newGame}>
                <Plus size={16} /> New game
              </button>
            </div>
            <div className="board-top">
              <div className="board-title">
                <span className="board-icon">
                  <Cuboid size={17} />
                </span>
                <div>
                  <strong>Your chess table</strong>
                  <small>SETTLE IN AND PLAY</small>
                </div>
              </div>
              <div className="view-toggle" aria-label="Board view">
                <button
                  className={mode === "3d" ? "active" : ""}
                  onClick={() => setMode("3d")}
                >
                  <Cuboid size={15} /> 3D
                </button>
                <button
                  className={mode === "2d" ? "active" : ""}
                  onClick={() => setMode("2d")}
                >
                  <Grid2X2 size={15} /> 2D
                </button>
              </div>
            </div>
            <div
              className={`board-stage ${mode === "2d" ? "is-2d" : ""}`}
              style={
                background && mode === "2d"
                  ? {
                      backgroundImage: `url("${background}")`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : undefined
              }
            >
              {mode === "3d" ? (
                <Board3D
                  pieces={pieces}
                  selected={replay === null ? selected : null}
                  legal={legal}
                  onSquare={onSquare}
                  theme={theme}
                  view={view}
                  background={background}
                />
              ) : (
                <div
                  className="board-2d"
                  style={
                    {
                      "--light-square": themes[theme].light,
                      "--dark-square": themes[theme].dark,
                    } as CSSProperties
                  }
                >
                  {rows.flatMap((rank, row) =>
                    columns.map((file, column) => {
                      const square = `${file}${rank}` as Square;
                      const piece = display.get(square);
                      return (
                        <button
                          key={square}
                          aria-label={`${square}${piece ? ` ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ""}`}
                          className={`square ${(files.indexOf(file) + rank) % 2 === 0 ? "dark" : "light"} ${replay === null && selected === square ? "selected" : ""}`}
                          onClick={() => onSquare(square)}
                        >
                          {column === 0 && (
                            <span className="rank-label">{rank}</span>
                          )}
                          {row === 7 && (
                            <span className="file-label">{file}</span>
                          )}
                          {piece && (
                            <span
                              className={`piece ${piece.color === "w" ? "white" : "black"}`}
                            >
                              {symbols[piece.color + piece.type]}
                            </span>
                          )}
                          {legal.includes(square) && (
                            <span className="legal-dot" />
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>
              )}
              <div className="stage-tag">
                <span />{" "}
                {background
                  ? "YOUR BACKGROUND"
                  : themes[theme].label.toUpperCase()}
              </div>
              <button
                className="stage-expand"
                title="Switch board view"
                onClick={() => setMode(mode === "3d" ? "2d" : "3d")}
              >
                <Maximize2 size={16} />
              </button>
              {mode === "3d" && (
                <div className="stage-hint">
                  DRAG TO ROTATE <span>·</span> SCROLL TO ZOOM
                </div>
              )}
            </div>
            <div className="board-toolbar">
              <div className="camera-controls">
                <span>CAMERA VIEW</span>
                {(
                  ["front", "left", "right", "back", "top"] as CameraView[]
                ).map((item) => (
                  <button
                    key={item}
                    className={view === item && mode === "3d" ? "active" : ""}
                    onClick={() => {
                      setView(item);
                      setMode("3d");
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="board-tools">
                <button
                  title="Flip 2D board"
                  onClick={() => {
                    setFlipped(!flipped);
                    setMode("2d");
                  }}
                >
                  <ArrowDownUp size={17} />
                </button>
                <button
                  title="Undo move"
                  onClick={undo}
                  disabled={!history.length}
                >
                  <RotateCcw size={17} />
                </button>
              </div>
            </div>
            {history.length > 0 && (
              <div className="review-controls">
                <button onClick={() => { setSelected(null); setReplay(replay === null ? 0 : null); }} disabled={thinking && opponent === "computer"}>
                  {replay === null ? "Review game" : "Return to game"}
                </button>
                {replay !== null && <>
                  <button title="Previous move" onClick={() => setReplay(Math.max(0, replay - 1))} disabled={replay === 0}><ChevronLeft size={16} /></button>
                  <span>{replay} / {history.length}</span>
                  <button title="Next move" onClick={() => setReplay(Math.min(history.length, replay + 1))} disabled={replay === history.length}><ChevronRight size={16} /></button>
                </>}
              </div>
            )}
            <div className="under-board">
              <span>✳</span> A good game starts with a little quiet.
            </div>
          </section>
          <aside className="details">
            {panel === "library" && <Library games={games} onSave={saveGame} onOpen={openGame} onNotes={(id, notes) => setGames((old) => old.map((game) => game.id === id ? { ...game, notes } : game))} onDelete={(id) => { if (window.confirm("Delete this saved game?")) setGames((old) => old.filter((game) => game.id !== id)); }} canSave={history.length > 0} />}
            {panel === "game" && (
              <>
                <div className="detail-heading">
                  <div>
                    <div className="eyebrow muted">THE CURRENT GAME</div>
                    <h2>
                      At the table<span>.</span>
                    </h2>
                  </div>
                  <span className="live-pill">
                    <i /> LIVE
                  </span>
                </div>
                <div className="game-options">
                  <label>
                    OPPONENT
                    <select
                      value={opponent}
                      onChange={(event) => {
                        setOpponent(event.target.value as "local" | "computer");
                      }}
                    >
                      <option value="local">Local player</option>
                      <option value="computer">Computer</option>
                    </select>
                  </label>
                  {opponent === "computer" && (
                    <label>
                      STRENGTH
                      <select
                        value={difficulty}
                        onChange={(event) =>
                          setDifficulty(Number(event.target.value))
                        }
                      >
                        <option value="0">Casual</option>
                        <option value="5">Club</option>
                        <option value="12">Strong</option>
                        <option value="20">Expert</option>
                      </select>
                    </label>
                  )}
                </div>
                <div className="players">
                  <div className="player">
                    <div className="player-avatar dark-avatar">♞</div>
                    <div>
                      <strong>Black pieces</strong>
                      <small>
                        {opponent === "computer" ? "STOCKFISH" : "LOCAL PLAYER"}
                      </small>
                    </div>
                    <span>
                      {chess.turn() === "b" &&
                        (opponent === "computer" ? "THINKING" : "YOUR TURN")}
                    </span>
                  </div>
                  <div className="versus">
                    <span /> VS <span />
                  </div>
                  <div className="player">
                    <div className="player-avatar light-avatar">♘</div>
                    <div>
                      <strong>White pieces</strong>
                      <small>LOCAL PLAYER</small>
                    </div>
                    <span>{chess.turn() === "w" && "YOUR TURN"}</span>
                  </div>
                </div>
                <div className="status-box">
                  <div>
                    <span className="status-dot" /> {status.toUpperCase()}
                  </div>
                  <strong>
                    {chess.isGameOver() ? status : `${currentPlayer} to move`}
                  </strong>
                  <small>
                    {hint ||
                      (thinking &&
                      opponent === "computer" &&
                      chess.turn() === "b"
                        ? "Stockfish is thinking."
                        : chess.isCheck()
                          ? "Your king is in check."
                          : "Take your time. Find your move.")}
                  </small>
                  <button
                    className="hint-button"
                    disabled={
                      hintLoading ||
                      chess.isGameOver() ||
                      (opponent === "computer" && chess.turn() === "b")
                    }
                    onClick={suggestMove}
                  >
                    <Lightbulb size={14} />{" "}
                    {hintLoading ? "Thinking..." : "Suggest a move"}
                  </button>
                </div>
                <div className="section-title">
                  <div>
                    <span>THE STORY SO FAR</span>
                    <h3>Move history</h3>
                  </div>
                  <span className="move-count">
                    {Math.ceil(history.length / 2)} MOVES
                  </span>
                </div>
                <div className="move-list">
                  {history.length === 0 ? (
                    <div className="empty-history">
                      <span>♧</span>
                      <strong>A fresh start.</strong>
                      <p>Your moves will appear here as the game unfolds.</p>
                    </div>
                  ) : (
                    Array.from(
                      { length: Math.ceil(history.length / 2) },
                      (_, index) => (
                        <div className="move-row" key={index}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <strong>{history[index * 2]?.san}</strong>
                          <strong>{history[index * 2 + 1]?.san || "—"}</strong>
                        </div>
                      ),
                    )
                  )}
                </div>
                <div className="detail-footer">
                  <span>✦</span> GOOD TO HAVE YOU HERE
                </div>
              </>
            )}
            {panel === "appearance" && (
              <>
                <div className="detail-heading">
                  <div>
                    <div className="eyebrow muted">MAKE IT YOURS</div>
                    <h2>
                      Set the scene<span>.</span>
                    </h2>
                  </div>
                </div>
                <p className="panel-copy">
                  A little atmosphere for your next great idea.
                </p>
                <div className="section-title">
                  <div>
                    <span>YOUR SURROUNDINGS</span>
                    <h3>Choose a setting</h3>
                  </div>
                </div>
                <div className="theme-list">
                  {(Object.keys(themes) as Theme[]).map((item) => (
                    <button
                      key={item}
                      className={
                        theme === item
                          ? "theme-option selected-theme"
                          : "theme-option"
                      }
                      onClick={() => setTheme(item)}
                    >
                      <span className={`theme-preview ${item}`}>
                        <i />
                        <i />
                        <i />
                      </span>
                      <span>
                        <strong>{themes[item].label}</strong>
                        <small>
                          {item === "studio"
                            ? "Warm & considered"
                            : item === "forest"
                              ? "Fresh & peaceful"
                              : "Quiet & moody"}
                        </small>
                      </span>
                      <span className="theme-check">
                        {theme === item ? "✓" : ""}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  className="upload-button"
                  onClick={() => backgroundUpload.current?.click()}
                >
                  <Upload size={17} /> Choose background image
                </button>
                {background && (
                  <button
                    className="remove-background"
                    onClick={clearBackground}
                  >
                    Remove background
                  </button>
                )}
                {backgroundMessage && (
                  <p className="panel-copy">{backgroundMessage}</p>
                )}
                <input
                  ref={backgroundUpload}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => {
                    addBackground(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <div className="detail-footer">
                  <span>✦</span> YOUR SPACE, YOUR PACE
                </div>
              </>
            )}
            {panel === "music" && (
              <>
                <div className="detail-heading">
                  <div>
                    <div className="eyebrow muted">SET THE MOOD</div>
                    <h2>
                      Your soundtrack<span>.</span>
                    </h2>
                  </div>
                </div>
                <p className="panel-copy">A little something to think to.</p>
                <button
                  className="upload-button"
                  onClick={() => upload.current?.click()}
                >
                  <Upload size={17} /> Add music files
                </button>
                <div className="section-title">
                  <div>
                    <span>YOUR COLLECTION</span>
                    <h3>Playlist</h3>
                  </div>
                  <span className="move-count">{tracks.length} TRACKS</span>
                </div>
                <div className="playlist">
                  {tracks.length ? (
                    tracks.map((track, index) => (
                      <button
                        key={track.url}
                        className={
                          trackIndex === index ? "track active-track" : "track"
                        }
                        onClick={() => changeTrack(index)}
                      >
                        <Music2 size={16} />
                        <span>{track.name}</span>
                        {trackIndex === index && <span>♪</span>}
                      </button>
                    ))
                  ) : (
                    <div className="empty-history">
                      <span>♫</span>
                      <strong>Sounds like you.</strong>
                      <p>
                        Add music from your device to make this space your own.
                      </p>
                    </div>
                  )}
                </div>
                <div className="detail-footer">
                  <span>✦</span> YOUR MUSIC STAYS ON THIS DEVICE
                </div>
              </>
            )}
          </aside>
        </div>
        <footer className="music-bar">
          <div className="now-playing">
            <div className="album">
              <Music2 size={19} />
            </div>
            <div>
              <strong>{tracks[trackIndex]?.name || "Your soundtrack"}</strong>
              <small>
                {tracks.length ? "YOUR MUSIC" : "ADD YOUR OWN MUSIC"}
              </small>
            </div>
            <button title="Add music" onClick={() => upload.current?.click()}>
              <Plus size={16} />
            </button>
          </div>
          <div className="playback">
            <button
              title="Previous track"
              onClick={() => changeTrack(trackIndex - 1)}
            >
              <SkipBack size={16} />
            </button>
            <button
              className="play-button"
              title={playing ? "Pause" : "Play"}
              onClick={toggleMusic}
            >
              {playing ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
            </button>
            <button
              title="Next track"
              onClick={() => changeTrack(trackIndex + 1)}
            >
              <SkipForward size={16} />
            </button>
          </div>
          <div className="music-right">
            <Volume2 size={16} />
            <input
              aria-label="Music volume"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
            />
            <span>YOUR MUSIC, YOUR MOOD</span>
          </div>
        </footer>
        <input
          ref={upload}
          type="file"
          accept="audio/*"
          multiple
          hidden
          onChange={(event) => {
            addTracks(event.target.files);
            event.target.value = "";
          }}
        />
        <audio
          ref={audio}
          src={tracks[trackIndex]?.url}
          onEnded={() => changeTrack(trackIndex + 1)}
        />
      </main>
      {promotion && (
        <div className="modal-backdrop">
          <div className="promotion-modal">
            <button
              className="modal-close"
              title="Close"
              onClick={() => setPromotion(null)}
            >
              <X size={18} />
            </button>
            <div className="eyebrow muted">A PAWN'S JOURNEY</div>
            <h2>Choose a piece.</h2>
            <p>Your pawn made it to the other side.</p>
            <div className="promotion-options">
              {["q", "r", "b", "n"].map((type) => (
                <button
                  key={type}
                  onClick={() => {
                    move(promotion.from, promotion.to, type);
                    setPromotion(null);
                  }}
                  aria-label={`Promote to ${type}`}
                >
                  {symbols[chess.turn() + type]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
