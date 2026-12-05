import { gridDisk, latLngToCell } from "h3-js";

const H3_RESOLUTION = 6;

export const getH3Index = (lat, lng, resolution = H3_RESOLUTION) =>
  latLngToCell(lat, lng, resolution);

export const getNeighbouringCells = (h3Index, radius = 1) =>
  gridDisk(h3Index, radius);
