// What nobody has to read in the lobby chat: rough words in English, Sinhala and Sinhala in English letters, a few in Tamil. They are covered, not refused.
// It catches what is common, never everything: that is what "Mute" and "Report" are for. To add a word, write it in small letters into one of the two lists.

/** Covered wherever a word begins like this. Letters that are doubled count once, so "fuuuck" is found too. */
const STEMS = `fuck motherfuck cunt whore slut bitch fagot pusy ashole bastard rapist porn wank retard bulshit
pakay huthth hutha huthi hutho huta huti huto huka hukan hukapan ponay wesi vesi keriy balige thambiya hambaya punda pundai thevidiya thevdiya
පකය පකයා හුත්ත හුත්ති හුත්තෝ හුත්තො හුකන හුකන්න හුකාපන් හුකහන් පොන්නය පොන්නයා වේසි වේසාවි කැරිය කැරියා කැරියෝ කැරි බැල්ලි පුකේ තම්බියා හම්බයා`.split(/\s+/);
/** Covered only as a whole word, because harmless words begin the same way. */
const WHOLE = new Set(`ass arse shit shits shitty dick dicks cock cocks fag fags twat nigger niggers nigga niggas rape raped kys puka kariya kariyo keri balli oththa පුක පුක් බැල්ලී`.split(/\s+/)); // left out on purpose: "Vesak", "Kariyawasam", "puke", "kari"

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const bare = t => t.toLowerCase().replace(/[.!?,;:]+$/, '').replace(/[0134579@$!]/g, c => LEET[c] || c).normalize('NFKD').replace(/[\u0300-\u036f\u200c\u200d]/g, '').normalize('NFC').replace(/[^\p{L}\p{M}]/gu, ''), once = t => t.replace(/([a-z])\1+/g, '$1');
const rows = STEMS.map(w => once(bare(w))).filter(w => w.length > 2);
export function rough(word) { if (!/\p{L}/u.test(word)) return false; /* a number is a number */ const b = bare(word); if (!b) return false; const two = b.replace(/([a-z])\1{2,}/g, '$1$1'); if (WHOLE.has(two) || WHOLE.has(b.replace(/([a-z])\1{2,}/g, '$1'))) return true; const o = once(b); return rows.some(w => o.startsWith(w)); }
/** The same text with *** in the place of every rough word, also of one that was written l e t t e r by letter. */
export const cover = t => t.replace(/(?<![\p{L}\p{M}])(?:[\p{L}@$!01345][\s.\-_*]+){2,}[\p{L}@$!01345](?![\p{L}\p{M}])/gu, s => (rough(s) ? '***' : s)).replace(/[^\s]+/g, s => (rough(s) ? '***' : s));
