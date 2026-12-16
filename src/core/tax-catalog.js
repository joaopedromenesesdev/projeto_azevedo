/**
 * Catálogo oficial de tributação por produto BTG Pactual.
 * Fonte: "Tributação por Produto.pdf" (4 entidades, 17 produtos, 2 notas oficiais).
 * Módulo ES puro (sem dependência de DOM — compatível com browser e Node.js).
 */

export const BTG_ENTITIES = Object.freeze([
  'Banco BTG Pactual S.A.',
  'BTG Pactual C T V M S.A.',
  'BTGP Corretora de Seguros',
  'BTGP Vida e Prev SA',
]);

export const TAX_CATALOG_FOOTNOTES = Object.freeze([
  '* ISS sobre corretagem pode variar de 2% a 5%, conforme município de reconhecimento da receita (RJ ou SP) e nossos melhores esforços serão para tributar a 2%.',
  '** Mudanças nas regras tributárias podem ocorrer e serão comunicadas.',
]);

/**
 * 17 produtos oficiais extraídos integralmente de "Tributação por Produto.pdf".
 * Todas as taxas são armazenadas em fração decimal (ex.: 0.0065 = 0,65%).
 */
export const TAX_CATALOG = Object.freeze([
  // Banco BTG Pactual S.A. (12 produtos)
  Object.freeze({
    id: 'btg-cambio-operacoes',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Câmbio',
    produto: 'Operações de Câmbio',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0,
    total: 0.0465,
    issVariavelCorretagem: false,
    mappedCategoryId: null,
  }),
  Object.freeze({
    id: 'btg-rf-cdb',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Fixa',
    produto: 'CDB / CRI / CRA / LCI /LCA',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0,
    total: 0.0465,
    issVariavelCorretagem: false,
    mappedCategoryId: 'rf_terceiros',
  }),
  Object.freeze({
    id: 'btg-rf-coe',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Fixa',
    produto: 'COE',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0,
    total: 0.0465,
    issVariavelCorretagem: false,
    mappedCategoryId: 'coe',
  }),
  Object.freeze({
    id: 'btg-rf-debenture',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Fixa',
    produto: 'Debênture',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0,
    total: 0.0465,
    issVariavelCorretagem: false,
    mappedCategoryId: 'rf_terceiros',
  }),
  Object.freeze({
    id: 'btg-rf-titulos-publicos',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Fixa',
    produto: 'Títulos Públicos (NTN, LTN, LTF, etc)',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0,
    total: 0.0465,
    issVariavelCorretagem: false,
    mappedCategoryId: 'rf_btg',
  }),
  Object.freeze({
    id: 'btg-rf-colocacao',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Fixa',
    produto: 'Colocação/Distribuição de Título - Renda Fixa',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.05,
    total: 0.0965,
    issVariavelCorretagem: false,
    mappedCategoryId: 'rf_terceiros',
  }),
  Object.freeze({
    id: 'btg-rv-bmf',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Variável',
    produto: 'Corretagem BM&F',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: true,
    mappedCategoryId: 'renda_variavel',
  }),
  Object.freeze({
    id: 'btg-rv-bolsa',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Variável',
    produto: 'Corretagem Bolsa',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: true,
    mappedCategoryId: 'renda_variavel',
  }),
  Object.freeze({
    id: 'btg-rv-estruturada',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Variável',
    produto: 'Fee de opção estruturada',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.05,
    total: 0.0965,
    issVariavelCorretagem: false,
    mappedCategoryId: 'op_estruturadas',
  }),
  Object.freeze({
    id: 'btg-rv-oferta-publica',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Renda Variável',
    produto: 'Fee de Oferta Pública Ações',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.05,
    total: 0.0965,
    issVariavelCorretagem: false,
    mappedCategoryId: 'op_estruturadas',
  }),
  Object.freeze({
    id: 'btg-fundos-adm',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Fundos',
    produto: 'Taxa Adm Fundos',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: false,
    mappedCategoryId: 'fundos',
  }),
  Object.freeze({
    id: 'btg-fundos-rebate',
    entidade: 'Banco BTG Pactual S.A.',
    mercado: 'Fundos',
    produto: 'Rebate de Fundos',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: false,
    mappedCategoryId: 'fundos',
  }),

  // BTG Pactual C T V M S.A. (3 produtos)
  Object.freeze({
    id: 'ctvm-rv-bolsa',
    entidade: 'BTG Pactual C T V M S.A.',
    mercado: 'Renda Variável',
    produto: 'Corretagem Bolsa',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: true,
    mappedCategoryId: 'renda_variavel',
  }),
  Object.freeze({
    id: 'ctvm-rv-bmf',
    entidade: 'BTG Pactual C T V M S.A.',
    mercado: 'Renda Variável',
    produto: 'Corretagem BM&F',
    filial: 'RJ',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: true,
    mappedCategoryId: 'renda_variavel',
  }),
  Object.freeze({
    id: 'ctvm-rv-btc',
    entidade: 'BTG Pactual C T V M S.A.',
    mercado: 'Renda Variável',
    produto: 'Aluguel de Ações (BTC)',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.05,
    total: 0.0965,
    issVariavelCorretagem: false,
    mappedCategoryId: 'renda_variavel',
  }),

  // BTGP Corretora de Seguros (1 produto)
  Object.freeze({
    id: 'seguros-vida',
    entidade: 'BTGP Corretora de Seguros',
    mercado: 'Seguro de Vida',
    produto: 'Seguro de Vida',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.03,
    iss: 0.02,
    total: 0.0565,
    issVariavelCorretagem: false,
    mappedCategoryId: null,
  }),

  // BTGP Vida e Prev SA (1 produto)
  Object.freeze({
    id: 'prev-taxa-adm',
    entidade: 'BTGP Vida e Prev SA',
    mercado: 'Fundos',
    produto: 'Taxa Adm Previdência',
    filial: 'SP',
    pis: 0.0065,
    cofins: 0.04,
    iss: 0.02,
    total: 0.0665,
    issVariavelCorretagem: false,
    mappedCategoryId: null,
  }),
]);

function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getTaxItemById(id) {
  if (!id) return null;
  return TAX_CATALOG.find((item) => item.id === id) ?? null;
}

export function getTaxCatalogMarkets() {
  return [...new Set(TAX_CATALOG.map((item) => item.mercado))];
}

/**
 * Filtra o catálogo tributário por entidade, mercado, filial e/ou termo de busca.
 */
export function filterTaxCatalog(filters = {}) {
  const { entidade = '', mercado = '', filial = '', search = '' } = filters;
  const term = normalize(search);

  return TAX_CATALOG.filter((item) => {
    if (entidade && item.entidade !== entidade) return false;
    if (mercado && item.mercado !== mercado) return false;
    if (filial && item.filial !== filial) return false;
    if (term) {
      const hay = normalize(`${item.entidade} ${item.mercado} ${item.produto} ${item.filial}`);
      if (!hay.includes(term)) return false;
    }
    return true;
  });
}

/**
 * Retorna os produtos do catálogo PDF mais pertinentes para cada categoria da planilha.
 */
export function getTaxItemsForCategory(categoryId) {
  if (categoryId === 'rf_terceiros' || categoryId === 'rf_btg') {
    return TAX_CATALOG.filter((item) => item.mercado === 'Renda Fixa' && item.id !== 'btg-rf-coe');
  }
  if (categoryId === 'coe') {
    return TAX_CATALOG.filter((item) => item.id === 'btg-rf-coe');
  }
  if (categoryId === 'renda_variavel') {
    return TAX_CATALOG.filter((item) => item.mercado === 'Renda Variável');
  }
  if (categoryId === 'op_estruturadas') {
    return TAX_CATALOG.filter(
      (item) => item.id === 'btg-rv-estruturada' || item.id === 'btg-rv-oferta-publica',
    );
  }
  if (categoryId === 'fundos') {
    return TAX_CATALOG.filter((item) => item.mercado === 'Fundos');
  }
  return [];
}

/**
 * Resolve a alíquota efetiva de um produto do catálogo, aplicando a regra da nota *
 * (ISS sobre corretagem RJ 2% vs SP 5%) sem mutar o catálogo original.
 */
export function resolveCatalogTaxRate(itemOrId, issMunicipio = null) {
  const item = typeof itemOrId === 'string' ? getTaxItemById(itemOrId) : itemOrId;
  if (!item) return null;

  if (item.issVariavelCorretagem && (issMunicipio === 'RJ' || issMunicipio === 'SP')) {
    const iss = issMunicipio === 'SP' ? 0.05 : 0.02;
    const total = Number((item.pis + item.cofins + iss).toFixed(6));
    return {
      itemId: item.id,
      entidade: item.entidade,
      produto: item.produto,
      filial: issMunicipio,
      pis: item.pis,
      cofins: item.cofins,
      iss,
      total,
      issVariavelCorretagem: true,
    };
  }

  return {
    itemId: item.id,
    entidade: item.entidade,
    produto: item.produto,
    filial: item.filial,
    pis: item.pis,
    cofins: item.cofins,
    iss: item.iss,
    total: item.total,
    issVariavelCorretagem: item.issVariavelCorretagem,
  };
}
