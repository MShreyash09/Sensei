// Earth's standard gravitational parameter in km³/s². Point satellite, no drag.
export function orbit(mass: number, radius: number) {
  if (
    !Number.isFinite(mass) ||
    !Number.isFinite(radius) ||
    mass <= 0 ||
    radius <= 0
  )
    throw new RangeError("Expected positive mass and radius");
  const km = 6371 * radius;
  const speed = Math.sqrt((398600.44 * mass) / km);
  return {
    speed,
    minutes: (2 * Math.PI * km) / speed / 60,
    gravity: (1000 * speed ** 2) / km,
  };
}
export function advance(angle: number, seconds: number, minutes: number) {
  // One second of animation represents 30 minutes in orbit.
  return (angle + (360 * seconds * 30) / minutes) % 360;
}
