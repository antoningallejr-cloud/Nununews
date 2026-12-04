import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguage, isWrongLanguage } from '../src/language.js';

test('pozná češtinu, angličtinu a španělštinu', () => {
  assert.equal(detectLanguage('Vědci v Brně vyvinuli nový způsob, jak čistit vodu pro domácnosti.'), 'cs');
  assert.equal(detectLanguage('The city opened a new park with trees and a lake for the families.'), 'en');
  assert.equal(detectLanguage('La ciudad abrió un parque nuevo con árboles para las familias del barrio.'), 'es');
});

test('české shrnutí u anglického článku je špatně', () => {
  assert.equal(isWrongLanguage('Vědci objevili nový druh žáby, který je v lese.', 'en'), true);
});

test('správný jazyk nebo nejasný text nevadí', () => {
  assert.equal(isWrongLanguage('The city opened a new park for the families.', 'en'), false);
  assert.equal(isWrongLanguage('NASA Artemis', 'cs'), false);
});
