/**
 * Cenário de exemplo oficial extraído de "Acompanhamento de Produção -  João.xlsx":
 * - Renda Fixa Terceiros: Valor 1.000.000,00 × Fee 2% -> Assessor = 4.576,80
 * - Renda Variável: Valor 100.000,00 × Corretagem 0,5% -> Assessor = 104,552
 * - Total Consolidado (aba Resultado): 4.681,352
 */

export function createSampleOperations(year = '2026') {
  const safeYear = String(year || '2026').match(/\b(20\d{2})\b/)?.[1] ?? '2026';
  return [
    {
      id: 'sample-rf-terceiros-1',
      categoryId: 'rf_terceiros',
      cliente: 'Cliente Exemplo RF',
      produto: 'CDB / CRI / CRA / LCI /LCA',
      taxCatalogId: 'btg-rf-cdb',
      issMunicipio: null,
      data: `${safeYear}-12-16`,
      valor: 1000000,
      taxa: 0.02,
    },
    {
      id: 'sample-rv-1',
      categoryId: 'renda_variavel',
      cliente: 'Cliente Exemplo RV',
      produto: 'Corretagem Bolsa',
      taxCatalogId: 'btg-rv-bolsa',
      issMunicipio: 'RJ',
      data: `${safeYear}-12-16`,
      valor: 100000,
      taxa: 0.005,
    },
  ];
}
