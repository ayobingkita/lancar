// Hand-drawn ink sketches. Each stroke draws itself in when its page opens.
const ART = {
  chair: ['M42 14c14-5 30-4 34 3 2 9-1 24-3 38', 'M42 14c-2 12 1 30 3 42', 'M28 60c12-9 50-10 62-1 3 6-13 13-33 13-19 0-33-6-29-12Z', 'M33 68c-3 14-8 30-10 44', 'M57 73c1 12 1 27 2 41', 'M84 67c4 14 9 27 13 40'],
  bubbles: ['M14 28c3-18 62-22 68-3 5 17-14 30-36 28l-20 15 5-20C19 44 12 38 14 28Z', 'M62 66c4-13 46-15 50 1 3 10-5 19-14 20l4 17-18-15c-13 0-24-10-22-23Z', 'M31 33c10-1 22-1 33-2', 'M32 42c7 0 13 0 19-1'],
  cup: ['M24 52c20-4 46-4 66 0-1 30-10 52-32 53-22 1-33-22-34-53Z', 'M89 62c18-5 22 22-4 26', 'M18 111c24 8 58 8 84 0', 'M44 38c-8-10 9-14 1-27', 'M66 38c-8-10 9-14 1-27'],
  phone: ['M36 10c14-3 34-3 46 1 5 30 5 66 1 96-14 4-34 5-47 1-4-32-5-66 0-98Z', 'M50 20c6 1 12 1 18 0', 'M55 96c3 3 7 3 10 0', 'M92 34c8 7 9 20 1 29', 'M100 25c14 13 15 34 1 48'],
  book: ['M60 30C46 18 26 18 12 23c-1 24-1 48 1 72 17-6 34-4 47 7 13-11 30-13 47-7 2-24 2-48 1-72-14-5-34-5-48 7Z', 'M60 31c1 24 0 47 0 70', 'M23 40c10-2 19-1 27 4', 'M23 55c10-2 19-1 27 4', 'M72 43c8-4 17-6 26-4', 'M72 58c8-4 17-6 26-4'],
  pencil: ['M20 100l6-24 58-60c7-6 24 9 18 17L44 92Z', 'M74 27c7 3 13 9 17 17', 'M27 76c8 3 14 9 17 16', 'M20 100l11-3', 'M58 108c16-6 30 5 48-4'],
  spark: ['M60 12c3 26 11 40 44 46-32 5-41 18-44 48-4-30-13-43-45-48 33-6 42-20 45-46Z', 'M96 16c1 7 4 11 12 12-8 2-11 5-12 13-2-8-5-11-13-13 8-1 11-5 13-12Z'],
};

export function doodle(name, className = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `doodle ${className}`.trim());
  (ART[name] ?? ART.spark).forEach((d, i) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    path.style.setProperty('--i', i);
    svg.append(path);
  });
  return svg;
}
