// Where the coin and the number of a price go. No Phaser.

/** How much of the coin picture's width the drawn disc covers (`coin.svg`: the rest is empty margin). */
const DISC = 103 / 120;

export interface PriceSlots {
  /** Where the middle of the coin and of the number go, from the middle of the price. */
  coin: number;
  label: number;
}

/** One or two digits stay in the places a shop set for them (`short`); anything wider (three digits, "1K") would run
 *  into the coin there, so the pair is centred side by side instead, `gap` apart, however long it is. */
export function priceSlots(price: string, coinWidth: number, labelWidth: number, gap: number, short: PriceSlots): PriceSlots {
  if (/^\d{1,2}$/.test(price)) return short;
  const disc = coinWidth * DISC;
  const left = -(disc + gap + labelWidth) / 2;
  return { coin: left + disc / 2, label: left + disc + gap + labelWidth / 2 };
}
