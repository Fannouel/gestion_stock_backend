// utils/uniteConverter.ts

export function toBaseUnit(quantite: number, valeur_conversion: number): number {
  return Math.round(quantite * valeur_conversion);
}

export function fromBaseUnit(quantiteBase: number, valeur_conversion: number): number {
  return quantiteBase / valeur_conversion;
}

export function formatQuantite(quantiteBase: number, unite: {
  nom_unite: string;
  symbol: string;
  valeur_conversion: number;
}): string {
  const val = fromBaseUnit(quantiteBase, unite.valeur_conversion);
  return `${val % 1 === 0 ? val : val.toFixed(2)} ${unite.symbol}`;
}