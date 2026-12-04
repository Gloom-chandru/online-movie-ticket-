import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Camera, Eye, Info, Loader2, RotateCcw } from 'lucide-react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Movie, Screen, Seat } from '@/types';
import { formatSeatCategory } from '@/utils/format';

interface CinemaAuditorium3DProps {
  movie: Movie;
  screen: Screen;
  seats: Seat[];
  selectedSeatIds: string[];
  recommendedSeatIds: Set<string>;
  focusedSeat: Seat | null;
  compareSeatIds?: [string, string];
  onSelectSeatIn3D: (seat: Seat) => void;
  onFocusSeatById: (seatId: string) => void;
}

const SEAT_PITCH_X = 0.85;
const ROW_STEP_Z = 1.25;
const ROW_STEP_Y = 0.30;
const SCREEN_Z = -4.8;

function getSeat3DPosition(seat: Seat, screen: Screen): [number, number, number] {
  const centerCol = (screen.seatsPerRow + 1) / 2;
  let aisleShift = 0;
  screen.aisleAfterCols.forEach((aisleCol) => {
    if (seat.col > aisleCol) aisleShift += 0.55;
    else aisleShift -= 0.25;
  });
  // Keep symmetrical centering
  const totalAisleWidth = screen.aisleAfterCols.length * 0.55;
  const rawX = (seat.col - centerCol) * SEAT_PITCH_X;
  const passedAisles = screen.aisleAfterCols.filter((c) => seat.col > c).length;
  const x = rawX + passedAisles * 0.55 - totalAisleWidth / 2;
  const y = seat.rowIndex * ROW_STEP_Y + 0.16;
  const z = seat.rowIndex * ROW_STEP_Z + 1.2;
  return [x, y, z];
}

function createScreenTexture(movie: Movie, screenFormat: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#070913');
    grad.addColorStop(0.5, '#190C1C');
    grad.addColorStop(1, '#080B14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Radial cinematic glow
    const rad = ctx.createRadialGradient(512, 230, 30, 512, 230, 380);
    rad.addColorStop(0, movie.accentHex || '#E11D48');
    rad.addColorStop(0.45, 'rgba(225, 29, 72, 0.28)');
    rad.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 512);

    // Horizon ring
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(512, 235, 290, 60, -0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Cinema format label
    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`CINEBOOK • ${screenFormat.toUpperCase()} PREVIEW`, 512, 165);

    // Movie Title
    ctx.fillStyle = '#FAFAFA';
    ctx.font = 'bold 58px Inter, Arial, sans-serif';
    ctx.fillText(movie.title.toUpperCase(), 512, 252);

    // Tagline
    ctx.fillStyle = '#D4D4D8';
    ctx.font = '24px Inter, Arial, sans-serif';
    ctx.fillText(movie.tagline, 512, 308);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const CinemaScreenMesh: React.FC<{ movie: Movie; screen: Screen }> = ({ movie, screen }) => {
  const screenWidth = Math.min(15.5, Math.max(11, screen.screenWidthMeters * 0.72));
  const screenHeight = screenWidth * 0.45;
  const screenCenterY = screenHeight / 2 + 1.45;

  const texture = useMemo(
    () => createScreenTexture(movie, screen.format),
    [movie, screen.format]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <group position={[0, screenCenterY, SCREEN_Z]}>
      {/* Dark proscenium border */}
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[screenWidth + 0.9, screenHeight + 0.7, 0.14]} />
        <meshStandardMaterial color="#0A0A0D" roughness={0.85} />
      </mesh>
      {/* Illuminated cinema screen */}
      <mesh>
        <planeGeometry args={[screenWidth, screenHeight]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* Stage floor apron below screen */}
      <mesh position={[0, -screenCenterY + 0.18, 0.9]}>
        <boxGeometry args={[screenWidth + 2, 0.36, 1.8]} />
        <meshStandardMaterial color="#121218" roughness={0.8} />
      </mesh>
      {/* Subtle screen bounce light */}
      <pointLight position={[0, 0, 2.5]} intensity={1.8} distance={22} color={movie.accentHex} />
    </group>
  );
};

interface SeatMeshProps {
  seat: Seat;
  position: [number, number, number];
  isSelected: boolean;
  isFocused: boolean;
  isRecommended: boolean;
  onSelect: (seat: Seat) => void;
}

const SeatMesh: React.FC<SeatMeshProps> = ({
  seat,
  position,
  isSelected,
  isFocused,
  isRecommended,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);

  const color = useMemo(() => {
    if (isSelected) return '#3B82F6';
    if (isFocused) return '#F59E0B';
    if (seat.state === 'occupied') return '#3A3A44';
    if (seat.state === 'locked' || seat.state === 'unavailable') return '#991B1B';
    if (isRecommended) return '#F59E0B';
    if (seat.category === 'recliner') return '#D97706';
    if (seat.category === 'premium') return '#16A34A';
    return '#22C55E';
  }, [isSelected, isFocused, seat.state, seat.category, isRecommended]);

  const isRecliner = seat.category === 'recliner';
  const width = isRecliner ? 0.68 : 0.56;
  const emissiveIntensity = isSelected || isFocused || hovered ? 0.42 : isRecommended ? 0.18 : 0.04;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (seat.state === 'available') onSelect(seat);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (seat.state === 'available') {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Seat cushion */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <boxGeometry args={[width, 0.14, 0.52]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={0.55}
        />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.54, 0.21]} rotation={[-0.14, 0, 0]} castShadow>
        <boxGeometry args={[width, 0.62, 0.13]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={0.55}
        />
      </mesh>
      {/* Left & Right armrests */}
      <mesh position={[-width / 2 - 0.04, 0.34, 0.02]}>
        <boxGeometry args={[0.07, 0.1, 0.48]} />
        <meshStandardMaterial color="#18181F" roughness={0.7} />
      </mesh>
      <mesh position={[width / 2 + 0.04, 0.34, 0.02]}>
        <boxGeometry args={[0.07, 0.1, 0.48]} />
        <meshStandardMaterial color="#18181F" roughness={0.7} />
      </mesh>

      {/* Beacon ring above focused seat */}
      {isFocused && (
        <mesh position={[0, 1.05, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#FBBF24" />
        </mesh>
      )}
    </group>
  );
};

interface CameraRigProps {
  cameraMode: 'seat' | 'overview';
  focusedSeat: Seat | null;
  screen: Screen;
  resetTrigger: number;
}

const CameraRig: React.FC<CameraRigProps> = ({
  cameraMode,
  focusedSeat,
  screen,
  resetTrigger,
}) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const targetPos = useRef(new THREE.Vector3(0, 7.5, 19));
  const targetLook = useRef(new THREE.Vector3(0, 2.5, 0));
  const isAnimating = useRef(true);

  const screenWidth = Math.min(15.5, Math.max(11, screen.screenWidthMeters * 0.72));
  const screenCenterY = (screenWidth * 0.45) / 2 + 1.45;
  const totalDepth = screen.rows.length * ROW_STEP_Z;

  useEffect(() => {
    if (cameraMode === 'seat' && focusedSeat) {
      const [sx, sy, sz] = getSeat3DPosition(focusedSeat, screen);
      targetPos.current.set(sx, sy + 1.12, sz - 0.12);
      targetLook.current.set(0, screenCenterY, SCREEN_Z);
    } else {
      targetPos.current.set(0, 7.2, totalDepth + 6.5);
      targetLook.current.set(0, 2.2, totalDepth * 0.25);
    }
    isAnimating.current = true;
  }, [cameraMode, focusedSeat, screen, screenCenterY, totalDepth, resetTrigger]);

  useFrame((_, delta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-5.5 * delta);
    camera.position.lerp(targetPos.current, step);
    controlsRef.current.target.lerp(targetLook.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(targetPos.current) < 0.03 &&
      controlsRef.current.target.distanceTo(targetLook.current) < 0.03
    ) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      minDistance={1.5}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onStart={() => {
        // Yield immediate control back to the user as soon as they drag/zoom
        isAnimating.current = false;
      }}
    />
  );
};

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#09090B] p-6 text-center">
          <Camera className="mb-3 h-8 w-8 text-[#E11D48]" />
          <p className="font-display text-base font-semibold text-white">
            3D WebGL Context Unavailable
          </p>
          <p className="mt-1 max-w-sm text-xs text-[#A1A1AA]">
            Your current browser or hardware acceleration mode cannot initialize WebGL. You can
            still select and compare seats in the 2D Smart Seat Map.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

export const CinemaAuditorium3D: React.FC<CinemaAuditorium3DProps> = ({
  movie,
  screen,
  seats,
  selectedSeatIds,
  recommendedSeatIds,
  focusedSeat,
  compareSeatIds,
  onSelectSeatIn3D,
  onFocusSeatById,
}) => {
  const [cameraMode, setCameraMode] = useState<'seat' | 'overview'>(
    focusedSeat ? 'seat' : 'overview'
  );
  const [resetTrigger, setResetTrigger] = useState(0);

  useEffect(() => {
    if (focusedSeat) setCameraMode('seat');
  }, [focusedSeat?.id]);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const auditoriumWidth = screen.seatsPerRow * SEAT_PITCH_X + 4.8;
  const totalDepth = screen.rows.length * ROW_STEP_Z + 7.5;
  const ceilingHeight = screen.rows.length * ROW_STEP_Y + 6.4;

  const quickSwitchIds = useMemo(() => {
    const ids = [...selectedSeatIds];
    if (compareSeatIds) {
      compareSeatIds.forEach((cid) => {
        if (cid && !ids.includes(cid)) ids.push(cid);
      });
    }
    if (focusedSeat && !ids.includes(focusedSeat.id)) ids.unshift(focusedSeat.id);
    return ids.slice(0, 6);
  }, [selectedSeatIds, compareSeatIds, focusedSeat]);

  return (
    <div className="relative flex h-full min-h-[430px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#09090B]">
      {/* Top 3D Controls Bar */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#111114]/90 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCameraMode('seat');
              setResetTrigger((n) => n + 1);
            }}
            disabled={!focusedSeat}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              cameraMode === 'seat'
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#18181F] text-[#A1A1AA] hover:text-white disabled:opacity-40'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Seat View
          </button>
          <button
            type="button"
            onClick={() => {
              setCameraMode('overview');
              setResetTrigger((n) => n + 1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              cameraMode === 'overview'
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#18181F] text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" /> Hall Orbit
          </button>
          <button
            type="button"
            onClick={() => setResetTrigger((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#18181F] px-2.5 py-1.5 text-xs text-[#D4D4D8] hover:text-white"
            title="Reset camera position"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        {/* Quick seat camera switcher */}
        {quickSwitchIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#71717A]">POV:</span>
            {quickSwitchIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onFocusSeatById(id);
                  setCameraMode('seat');
                }}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                  focusedSeat?.id === id && cameraMode === 'seat'
                    ? 'bg-[#F59E0B] text-[#09090B]'
                    : 'bg-[#18181F] text-[#D4D4D8] hover:bg-white/10'
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3D WebGL Canvas */}
      <div className="relative flex-1 min-h-[360px]">
        <WebGLErrorBoundary>
          <Suspense
            fallback={
              <div className="flex h-full min-h-[360px] items-center justify-center gap-2 text-xs text-[#A1A1AA]">
                <Loader2 className="h-5 w-5 animate-spin text-[#E11D48]" />
                Initializing 3D Auditorium...
              </div>
            }
          >
            <Canvas
              shadows
              dpr={[1, 1.75]}
              camera={{ position: [0, 7.2, totalDepth + 2], fov: 52, near: 0.1, far: 100 }}
              gl={{ antialias: true, powerPreference: 'high-performance' }}
            >
              <color attach="background" args={['#060609']} />
              <fog attach="fog" args={['#060609', 18, 42]} />

              <ambientLight intensity={0.48} />
              <directionalLight position={[6, 12, 8]} intensity={0.75} color="#FAFAFA" />
              <pointLight position={[0, ceilingHeight - 1, 6]} intensity={0.85} color="#F59E0B" />

              {/* Cinema Screen */}
              <CinemaScreenMesh movie={movie} screen={screen} />

              {/* Auditorium Floor */}
              <mesh position={[0, 0, totalDepth / 2 - 4.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[auditoriumWidth, totalDepth + 4]} />
                <meshStandardMaterial color="#0D0D12" roughness={0.92} />
              </mesh>

              {/* Left & Right Acoustic Side Walls */}
              <mesh position={[-auditoriumWidth / 2, ceilingHeight / 2, totalDepth / 2 - 4.5]}>
                <boxGeometry args={[0.25, ceilingHeight, totalDepth + 4]} />
                <meshStandardMaterial color="#111117" roughness={0.9} />
              </mesh>
              <mesh position={[auditoriumWidth / 2, ceilingHeight / 2, totalDepth / 2 - 4.5]}>
                <boxGeometry args={[0.25, ceilingHeight, totalDepth + 4]} />
                <meshStandardMaterial color="#111117" roughness={0.9} />
              </mesh>

              {/* Ceiling */}
              <mesh position={[0, ceilingHeight, totalDepth / 2 - 4.5]}>
                <boxGeometry args={[auditoriumWidth, 0.25, totalDepth + 4]} />
                <meshStandardMaterial color="#0A0A0E" roughness={0.95} />
              </mesh>

              {/* Stepped Row Risers + Warm Aisle Light Strips */}
              {screen.rows.map((rowLabel, rowIndex) => (
                <group
                  key={rowLabel}
                  position={[0, (rowIndex * ROW_STEP_Y) / 2, rowIndex * ROW_STEP_Z + 1.2]}
                >
                  <mesh>
                    <boxGeometry
                      args={[
                        auditoriumWidth - 1.4,
                        Math.max(0.16, rowIndex * ROW_STEP_Y + 0.16),
                        ROW_STEP_Z - 0.08,
                      ]}
                    />
                    <meshStandardMaterial color="#14141B" roughness={0.88} />
                  </mesh>
                  {/* Warm amber step strip */}
                  <mesh
                    position={[
                      0,
                      (rowIndex * ROW_STEP_Y + 0.16) / 2 + 0.01,
                      -(ROW_STEP_Z - 0.08) / 2,
                    ]}
                  >
                    <boxGeometry args={[auditoriumWidth - 2.6, 0.025, 0.04]} />
                    <meshBasicMaterial color="#F59E0B" />
                  </mesh>
                </group>
              ))}

              {/* Individual Interactive 3D Seats */}
              {seats.map((seat) => (
                <SeatMesh
                  key={seat.id}
                  seat={seat}
                  position={getSeat3DPosition(seat, screen)}
                  isSelected={selectedSet.has(seat.id)}
                  isFocused={focusedSeat?.id === seat.id}
                  isRecommended={recommendedSeatIds.has(seat.id)}
                  onSelect={onSelectSeatIn3D}
                />
              ))}

              <CameraRig
                cameraMode={cameraMode}
                focusedSeat={focusedSeat}
                screen={screen}
                resetTrigger={resetTrigger}
              />
            </Canvas>
          </Suspense>
        </WebGLErrorBoundary>

        {/* Bottom HUD Overlay */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
          {focusedSeat ? (
            <div className="pointer-events-auto rounded-xl border border-white/15 bg-black/80 px-3.5 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-white">
                  Row {focusedSeat.row} • Seat {focusedSeat.col}
                </span>
                <span className="rounded bg-[#F59E0B]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                  {formatSeatCategory(focusedSeat.category)}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#D4D4D8]">
                Approx. {focusedSeat.distanceMeters}m from screen • {focusedSeat.viewingAngleDeg}°
                angle
              </p>
            </div>
          ) : (
            <div className="pointer-events-auto rounded-xl border border-white/10 bg-black/75 px-3 py-2 text-[11px] text-[#D4D4D8] backdrop-blur">
              Drag to rotate • Scroll to zoom • Click any green seat in 3D to preview its view
            </div>
          )}

          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/75 px-2.5 py-1.5 text-[10px] text-[#A1A1AA] backdrop-blur">
            <Info className="h-3 w-3 text-[#F59E0B]" />
            Representative 3D visualization (not an exact physical theatre scan)
          </div>
        </div>
      </div>
    </div>
  );
};
