const priceFormat = new Intl.NumberFormat("en-US");

export function formatPrice(price: number): string {
  return `$${priceFormat.format(price)}`;
}
