export { intent } from './public/commands.js';

const wordValues = new Map();
for (const [value, words] of Object.entries({
  0: 'zero shunya शून्य', 1: 'one ek एक', 2: 'two do दो', 3: 'three teen तीन',
  4: 'four char chaar चार', 5: 'five panch paanch पांच पाँच', 6: 'six che chhe chhah छह छः',
  7: 'seven sat saat सात', 8: 'eight aath ath आठ', 9: 'nine nau nav नौ',
  10: 'ten das दस', 11: 'eleven gyarah ग्यारह', 12: 'twelve barah बारह',
  13: 'thirteen terah तेरह', 14: 'fourteen chaudah चौदह', 15: 'fifteen pandrah पंद्रह पन्द्रह',
  16: 'sixteen solah सोलह', 17: 'seventeen satrah सत्रह', 18: 'eighteen atharah अठारह',
  19: 'nineteen unnis उन्नीस', 20: 'twenty bees bis बीस', 21: 'ikkees इक्कीस',
  22: 'bais बाईस', 23: 'teis तेईस', 24: 'chaubees चौबीस', 25: 'pachis pachchis पच्चीस',
  26: 'chhabbis छब्बीस', 27: 'sattais सत्ताईस', 28: 'atthais अट्ठाईस',
  29: 'untis उनतीस', 30: 'thirty tees tis तीस', 31: 'ikattis इकतीस इकत्तीस',
  32: 'battis बत्तीस', 33: 'taintis तैंतीस', 34: 'chauntis चौंतीस', 35: 'paintis पैंतीस',
  36: 'chhattis छत्तीस', 37: 'saintis सैंतीस', 38: 'adhtis अड़तीस',
  39: 'untalis उनतालीस', 40: 'forty chalis chalees चालीस', 41: 'iktalis इकतालीस',
  42: 'bayalis बयालीस', 43: 'taintalis तैंतालीस', 44: 'chauvalis चवालीस',
  45: 'paintalis पैंतालीस', 46: 'chhiyalis छियालीस', 47: 'saintalis सैंतालीस',
  48: 'adtalis अड़तालीस', 49: 'unchas उनचास', 50: 'fifty pachas pachaas पचास',
  51: 'ikyavan इक्यावन', 52: 'bavan बावन', 53: 'tirpan तिरपन', 54: 'chauvan चौवन',
  55: 'pachpan पचपन', 56: 'chhappan छप्पन', 57: 'sattavan सत्तावन',
  58: 'atthavan अट्ठावन', 59: 'unsath उनसठ', 60: 'sixty saath साठ',
  61: 'iksath इकसठ', 62: 'basath बासठ', 63: 'tirsath तिरसठ', 64: 'chaunsath चौंसठ',
  65: 'painsath पैंसठ', 66: 'chhiyasath छियासठ', 67: 'sadsath सड़सठ',
  68: 'adsath अड़सठ', 69: 'unhattar उनहत्तर', 70: 'seventy sattar सत्तर',
  71: 'ikhattar इकहत्तर', 72: 'bahattar बहत्तर', 73: 'tihattar तिहत्तर',
  74: 'chauhattar चौहत्तर', 75: 'pachhattar पचहत्तर', 76: 'chhihattar छिहत्तर',
  77: 'sattattar सतहत्तर', 78: 'athhattar अठहत्तर अठत्तर', 79: 'unyasi उनासी उन्यासी',
  80: 'eighty assi अस्सी', 81: 'ikyasi इक्यासी', 82: 'bayasi बयासी',
  83: 'tirasi तिरासी', 84: 'chaurasi चौरासी', 85: 'pachasi पचासी',
  86: 'chhiyasi छियासी', 87: 'sattasi सतासी', 88: 'atthasi अट्ठासी',
  89: 'navasi नवासी', 90: 'ninety nabbe नव्वे नब्बे', 91: 'ikyanve इक्यानवे',
  92: 'banve बानवे', 93: 'tiranve तिरानवे', 94: 'chauranve चौरानवे',
  95: 'pachanve पचानवे', 96: 'chhiyanve chhiyanvey छियानवे', 97: 'sattanve सत्तानवे',
  98: 'atthanve अट्ठानवे', 99: 'ninyanve निन्यानवे'
})) for (const word of words.split(' ')) wordValues.set(word.normalize('NFC'), Number(value));

const scales = new Map([
  ['hundred', 100], ['sau', 100], ['सौ', 100],
  ['thousand', 1000], ['hazar', 1000], ['hazaar', 1000], ['हजार', 1000], ['हज़ार', 1000],
  ['lakh', 100000], ['lac', 100000], ['लाख', 100000]
]);
const connectors = new Set(['and', 'aur', 'और']);
const decimalWords = new Set(['point', 'decimal', 'दशमलव', 'पॉइंट']);
const englishTens = /^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)$/;
const workNames = {
  embroidery: /embroidery|embroider(?:ing|ed)?|kadhai|kadai|karhai|कढ़ाई|कढाई|कड़ाई|एम्ब्रॉयडरी|एंब्रॉयडरी|एंब्रायडरी/u,
  stitching: /stitch(?:ing|es)?|sewing|silai|silaai|सिलाई|स्टिचिंग/u,
  packing: /pack(?:ing|aging)?|पैकिंग|पैक/u,
  assembly: /assembl(?:y|ing)|असेंबली/u,
  beading: /bead(?:ing|work)|mot[iy]|मोती/u
};

function numericToken(token) {
  return wordValues.get(token) ?? (/^\d+$/.test(token || '') ? Number(token) : undefined);
}

function convertNumbers(text) {
  const tokens = text.trim().split(/\s+/);
  const result = [];
  for (let index = 0; index < tokens.length; index++) {
    const first = tokens[index];
    let current = numericToken(first);
    const leadingScale = scales.get(first);
    if (current === undefined && leadingScale !== 100) {
      result.push(first);
      continue;
    }
    current ??= 100;
    let total = 0;
    let scaled = Boolean(leadingScale);
    let canAdd = scaled || englishTens.test(first);
    let lastScale = leadingScale || Infinity;
    let decimal = '';
    while (index + 1 < tokens.length) {
      const next = tokens[index + 1];
      const scale = scales.get(next);
      const number = numericToken(next);
      if (scale && current < scale && (scale > lastScale || !scaled || total > 0 && scale < lastScale)) {
        if (scale === 100) current *= scale;
        else {
          total += current * scale;
          current = 0;
        }
        lastScale = scale;
        scaled = canAdd = true;
      } else if (connectors.has(next) && scaled && numericToken(tokens[index + 2]) !== undefined &&
          !scales.has(tokens[index + 3])) {
        index++;
        continue;
      } else if (number !== undefined && canAdd && (scaled ? number < lastScale : number < 10)) {
        current += number;
        canAdd = englishTens.test(next);
      } else if (decimalWords.has(next) && numericToken(tokens[index + 2]) !== undefined) {
        let fractional = tokens[++index + 1];
        decimal = String(numericToken(fractional));
        index++;
        while ((fractional = tokens[index + 1]) && numericToken(fractional) < 10) {
          decimal += numericToken(fractional);
          index++;
        }
        break;
      } else break;
      index++;
    }
    result.push(String(total + current) + (decimal ? '.' + decimal : ''));
  }
  return result.join(' ');
}

export function normalize(raw) {
  const text = raw.trim().replace(/[.!?।]+$/u, '').toLowerCase().normalize('NFKC')
    .replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966))
    .replace(/(\d),(?=\d{2,3}(?:,|\.|\s|$))/g, '$1')
    .replace(/(\d)\.(?=\s|$)/g, '$1')
    .replace(/(\d)\s*[-–—]\s*(?=\d)/g, '$1 or ')
    .replace(/(?<=\p{L})-(?=\p{L})/gu, ' ')
    .replace(/[-–—−]\s*(?=\d|\p{L})/gu, ' minus ')
    .replace(/₹|\brs\.?\s*(?=\d)|\binr\b|\brupees?\b|rup(?:aiye|aye|eya|ees|ye|iya)|रुपये|रुपए|रुपया|रुपयों/gu, ' rupee ')
    .replace(/पैसे|पैसा|\bpaise\b|\bpaisa\b/gu, ' paise ')
    .replace(/\b(?:pieces?|pcs|units?|items?)\b|पीसेस|पीस|नग/gu, ' pieces ')
    .replace(/[,;!?।:()]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  return convertNumbers(text);
}

const numberPattern = '(?:minus |negative |माइनस |ऋणात्मक )?\\d+(?:\\.\\d+)?';
const numbers = text => [...text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}.])${numberPattern}(?![\\p{L}\\p{N}.])`, 'gu'))]
  .map(match => match[0].replace(/^(?:minus|negative|माइनस|ऋणात्मक) /u, '-'));
const unique = values => [...new Set(values)];
const unitMarker = /per pieces|pieces (?:each|ke|ka|ko|के|का)|(?:har|each|every|prati|हर|प्रति) pieces|(?<!\p{L})(?:rate|ret|रेट|दर)(?!\p{L})|pieces per|\beach\s*$/gu;
const countMarker = /(?<![\p{L}])(?:quantity|count|qty|मात्रा|संख्या)(?!\p{L})/gu;
const totalMarker = /(?<![\p{L}])(?:total|kul|jod|कुल|टोटल|कुल मिलाकर)(?!\p{L})/gu;
const count = value => /^\d+$/.test(value ?? '') && Number.isSafeInteger(Number(value)) ? Number(value) : null;

export function paise(value) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value ?? '')) return null;
  const [whole, fractional = ''] = value.split('.');
  const amount = Number(whole) * 100 + Number(fractional.padEnd(2, '0'));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function moneyNumbers(text) {
  const split = text.match(new RegExp(`^(?:${numberPattern}) rupee(?: and| aur| और)? (?:${numberPattern}) paise$`, 'u'));
  const values = numbers(text);
  if (split && values.length === 2 && count(values[1]) < 100 && count(values[1]) !== null && count(values[0]) !== null) {
    return [`${values[0]}.${values[1].padStart(2, '0')}`];
  }
  if (values.length === 1 && /^\d+ paise$/.test(text) && count(values[0]) !== null) {
    const minor = count(values[0]);
    return [`${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, '0')}`];
  }
  return values;
}

const uncertainty = /\b(?:about|around|maybe|roughly|approximately|approx|lagbhag|karib|kareeb|shayad)\b|लगभग|करीब|क़रीब|शायद/u;

function assign(result, field, values, validate, scope = '') {
  const distinct = unique(values);
  if (distinct.length > 1 || distinct.length === 1 && uncertainty.test(scope)) {
    result.ambiguities.push(field);
    return;
  }
  if (!distinct.length) {
    result.missing.push(field);
    return;
  }
  const value = validate(distinct[0]);
  if (value === null) result.invalid.push(field);
  else result.fields[field] = value;
}

function parseTerms(text, result) {
  const scoped = text.split(totalMarker)[0];
  const parts = scoped.split(unitMarker);
  const firstMarker = scoped.match(unitMarker)?.[0].trim();
  const work = Object.entries(workNames).filter(([, pattern]) => pattern.test(scoped)).map(([name]) => name);
  assign(result, 'workType', work, value => value);
  let quantityText = parts[0];
  let rateText = parts.slice(1).join(' ').trim();
  if (firstMarker === 'per pieces' || firstMarker === 'each') {
    const moneySuffix = `(?:${numberPattern} rupee(?: (?:and |aur |और )?${numberPattern} paise)?|rupee ${numberPattern}|${numberPattern} paise)`;
    const match = quantityText.match(new RegExp(`(?:(?:${uncertainty.source}) )?${moneySuffix}\\s*$`, 'u'));
    if (match) {
      rateText = [match[0].trim(), rateText].filter(Boolean).join(' ');
      quantityText = quantityText.slice(0, match.index);
    }
  }
  quantityText = quantityText.replace(countMarker, ' ');
  const currencyWithoutRate = parts.length === 1 && /rupee|paise/.test(quantityText);
  if (currencyWithoutRate) {
    quantityText = [...quantityText.matchAll(new RegExp(`(${numberPattern}) pieces`, 'gu'))].map(match => match[1]).join(' ');
  }
  assign(result, 'quantity', numbers(quantityText), value => count(value) || null, quantityText);
  assign(result, 'ratePaise', moneyNumbers(rateText), paise, rateText);
  const totalParts = text.split(totalMarker).slice(1);
  if (totalParts.length && result.fields.quantity && result.fields.ratePaise) {
    const supplied = unique(moneyNumbers(totalParts.join(' '))).map(paise);
    if (supplied.length && (supplied.length !== 1 || supplied[0] !== result.fields.quantity * result.fields.ratePaise)) {
      delete result.fields.ratePaise;
      result.ambiguities.push('ratePaise');
    }
  }
}

const deliveryLabels = {
  delivered: /delivered|handed over|submitted|diye|die|diya|दिए|दिये|दिया|जमा|डिलीवर/gu,
  accepted: /accepted|accept|approved|manzur|manzoor|sweekar|स्वीकार|मंजूर|मंज़ूर|एक्सेप्ट|पास/gu,
  rejected: /rejected|reject|returned|kharej|kharij|खारिज|नामंजूर|रिजेक्ट|वापस/gu
};

function parseDelivery(text, result) {
  const values = { delivered: [], accepted: [], rejected: [] };
  const scope = { delivered: [], accepted: [], rejected: [] };
  const labels = Object.entries(deliveryLabels).flatMap(([field, pattern]) =>
    [...text.matchAll(pattern)].map(match => ({ field, start: match.index, end: match.index + match[0].length })))
    .sort((left, right) => left.start - right.start);
  if (labels.length) {
    const beginsWithLabel = !numbers(text.slice(0, labels[0].start)).length;
    for (const [index, label] of labels.entries()) {
      const adjacent = beginsWithLabel
        ? text.slice(label.end, labels[index + 1]?.start)
        : text.slice(labels[index - 1]?.end ?? 0, label.start);
      values[label.field].push(...numbers(adjacent));
      scope[label.field].push(adjacent);
    }
  }
  for (const [field, candidates] of Object.entries(values)) {
    assign(result, field, candidates, value => field === 'delivered' ? count(value) || null : count(value), scope[field].join(' '));
  }
}

export const slots = Object.freeze({
  statement: ['workType', 'quantity', 'ratePaise'],
  delivery: ['delivered', 'accepted', 'rejected'],
  payment: ['amountPaise']
});

export function extract(task, raw, slot) {
  const text = normalize(raw);
  const result = { fields: {}, missing: [], ambiguities: [], invalid: [] };
  if (task === 'payment' && /\b(?:not|never|unpaid|haven't|didn't|nahi|nahin)\b|नहीं|नही/u.test(text)) {
    result.invalid.push('amountPaise');
    return result;
  }
  if (slot) {
    if (slot === 'workType') {
      assign(result, slot, Object.entries(workNames).filter(([, pattern]) => pattern.test(text)).map(([name]) => name), value => value);
    } else {
      const money = slot === 'ratePaise' || slot === 'amountPaise';
      const values = money ? moneyNumbers(text.replace(unitMarker, '').trim()) : numbers(text);
      assign(result, slot, values, money ? paise : value => slot === 'quantity' || slot === 'delivered' ? count(value) || null : count(value), text);
    }
  } else if (task === 'statement') parseTerms(text, result);
  else if (task === 'delivery') parseDelivery(text, result);
  else if (task === 'payment') assign(result, 'amountPaise', moneyNumbers(text.replace(/\s+(?:mile|mila|received|मिले|मिला)$/u, '')), paise, text);
  return result;
}
