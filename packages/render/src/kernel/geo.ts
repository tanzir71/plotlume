import type { ScalarValue } from '@plotlume/contracts';

import { US_STATES, US_TILES } from '../geo/us-states.js';
import { WORLD } from '../geo/world.js';
import type { Rect } from './context.js';
import { labelOf } from './data.js';
import { num, type Point } from './svg.js';

/** Base maps and region matching for map charts. Shape paths are pre-projected planner data. */

export type GeographyId = 'us-states' | 'world';

export interface GeoShape {
  /** Postal code for US states ('CA'), ISO alpha-3 for countries ('FRA'). */
  readonly id: string;
  readonly name: string;
  /** Lowercase values that match this shape: codes, names, numeric ids. */
  readonly codes: readonly string[];
  /** SVG path in geography coordinates (0..width, 0..height). */
  readonly d: string;
  /** Label point in geography coordinates. */
  readonly cx: number;
  readonly cy: number;
}

export interface Geography {
  readonly id: GeographyId;
  readonly width: number;
  readonly height: number;
  readonly shapes: readonly GeoShape[];
}

export interface UsTile {
  readonly postal: string;
  readonly name: string;
  /** Grid column 0..10 and row 0..7. */
  readonly col: number;
  readonly row: number;
}

export { US_TILES };

export function getGeography(id: GeographyId): Geography {
  return id === 'world' ? WORLD : US_STATES;
}

function normalize(value: ScalarValue): string {
  return labelOf(value).trim().toLowerCase();
}

/** The shape whose codes contain the cell value (case-insensitive), or undefined. */
export function matchRegion(geography: Geography, value: ScalarValue): GeoShape | undefined {
  const key = normalize(value);
  if (key === '') return undefined;
  return geography.shapes.find((shape) => shape.codes.includes(key));
}

/** The US tile for a postal code, state name or FIPS code, or undefined. */
export function matchTile(value: ScalarValue): UsTile | undefined {
  const shape = matchRegion(US_STATES, value);
  return shape === undefined ? undefined : US_TILES.find((tile) => tile.postal === shape.id);
}

export interface GeoFit {
  /** Uniform scale from geography units to pixels. */
  readonly scale: number;
  readonly translateX: number;
  readonly translateY: number;
  /** Value for a `<g transform>` holding the shape paths. */
  readonly transform: string;
  /** Geography coordinates to pixels. */
  project(x: number, y: number): Point;
}

/** Fits the geography into `rect`, centered, keeping its aspect ratio (scale rounded down to 2 decimals). */
export function fitGeography(geography: Geography, rect: Rect): GeoFit {
  const fit = Math.min(rect.width / geography.width, rect.height / geography.height);
  const scale = Math.max(0.01, Math.floor(fit * 100) / 100);
  const translateX = Math.round((rect.x + (rect.width - geography.width * scale) / 2) * 100) / 100;
  const translateY =
    Math.round((rect.y + (rect.height - geography.height * scale) / 2) * 100) / 100;
  return {
    scale,
    translateX,
    translateY,
    transform: `translate(${num(translateX)} ${num(translateY)}) scale(${num(scale)})`,
    project: (x, y) => [translateX + x * scale, translateY + y * scale],
  };
}
