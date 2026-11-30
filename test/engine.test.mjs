import assert from 'node:assert/strict';
import test from 'node:test';
import { extract, intent, paise } from '../parser.mjs';
import { compare, potential } from '../engine.mjs';

const statement = speech => extract('statement', speech);

test('canonical material terms match across Hindi, Hinglish and Indian English', () => {
  const inputs = [
    '100 pieces embroidery karne hain, har piece ke 8 rupaye.',
    '१०० पीस कढ़ाई, हर पीस के आठ रुपये',
    'one hundred embroidery pieces at eight rupees per piece',
    '100 pieces embroidery, rate ₹8 per piece, total 800 rupees'
  ];
  for (const input of inputs) {
    assert.deepEqual(statement(input), {
      fields: { workType: 'embroidery', quantity: 100, ratePaise: 800 },
      missing: [], ambiguities: [], invalid: []
    }, input);
  }
});

test('accepts decimal, spoken fractions expressed as paise, and Indian number scales', () => {
  for (const input of [
    'thirty-seven stitching pieces at twelve rupees and fifty paise per piece',
    '३७ पीस सिलाई, हर पीस के १२.५० रुपये',
    '37 stitching pieces at twelve point five zero rupees per piece',
    '37 stitching pieces rate 12.50'
  ]) assert.deepEqual(statement(input).fields, { workType: 'stitching', quantity: 37, ratePaise: 1250 }, input);
  assert.equal(statement('ek hazaar do sau bees packing pieces rate 7').fields.quantity, 1220);
  assert.equal(statement('1,00,000 pieces packing rate 5').fields.quantity, 100000);
  assert.equal(statement('50 packing pieces rate 80 paise.').fields.ratePaise, 80);
});

test('refuses to infer rates, choose conflicting values, infer work type, or round away precision', () => {
  assert.deepEqual(statement('100 pieces embroidery, total 800 rupees').missing, ['ratePaise']);
  assert.deepEqual(statement('100 pieces embroidery at 800 rupees').missing, ['ratePaise']);
  assert.deepEqual(statement('100 pieces embroidery rate 8 or 80 rupees').ambiguities, ['ratePaise']);
  assert.deepEqual(statement('100 pieces embroidery rate maybe 8 rupees').ambiguities, ['ratePaise']);
  const repeatedUnit = statement('100 embroidery pieces at ₹8 per piece or ₹10 per piece');
  assert.deepEqual(repeatedUnit.fields, { workType: 'embroidery', quantity: 100 });
  assert.deepEqual(repeatedUnit.ambiguities, ['ratePaise']);
  assert.deepEqual(statement('100 embroidery pieces at about ₹8 per piece').ambiguities, ['ratePaise']);
  assert.deepEqual(statement('100 pieces embroidery rate 8, total 1000 rupees').ambiguities, ['ratePaise']);
  assert.deepEqual(statement('100 pieces stitching or embroidery rate 8').ambiguities, ['workType']);
  assert.deepEqual(statement('100 pieces rate 8').missing, ['workType']);
  assert.deepEqual(statement('100 pieces packing rate 8.005').invalid, ['ratePaise']);
  assert.deepEqual(statement('0 pieces packing rate -5').invalid, ['quantity', 'ratePaise']);
  assert.deepEqual(statement('1.5 pieces packing rate 5').invalid, ['quantity']);
  assert.equal(paise('90071992547409.92'), null);
  assert.throws(() => potential({ quantity: Number.MAX_SAFE_INTEGER, ratePaise: 2 }), /exceeds/);
});

test('delivery, payment and speech intents preserve explicit values', () => {
  for (const input of ['100 pieces diye, 96 accept hue aur 4 reject hue.',
    'Delivered 100 pieces, accepted 96, rejected 4',
    'सौ पीस दिए, छियानवे स्वीकार हुए और चार रिजेक्ट हुए']) {
    assert.deepEqual(extract('delivery', input).fields, { delivered: 100, accepted: 96, rejected: 4 });
  }
  assert.deepEqual(extract('delivery', 'delivered 37, accepted 37').missing, ['rejected']);
  assert.deepEqual(extract('delivery', 'delivered about 100, accepted 96, rejected 4').ambiguities, ['delivered']);
  for (const input of ['720 rupaye mile.', 'seven hundred and twenty rupees received', 'सात सौ बीस रुपये मिले']) {
    assert.equal(extract('payment', input).fields.amountPaise, 72000);
  }
  for (const input of ['0 rupees', '-7 rupees', '4.001 rupees']) assert.deepEqual(extract('payment', input).invalid, ['amountPaise']);
  assert.deepEqual(extract('payment', '400 or 500 rupees').ambiguities, ['amountPaise']);
  assert.deepEqual(extract('payment', 'I did not receive 720 rupees').invalid, ['amountPaise']);
  assert.equal(intent('हाँ।'), 'yes');
  assert.equal(intent('yes maybe'), 'statement');
  assert.equal(intent('Mere kitne paise baaki hain?'), 'balance');
});

test('mismatch compares material terms even when expected earnings are equal', () => {
  const terms = { workType: 'embroidery', quantity: 100, ratePaise: 800 };
  assert.deepEqual(compare(terms, { ...terms, ratePaise: 1000 }), {
    differences: ['ratePaise'], totals: { contractor: 80000, worker: 100000 }, deltaPaise: 20000
  });
  assert.deepEqual(compare(terms, { ...terms, quantity: 80, ratePaise: 1000 }), {
    differences: ['quantity', 'ratePaise'], totals: { contractor: 80000, worker: 80000 }, deltaPaise: 0
  });
  assert.deepEqual(compare(terms, { ...terms, workType: 'stitching' }).differences, ['workType']);
});
