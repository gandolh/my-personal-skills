export type Spot = { x: number; y: number };

export type Pond = Spot & { width: number; height: number };

/** The least a scene takes. A higher one gets more sky, and in a picture more floor. */
export const SCENE_ROWS = 12;

export const TANK_HEIGHT = SCENE_ROWS * 2;

export const GROUND = 8;

export const BACK = 10;

export const FRONT = 19;

export const LEFT = 2;

const STATION_WIDTH = 13;

const STATIONS_LEFT = 3;

const STATION_SHIFT = 4;

const MAX_STATIONS = 6;

const HOUSE_WIDTH = 14;

const DOOR_FROM_RIGHT = 9;

const BED_FROM_RIGHT = 11;

const POND_FROM_RIGHT = 25;

const POND_WIDTH = 10;

const POND_MIN_TANK = 48;

export function stationLimit(width: number): number {
  const room = width - STATIONS_LEFT - HOUSE_WIDTH;
  const pairs = Math.max(0, Math.floor(room / STATION_WIDTH));
  return Math.min(MAX_STATIONS, pairs * 2);
}

export function stationSpot(index: number): Spot {
  const isFront = index % 2 === 1;
  const left = STATIONS_LEFT + Math.floor(index / 2) * STATION_WIDTH;
  return isFront ? { x: left + STATION_SHIFT, y: FRONT - 1 } : { x: left, y: BACK + 1 };
}

export function stationsRight(count: number): number {
  return STATIONS_LEFT + Math.ceil(count / 2) * STATION_WIDTH;
}

export function doorSpot(width: number): Spot {
  return { x: width - DOOR_FROM_RIGHT, y: BACK };
}

export function bedSpot(width: number): Spot {
  return { x: width - BED_FROM_RIGHT, y: FRONT - 1 };
}

export function pondOf(width: number): Pond | null {
  if (width < POND_MIN_TANK) {
    return null;
  }
  return {
    x: width - POND_FROM_RIGHT,
    y: BACK + 3,
    width: POND_WIDTH,
    height: 3,
  };
}

export function isInPond(width: number, spot: Spot): boolean {
  const pond = pondOf(width);
  return (
    pond !== null &&
    spot.x + 3 >= pond.x &&
    spot.x + 2 < pond.x + pond.width &&
    spot.y >= pond.y &&
    spot.y < pond.y + pond.height
  );
}
