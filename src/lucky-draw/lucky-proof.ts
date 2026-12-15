import { createHash } from 'node:crypto';
import { defaultClient, fetchBeacon } from 'drand-client';

const genesisMs = 1595431050000;
const periodMs = 30000;
export const chainHash =
  '8990e7a9aaed2ffed73dbd7092123d6f289930540d7651336225dc172e51b2ce';
const hash = (text: string) => createHash('sha256').update(text).digest('hex');

// Publish the commitment at least one full round before the selected round.
export const futureRound = (now: Date) =>
  Math.floor((now.getTime() - genesisMs) / periodMs) + 3;
export const roundTime = (round: number) =>
  new Date(genesisMs + (round - 1) * periodMs);
export const poolDigest = (numbers: number[]) => hash(JSON.stringify(numbers));

export async function verifiedRandomness(round: number) {
  const beacon = await fetchBeacon(defaultClient(), round);
  return beacon.randomness;
}

// Deterministic rejection sampling. All tickets have exactly the same probability.
export function selectWinner(
  id: string,
  numbers: number[],
  randomness: string,
) {
  if (!numbers.length) throw new Error('Empty ticket pool');
  const pool = poolDigest(numbers);
  const size = BigInt(numbers.length);
  const space = 1n << 256n;
  const limit = space - (space % size);
  for (let counter = 0; ; counter++) {
    const digest = hash([id, pool, randomness, counter].join(':'));
    const value = BigInt('0x' + digest);
    if (value < limit) return numbers[Number(value % size)];
  }
}
