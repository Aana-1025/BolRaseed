export function intent(raw) {
  const text = raw.normalize('NFKC').toLowerCase().trim().replace(/[.!?।]+$/u, '').trim();
  if (/^(?:yes|haan|han|ha|ji haan|जी हाँ|जी हां|हाँ|हां|हां जी|confirm|agree|सही है|ठीक है)$/u.test(text)) return 'yes';
  if (/^(?:no|nahi|nahin|नहीं|नही|decline|मना|मना करें)$/u.test(text)) return 'decline';
  if (/^(?:cancel|stop|रद्द|रद्द करें|रुको|band karo|बंद करो)$/u.test(text)) return 'cancel';
  if (/^(?:correct|correction|change|सुधार|बदलें|galat|गलत|theek karo|ठीक करो)$/u.test(text)) return 'correct';
  if (/^(?:revise|start correction|new version|नया संस्करण|फिर से समझौता|dobara samjhauta)$/u.test(text)) return 'revise';
  if (/^(?:repeat my statement|hear my statement|मेरा बयान सुनाएँ|अपना बयान सुनें)$/u.test(text)) return 'ownStatement';
  if (/^(?:leave|leave workspace|कार्यक्षेत्र छोड़ें)$/u.test(text)) return 'leave';
  if (/^(?:repeat|replay|dobara|दोबारा|फिर से|phir se|दोहराएं)$/u.test(text)) return 'repeat';
  if (/^(?:help|मदद|madad)$/u.test(text)) return 'help';
  if (/\b(?:balance|outstanding|baaki|baki)\b|बाकी|बकाया|कितने (?:पैसे|रुपये)/u.test(text)) return 'balance';
  if (/^(?:payment|record payment|भुगतान|paise mile)$/u.test(text)) return 'payment';
  if (/^(?:delivery|record delivery|डिलीवरी|काम जमा)$/u.test(text)) return 'delivery';
  return 'statement';
}
