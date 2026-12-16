import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TAX_CATALOG,
  filterTaxCatalog,
  getTaxItemsForCategory,
  resolveCatalogTaxRate,
} from '../src/core/tax-catalog.js';

test('tax-catalog: Seguro de Vida possui COFINS 3% e Total 5,65%', () => {
  const [seguro] = filterTaxCatalog({ entidade: 'BTGP Corretora de Seguros' });
  assert.equal(seguro.produto, 'Seguro de Vida');
  assert.equal(seguro.cofins, 0.03);
  assert.equal(seguro.total, 0.0565);
});

test('tax-catalog: filtra produtos pertinentes por categoria da planilha', () => {
  assert.ok(getTaxItemsForCategory('rf_terceiros').some((i) => i.id === 'btg-rf-colocacao'));
  assert.equal(getTaxItemsForCategory('coe').length, 1);
  assert.ok(getTaxItemsForCategory('renda_variavel').some((i) => i.id === 'ctvm-rv-btc'));
});

test('tax-catalog: resolveCatalogTaxRate não altera itens não-corretagem ao passar município', () => {
  const cdb = resolveCatalogTaxRate('btg-rf-cdb', 'SP');
  assert.equal(cdb.total, 0.0465);
  assert.equal(cdb.filial, 'RJ');
  assert.equal(TAX_CATALOG.find((i) => i.id === 'btg-rv-bolsa').iss, 0.02);
});
