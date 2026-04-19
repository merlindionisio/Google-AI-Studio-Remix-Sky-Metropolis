export function formatMoney(amount: number): string {
  if (Math.abs(amount) < 1000) return `$${amount.toFixed(0)}`;
  
  const units = ["", "k", "M", "B", "T", "AA", "AB", "AC", "AD", "AE"];
  const order = Math.floor(Math.log10(Math.abs(amount)) / 3);
  
  if (order < units.length) {
    const unitName = units[order];
    const scaled = amount / Math.pow(10, order * 3);
    return `$${scaled.toFixed(2)}${unitName}`;
  }
  
  return `$${amount.toExponential(2)}`;
}

export function formatPopulation(pop: number): string {
  if (pop < 1000) return pop.toString();
  const units = ["", "k", "M", "B"];
  const order = Math.floor(Math.log10(pop) / 3);
  const unitName = units[order];
  const scaled = pop / Math.pow(10, order * 3);
  return `${scaled.toFixed(1)}${unitName}`;
}
