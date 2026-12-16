import { describe, expect, it } from 'vitest';

import { createQrCode } from './qrCode';

// Read back correctly by an independent decoder (OpenCV 4.13) on 2026-12-16.
const VERIFIED = `
#######...#...#######
#.....#.#..#..#.....#
#.###.#..##...#.###.#
#.###.#....#..#.###.#
#.###.#.#####.#.###.#
#.....#..###..#.....#
#######.#.#.#.#######
.........#...........
#.#.#.#..#..#...#..#.
..........##....#.#.#
#.#...#.##.#..#.#...#
...##.....####..#..#.
##########.#..#.##...
........##....#.####.
#######.....#.....##.
#.....#..#....##..#..
#.###.#.#.#.#.##...##
#.###.#....#.#..##.#.
#.###.#.##.#.##.###.#
#.....#..#.###..#.###
#######.####.###.##.#`.trim();

describe('createQrCode', () => {
  it('produces the code that was verified with a decoder', () => {
    const drawn = createQrCode('PU-7K3M9QXD')
      .map((row) => row.map((isDark) => (isDark ? '#' : '.')).join(''))
      .join('\n');
    expect(drawn).toBe(VERIFIED);
  });

  it.each(['lower case', 'A'.repeat(21)])('refuses %s, which would not fit', (text) => {
    expect(() => createQrCode(text)).toThrow(RangeError);
  });
});
