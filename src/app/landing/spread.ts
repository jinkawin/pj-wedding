/** A steady "random" number between 0 and 1 for each index, the same on every render. */
export const spread = (index: number, salt: number) => (Math.sin((index + 1) * salt) + 1) / 2
