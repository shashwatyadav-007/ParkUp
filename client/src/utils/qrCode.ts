// The smallest QR code: version 1, error correction level M, alphanumeric mode. That
// holds 20 characters, which is enough for a booking reference, the only thing encoded.
const SIZE = 21;
const DATA_CODEWORDS = 16;
const CHECK_CODEWORDS = 10;
const MAX_LENGTH = 20;
const CHARACTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

const toBits = (value: number, length: number) =>
  Array.from({ length }, (_, index) => (value >> (length - 1 - index)) & 1);

function encodeText(text: string): number[] {
  const values = Array.from(text, (character) => CHARACTERS.indexOf(character));
  if (text.length > MAX_LENGTH || values.includes(-1)) {
    throw new RangeError('This text does not fit into the QR code.');
  }
  const bits = [...toBits(0b0010, 4), ...toBits(text.length, 9)];
  for (let index = 0; index < values.length; index += 2) {
    const [first = 0, second] = values.slice(index, index + 2);
    bits.push(...(second === undefined ? toBits(first, 6) : toBits(first * 45 + second, 11)));
  }
  const capacity = DATA_CODEWORDS * 8;
  bits.push(...toBits(0, Math.min(4, capacity - bits.length)));
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let index = 0; index < bits.length; index += 8) {
    codewords.push(parseInt(bits.slice(index, index + 8).join(''), 2));
  }
  for (let padding = 0xec; codewords.length < DATA_CODEWORDS; padding ^= 0xec ^ 0x11) {
    codewords.push(padding);
  }
  return codewords;
}

/** Multiplies in the field GF(256) that QR codes use. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    product ^= ((b >> bit) & 1) * a;
  }
  return product;
}

/** Reed-Solomon check codewords, so that a damaged code can still be read. */
function checkCodewords(data: number[]): number[] {
  let generator = [1];
  let root = 1;
  for (let degree = 0; degree < CHECK_CODEWORDS; degree += 1) {
    const next = [...generator, 0];
    generator.forEach((coefficient, index) => {
      next[index + 1] = (next[index + 1] ?? 0) ^ multiply(coefficient, root);
    });
    generator = next;
    root = multiply(root, 2);
  }
  const remainder = [...data, ...Array<number>(CHECK_CODEWORDS).fill(0)];
  for (let index = 0; index < data.length; index += 1) {
    const factor = remainder[index] ?? 0;
    generator.forEach((coefficient, offset) => {
      remainder[index + offset] = (remainder[index + offset] ?? 0) ^ multiply(coefficient, factor);
    });
  }
  return remainder.slice(data.length);
}

/** Level M with mask 0, protected by its own error correction and the fixed pattern. */
function formatBits(): number[] {
  const format = 0b00_000;
  let remainder = format << 10;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((remainder >> bit) & 1) remainder ^= 0x537 << (bit - 10);
  }
  return toBits(((format << 10) | remainder) ^ 0x5412, 15);
}

/**
 * Encodes up to 20 capital letters, digits and hyphens.
 *
 * @returns rows of modules, where true is dark. It needs a light margin of 4 modules.
 * @throws {RangeError} if the text does not fit
 */
export function createQrCode(text: string): boolean[][] {
  const data = encodeText(text);
  const modules = Array.from({ length: SIZE }, () =>
    Array<boolean | undefined>(SIZE).fill(undefined),
  );
  const set = (row: number, column: number, isDark: boolean) => {
    const line = modules[row];
    if (line && column >= 0 && column < SIZE) line[column] = isDark;
  };

  // The three corner squares, each with its light border.
  for (const [top, left] of [
    [0, 0],
    [0, SIZE - 7],
    [SIZE - 7, 0],
  ] as const) {
    for (let row = -1; row <= 7; row += 1) {
      for (let column = -1; column <= 7; column += 1) {
        const ring = Math.max(Math.abs(row - 3), Math.abs(column - 3));
        set(top + row, left + column, ring !== 2 && ring !== 4);
      }
    }
  }
  for (let index = 8; index < SIZE - 8; index += 1) {
    set(6, index, index % 2 === 0);
    set(index, 6, index % 2 === 0);
  }

  // Both copies of the format, most significant bit first.
  const aroundCorner = [0, 1, 2, 3, 4, 5, 7, 8];
  formatBits().forEach((bit, index) => {
    const isDark = bit === 1;
    if (index < 8) set(8, aroundCorner[index] ?? 0, isDark);
    else set(aroundCorner[14 - index] ?? 0, 8, isDark);
    if (index < 7) set(SIZE - 1 - index, 8, isDark);
    else set(8, SIZE - 15 + index, isDark);
  });
  set(SIZE - 8, 8, true);

  // The data, in columns of two from the bottom right, alternately up and down.
  const bits = [...data, ...checkCodewords(data)].flatMap((codeword) => toBits(codeword, 8));
  let isUpward = true;
  for (let right = SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right -= 1;
    for (let step = 0; step < SIZE; step += 1) {
      const row = isUpward ? SIZE - 1 - step : step;
      for (const column of [right, right - 1]) {
        if (modules[row]?.[column] !== undefined) continue;
        const bit = bits.shift() ?? 0;
        const isMasked = (row + column) % 2 === 0;
        set(row, column, (bit === 1) !== isMasked);
      }
    }
    isUpward = !isUpward;
  }
  return modules.map((row) => row.map((isDark) => isDark === true));
}
