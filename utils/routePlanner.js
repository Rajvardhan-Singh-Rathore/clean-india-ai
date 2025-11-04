// utils/routePlanner.js
export function planRouteGreedy(points) {
  if (!points.length) return [];

  const route = [];
  const visited = new Set();
  let current = points[0];
  route.push(current.id);
  visited.add(current.id);

  while (route.length < points.length) {
    let nearest = null;
    let nearestDist = Infinity;

    for (const p of points) {
      if (visited.has(p.id)) continue;
      const d = Math.sqrt(
        Math.pow(current.lat - p.lat, 2) + Math.pow(current.lon - p.lon, 2)
      );
      if (d < nearestDist) {
        nearestDist = d;
        nearest = p;
      }
    }

    if (!nearest) break;
    route.push(nearest.id);
    visited.add(nearest.id);
    current = nearest;
  }

  return route;
}
