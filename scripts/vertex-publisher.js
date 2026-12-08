/**
 * OmniConverter Auto-Publisher — Complete Permanent Rewrite
 * Fixes: missing rebuild_blog_data.js, stale model names, variable scope errors,
 * header row keyword injection, and all runtime crashes.
 */

const { GoogleGenAI } = require('@google/genai');
let google = null;
try {
  google = require('googleapis').google;
} catch (e) {
  // Optional on environments without googleapis installed
}
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { generateArticleHeroImage } = require('./blog-image-generator');

// Global Date & Year - available across all functions and template scopes permanently
const today = new Date().toISOString().split('T')[0];
const year = new Date().getFullYear();

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function slugify(text) {
  return text.toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .trim();
}

function sanitizeLatexMath(text) {
  if (!text) return text;
  let s = text;
  // Convert fractions \frac{a}{b} -> (a / b)
  while (/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/.test(s)) {
    s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1 / $2)');
  }
  // Convert delimiters
  s = s.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')');
  s = s.replace(/\\left\[/g, '[').replace(/\\right\]/g, ']');
  // Convert formatting
  s = s.replace(/\\mathbf\s*\{([^{}]+)\}/g, '<strong>$1</strong>');
  s = s.replace(/\\text\s*\{([^{}]+)\}/g, '$1');
  // Convert symbols
  s = s.replace(/\\times\b/g, '×');
  s = s.replace(/\\div\b/g, '÷');
  s = s.replace(/\\approx\b/g, '≈');
  s = s.replace(/\\pm\b/g, '±');
  s = s.replace(/\\cdot\b/g, '·');
  s = s.replace(/\\thrice\b/g, '×');
  s = s.replace(/\\Delta\b/g, 'Δ');
  // Subscripts & Superscripts inside formulas
  s = s.replace(/([A-Za-z0-9])_\{([^{}]+)\}/g, '$1<sub>$2</sub>');
  s = s.replace(/([A-Za-z0-9])\^\{([^{}]+)\}/g, '$1<sup>$2</sup>');
  s = s.replace(/([A-Za-z0-9])\^([0-9]+)/g, '$1<sup>$2</sup>');
  // Strip LaTeX math delimiters $$...$$ and \( \)
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  s = s.replace(/\\\(/g, '').replace(/\\\)/g, '');
  // Strip inline $...$ wrappers if they wrap math formulas
  s = s.replace(/\$([^\$\n]+?)\$/g, (m, p1) => {
    if (/^\d[\d,\.]*$/.test(p1.trim())) return `$${p1}`;
    return p1;
  });
  s = s.replace(/\\\$/g, '$');

  // Convert any accidental "— Error: +0.2%" into positive accuracy phrases
  s = s.replace(/—\s*Error:\s*(\+|-)?(\d+(?:\.\d+)?%)/gi, (m, sign, pct) => {
    const num = parseFloat(pct);
    const acc = (100 - num).toFixed(1).replace(/\.0$/, '');
    return `, ${acc}% accurate`;
  });
  s = s.replace(/<em>The Error:<\/em>/g, '<em>The Common Mistake:</em>');

  return s;
}

const _formatDisplayKw = (str) => (str || '')
  .replace(/\b\w/g, l => l.toUpperCase())
  .replace(/\b(Usd|Gbp|Aud|Eur|Vnd|Jpy|Inr|Krw|Idr|Try|Cad)\b/g, m => m.toUpperCase())
  .replace(/\bKg\b/g, 'kg')
  .replace(/\bLbs\b/g, 'lbs')
  .replace(/\bMl\b/g, 'mL')
  .replace(/\bTo\b/g, 'to')
  .replace(/\bIn\b/g, 'in');

// Unit synonym map — normalize variant spellings to canonical forms
const UNIT_SYNONYMS = {
  'fahrenheit': 'f', 'celsius': 'c', 'centigrade': 'c', 'kelvin': 'k',
  'kilogram': 'kg', 'kilograms': 'kg', 'kilo': 'kg', 'kilos': 'kg',
  'pound': 'lb', 'pounds': 'lb', 'lbs': 'lb',
  'gram': 'g', 'grams': 'g',
  'ounce': 'oz', 'ounces': 'oz',
  'stone': 'st', 'stones': 'st',
  'litre': 'l', 'litres': 'l', 'liter': 'l', 'liters': 'l',
  'milliliter': 'ml', 'milliliters': 'ml', 'millilitre': 'ml', 'millilitres': 'ml',
  'gallon': 'gal', 'gallons': 'gal',
  'cup': 'cup', 'cups': 'cup',
  'teaspoon': 'tsp', 'teaspoons': 'tsp',
  'tablespoon': 'tbsp', 'tablespoons': 'tbsp',
  'mile': 'mi', 'miles': 'mi', 'mph': 'mi',
  'kilometer': 'km', 'kilometers': 'km', 'kilometre': 'km', 'kilometres': 'km', 'kmh': 'km', 'kph': 'km',
  'meter': 'm', 'meters': 'm', 'metre': 'm', 'metres': 'm',
  'foot': 'ft', 'feet': 'ft',
  'inch': 'in', 'inches': 'in',
  'psi': 'psi', 'bar': 'bar',
  'dollar': 'usd', 'dollars': 'usd', 'usd': 'usd',
  'euro': 'eur', 'euros': 'eur',
  'pound': 'gbp', 'gbp': 'gbp',
  'aud': 'aud', 'vnd': 'vnd', 'krw': 'krw',
};

const STOP_WORDS = new Set([
  // Articles & prepositions
  'a','an','the','to','in','is','of','for','into','how','many',
  'much','what','convert','from','are','does','between','and','or',
  'i','my','do','get','make','use','with','at','by','as','on',
  // Time units used as connectors (e.g. "miles per hour")
  'per','hour','hours','minute','minutes','second','seconds',
  // Generic SEO filler words that don't change the topic
  'conversion','converting','converted','converts',
  'guide','guides','calculator','calculate','calculation','calculations',
  'chart','charts','table','tables','formula','formulas',
  'complete','quick','easy','simple','free','online','fast',
  'exact','accurate','official','standard','reference',
  'vs','versus','compared','comparison','difference',
  'step','steps','way','ways','method','methods',
  'learn','know','find','check','see','understand',
]);

function getTopicSignature(text) {
  let s = text.toLowerCase();
  s = s.replace(/[\/\\_-]/g, ' ');
  s = s.replace(/[^a-z0-9\s]/g, ' ');

  // Separate numbers from letters (e.g. 170lbs -> 170 lbs, 100f -> 100 f, 1/3 -> 1 3)
  s = s.replace(/([0-9]+)([a-z]+)/g, '$1 $2').replace(/([a-z]+)([0-9]+)/g, '$1 $2');

  // Strip filler words, articles, and generic converter suffixes
  s = s.replace(/\b(a|an|the|of|for|to|in|into|is|as|at|by|per|from|and|or|how|many|much|what|is what|equal|equals|conversion|converter|calculator|calculate|converting|converted|guide|steps|formula|difference|today|now|en|para|em|de|von|zu|auf|im)\b/g, ' ');

  // Standardize number words
  s = s.replace(/\bone\b/g, '1')
       .replace(/\btwo\b/g, '2')
       .replace(/\bthree\b/g, '3')
       .replace(/\bfour\b/g, '4')
       .replace(/\bfive\b/g, '5')
       .replace(/\bsix\b/g, '6')
       .replace(/\bseven\b/g, '7')
       .replace(/\beight\b/g, '8')
       .replace(/\bnine\b/g, '9')
       .replace(/\bten\b/g, '10')
       .replace(/\bhalf\b/g, '1 2')
       .replace(/\bquarter\b/g, '1 4')
       .replace(/\bthird\b/g, '3');

  // Standardize units & currencies
  const unitMap = [
    [/\b(fahrenheit|deg f|degrees f|degree f)\b/g, 'f'],
    [/\b(celsius|centigrade|celcius|deg c|degrees c|degree c)\b/g, 'c'],
    [/\b(kilograms|kilogram|kilos|kilo)\b/g, 'kg'],
    [/\b(pounds|pound|lbs|lb)\b/g, 'lbs'],
    [/\b(stones|stone|st)\b/g, 'stone'],
    [/\b(grams|gram|g)\b/g, 'g'],
    [/\b(ounces|ounce|oz)\b/g, 'oz'],
    [/\b(milliliters|milliliter|millilitres|millilitre)\b/g, 'ml'],
    [/\b(liters|liter|litres|litre|l)\b/g, 'liters'],
    [/\b(quarts|quart|qt)\b/g, 'quart'],
    [/\b(gallons|gallon|gal)\b/g, 'gallon'],
    [/\b(cups|cup)\b/g, 'cup'],
    [/\b(teaspoons|teaspoon|tsp)\b/g, 'tsp'],
    [/\b(tablespoons|tablespoon|tbsp)\b/g, 'tbsp'],
    [/\b(fluid ounces|fluid ounce|fl oz)\b/g, 'fl oz'],
    [/\b(meters|meter|metres|metre|mtr|m)\b/g, 'meter'],
    [/\b(centimeters|centimeter|centimetres|centimetre)\b/g, 'cm'],
    [/\b(millimeters|millimeter|millimetres|millimetre)\b/g, 'mm'],
    [/\b(inches|inch|in)\b/g, 'inch'],
    [/\b(feet|foot|ft)\b/g, 'feet'],
    [/\b(yards|yard|yd)\b/g, 'yard'],
    [/\b(miles|mile)\b/g, 'miles'],
    [/\b(kilometers|kilometer|kilometres|kilometre|km)\b/g, 'km'],
    [/\b(miles per hour)\b/g, 'mph'],
    [/\b(kilometers per hour)\b/g, 'kmh'],
    [/\b(pounds per square inch)\b/g, 'psi'],
    [/\b(bars|bar)\b/g, 'bar'],
    [/\b(australian dollars|australian dollar|aussie dollar|aussie dollars)\b/g, 'aud'],
    [/\b(us dollars|us dollar|american dollar|american dollars|dollars|dollar)\b/g, 'usd'],
    [/\b(british pounds|british pound|pound sterling|pounds sterling)\b/g, 'gbp'],
    [/\b(korean won|krw)\b/g, 'won'],
    [/\b(turkish lira|try)\b/g, 'lira'],
    [/\b(indonesian rupiah|idr)\b/g, 'rupiah'],
    [/\b(japanese yen|jpy)\b/g, 'yen'],
    [/\b(euros|euro)\b/g, 'eur'],
    [/\b(canadian dollars|canadian dollar)\b/g, 'cad'],
    [/\b(egyptian pounds|egyptian pound)\b/g, 'egp'],
    [/\b(time zones|time zone|timezones|timezone)\b/g, 'timezone']
  ];

  for (const [pattern, replacement] of unitMap) {
    s = s.replace(pattern, replacement);
  }

  // Tokenize, sort, dedupe
  const tokens = [...new Set(s.split(/\s+/).filter(t => t.length > 0))].sort();
  return tokens.join('-');
}

function fetchUrl(url, redirects) {
  if (redirects === undefined) redirects = 8;
  return new Promise((resolve, reject) => {
    if (redirects === 0) return reject(new Error('Too many redirects'));
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchUrl(res.headers.location, redirects - 1).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function getUnsplashPhoto(query, accessKey, usedPhotoIds = new Set()) {
  return new Promise((resolve) => {
    // Curated high-res unique backup photos across multiple domains
    const fallbackList = [
      'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1200&q=80'
    ];

    function pickFallback() {
      for (const fb of fallbackList) {
        const idMatch = fb.match(/photo-([a-zA-Z0-9_-]+)/);
        const id = idMatch ? idMatch[1] : fb;
        if (!usedPhotoIds.has(id)) {
          return fb;
        }
      }
      return fallbackList[0];
    }

    if (!accessKey) return resolve(pickFallback());

    // Request up to 10 photos per query so we have choices if top results were already used
    const searchUrl = `https://api.unsplash.com/search/photos?page=1&per_page=10&query=${encodeURIComponent(query)}&client_id=${accessKey}`;
    https.get(searchUrl, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.results && parsed.results.length > 0) {
            // Find the first result whose ID hasn't been used in any existing article
            for (const item of parsed.results) {
              const photoId = item.id;
              const photoUrl = item.urls && (item.urls.regular || item.urls.full);
              if (photoUrl) {
                const idMatch = photoUrl.match(/photo-([a-zA-Z0-9_-]+)/);
                const extractedId = idMatch ? idMatch[1] : photoId;
                if (!usedPhotoIds.has(photoId) && !usedPhotoIds.has(extractedId)) {
                  console.log(`[OK] Selected unique Unsplash photo ID: ${photoId}`);
                  return resolve(photoUrl);
                }
              }
            }
            console.warn('[Notice] All top Unsplash results for this query were already used on the site. Using unused fallback.');
          }
        } catch (e) {}
        resolve(pickFallback());
      });
    }).on('error', () => resolve(pickFallback()));
  });
}

// ─── REBUILD blog-data.js AND sitemap.xml INLINE ─────────────────────────────

function rebuildBlogData(protectedHashesBefore = undefined) {
  let activeSnapshot = protectedHashesBefore;
  if (activeSnapshot === undefined) {
    activeSnapshot = snapshotProtectedFiles(process.cwd(), {
      trustedBaseline: TRUSTED_PROTECTED_BASELINE_HASHES
    });
  } else if (!(activeSnapshot instanceof Map) || activeSnapshot.size < 61) {
    throw new Error('[P0_INVALID_PROTECTED_SNAPSHOT] rebuildBlogData requires a verified protected-file snapshot Map (>= 61 entries) or undefined to auto-create one.');
  }
  verifyProtectedFilesIntact(activeSnapshot, process.cwd(), 'REBUILD_BLOG_DATA_ENTRY');

  const today = new Date().toISOString().split('T')[0];
  const year = new Date().getFullYear();

  // Specific publication timestamps to guarantee exact chronological order (newest first)
  const KNOWN_TIMESTAMPS = {
    '95-usd-to-gbp': '2026-10-05T12:07:34Z',
    '95-usd-a-gbp': '2026-10-05T12:07:34Z',
    '95-usd-in-gbp': '2026-10-05T12:07:34Z',
    '95-usd-para-gbp': '2026-10-05T12:07:34Z',
    '1500-usd-to-aud': '2026-10-05T00:16:47Z',
    '1500-usd-a-aud': '2026-10-05T00:16:47Z',
    '1500-usd-in-aud': '2026-10-05T00:16:47Z',
    '1500-usd-para-aud': '2026-10-05T00:16:47Z',
    '1-bigha-in-square-feet': '2026-10-05T00:05:00Z',
    '1-crore-in-millions': '2026-10-05T00:04:00Z',
    '1-gaj-in-square-feet': '2026-10-05T00:03:00Z',
    '1-guntha-in-sq-ft': '2026-10-05T00:02:00Z',
    '1-tola-in-grams': '2026-10-05T00:01:00Z'
  };

  const CATEGORY_TRANSLATIONS = {
    es: {
      'Kitchen & Culinary': 'Cocina y Culinaria',
      'Currency & Forex': 'Divisas y Forex',
      'Volume & Geometry': 'Volumen y Geometría',
      'Weight & Mass': 'Peso y Masa',
      'Temperature & Cooking': 'Temperatura y Cocina',
      'Length & Distance': 'Longitud y Distancia',
      'Conversion Guide': 'Guías de Conversión',
      'Product & Tech': 'Tecnología y Datos',
      'File & Media Tools': 'Archivos y Herramientas',
      'Indian Units & Land': 'Unidades Indias y Tierra',
      'author': 'Equipo Editorial OmniConverter',
      'readTime': '4 min de lectura',
      'dirTitle': 'Directorio Completo de Guías de Conversión'
    },
    de: {
      'Kitchen & Culinary': 'Küche & Kulinarik',
      'Currency & Forex': 'Währung & Devisen',
      'Volume & Geometry': 'Volumen & Geometrie',
      'Weight & Mass': 'Gewicht & Masse',
      'Temperature & Cooking': 'Temperatur & Kochen',
      'Length & Distance': 'Länge & Distanz',
      'Conversion Guide': 'Umrechnungsratgeber',
      'Product & Tech': 'Technologie & Daten',
      'File & Media Tools': 'Dateien & Medien',
      'Indian Units & Land': 'Indische Maße & Land',
      'author': 'OmniConverter Redaktionsteam',
      'readTime': '4 Min. Lesezeit',
      'dirTitle': 'Vollständiges Verzeichnis der Umrechnungsratgeber'
    },
    pt: {
      'Kitchen & Culinary': 'Culinária & Cozinha',
      'Currency & Forex': 'Moedas & Câmbio',
      'Volume & Geometry': 'Volume & Geometria',
      'Weight & Mass': 'Peso & Massa',
      'Temperature & Cooking': 'Temperatura & Culinária',
      'Length & Distance': 'Comprimento e Distância',
      'Conversion Guide': 'Guias de Conversão',
      'Product & Tech': 'Tecnologia & Dados',
      'File & Media Tools': 'Arquivos & Ferramentas',
      'Indian Units & Land': 'Unidades Indianas e Terras',
      'author': 'Equipe Editorial OmniConverter',
      'readTime': '4 min de leitura',
      'dirTitle': 'Diretório Completo de Guias de Conversão'
    },
    en: {
      'author': 'OmniConverter Editorial Team',
      'readTime': '4 min read',
      'dirTitle': 'Complete Directory of Conversion Guides'
    }
  };

  function getCategoryInfo(slug, title) {
    const s = slug.toLowerCase();
    const t = title.toLowerCase();
    let categoryKey = "Conversion Guide";
    let icon = "📊";

    if (s.includes('bigha') || s.includes('guntha') || s.includes('gaj') || s.includes('tola') || s.includes('crore') || s.includes('lakh')) {
      categoryKey = "Indian Units & Land";
      icon = "🇮🇳";
    } else if (s.includes('cup') || s.includes('tsp') || s.includes('tbsp') || s.includes('milk') || s.includes('baking') || t.includes('culinary') || t.includes('kitchen') || s.includes('taza') || s.includes('tasse') || s.includes('xicara') || s.includes('milch') || s.includes('leche') || s.includes('cucharadita') || s.includes('teeloeffel') || s.includes('colher')) {
      categoryKey = "Kitchen & Culinary";
      icon = "🍳";
    } else if (s.includes('kg') || s.includes('lbs') || s.includes('stone') || s.includes('gram') || s.includes('weight') || s.includes('mass') || t.includes('weight') || t.includes('mass') || s.includes('kilo') || s.includes('peso') || s.includes('massa') || s.includes('quilo')) {
      categoryKey = "Weight & Mass";
      icon = "⚖️";
    } else if (s.includes('usd') || s.includes('aud') || s.includes('vnd') || s.includes('gbp') || s.includes('won') || s.includes('cu') || s.includes('currency') || s.includes('forex') || s.includes('divisa') || s.includes('moeda') || s.includes('waehrung') || s.includes('dolar') || s.includes('dollar') || s.includes('rupiah') || s.includes('rupia') || s.includes('lira')) {
      categoryKey = "Currency & Forex";
      icon = "💱";
    } else if (s.includes('pound') || s.includes('libra') || s.includes('pfund')) {
      categoryKey = "Weight & Mass";
      icon = "⚖️";
    } else if (s.includes('meter') || s.includes('inch') || s.includes('feet') || s.includes('foot') || s.includes('cm') || s.includes('mm') || s.includes('yard') || s.includes('length') || s.includes('height') || s.includes('fuss') || s.includes('pie') || s.includes('pes') || s.includes('longitud') || s.includes('comprimento') || s.includes('laenge')) {
      categoryKey = "Length & Distance";
      icon = "📏";
    } else if (s.includes('celsius') || s.includes('fahrenheit') || s.includes('kelvin') || s.includes('temperature') || t.includes('celsius') || t.includes('fahrenheit') || s.includes('temperatur') || s.includes('temperatura')) {
      categoryKey = "Temperature & Cooking";
      icon = "🌡️";
    } else if (s.includes('gallon') || s.includes('litres') || s.includes('liter') || s.includes('ml') || s.includes('bar-to-psi') || s.includes('bar-a-psi') || s.includes('bar-in-psi') || s.includes('bar-para-psi') || s.includes('volume') || t.includes('volume') || t.includes('pressure') || s.includes('galon') || s.includes('gallone') || s.includes('galao') || s.includes('unzen') || s.includes('onza') || s.includes('onca')) {
      categoryKey = "Volume & Geometry";
      icon = "🧪";
    } else if (s.includes('mph') || s.includes('kmh') || s.includes('speed') || s.includes('velocity') || s.includes('velocidad') || s.includes('geschwindigkeit') || s.includes('velocidade')) {
      categoryKey = "Product & Tech";
      icon = "⚡";
    } else if (s.includes('file') || s.includes('format') || s.includes('media') || s.includes('pdf') || s.includes('archivo') || s.includes('datei') || s.includes('arquivo')) {
      categoryKey = "File & Media Tools";
      icon = "📁";
    }

    return { categoryKey, icon };
  }

  // 1. First Pass: Read English articles and build master date lookup
  const enMasterDates = new Map();
  const enBlogDir = 'blog';
  const enFiles = fs.readdirSync(enBlogDir).filter(f => f.endsWith('.html'));

  enFiles.forEach(filename => {
    const slug = filename.replace('.html', '');
    const raw = fs.readFileSync(path.join(enBlogDir, filename), 'utf8');

    const metaDateMatch = raw.match(/<meta\s+(?:name|property)="article:published_time"\s+content="([^"]+)"/i);
    const jsonLdDateMatch = raw.match(/"datePublished":\s*"([^"]+)"/);
    const rawPubDate = (metaDateMatch && metaDateMatch[1]) || (jsonLdDateMatch && jsonLdDateMatch[1]) || '2026-09-15';

    let exactTimestamp = KNOWN_TIMESTAMPS[slug];
    if (!exactTimestamp) {
      if (rawPubDate.includes('T')) {
        exactTimestamp = rawPubDate;
      } else {
        const stat = fs.statSync(path.join(enBlogDir, filename));
        const mtimeIso = new Date(stat.mtimeMs).toISOString();
        if (mtimeIso.startsWith(rawPubDate.split('T')[0])) {
          exactTimestamp = mtimeIso;
        } else {
          exactTimestamp = `${rawPubDate.split('T')[0]}T00:00:00Z`;
        }
      }
    }
    const cleanDisplayDate = exactTimestamp.split('T')[0];

    enMasterDates.set(slug, {
      date: cleanDisplayDate,
      publicationDate: exactTimestamp
    });
  });

  // 2. Process all languages
  function processBlogDirectory(lang) {
    const dir = lang === 'en' ? 'blog' : `${lang}/blog`;
    if (!fs.existsSync(dir)) return [];

    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

    const posts = files.filter(filename => {
      const raw = fs.readFileSync(path.join(dir, filename), 'utf8');
      return !raw.includes('http-equiv="refresh"');
    }).map(filename => {
      const slug = filename.replace('.html', '');
      const raw = fs.readFileSync(path.join(dir, filename), 'utf8');

      const titleMatch = raw.match(/<title[^>]*>(.*?)<\/title>/i);
      let fullTitle = titleMatch
        ? titleMatch[1].replace(/\s*\|\s*OmniConverter.*$/i, '').trim()
        : slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

      const descMatch = raw.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
      const summary = descMatch ? descMatch[1] : 'Comprehensive conversion guide.';

      let cleanDisplayDate = '2026-09-15';
      let exactTimestamp = '2026-09-15T00:00:00Z';

      const hreflangEnMatch = raw.match(/hreflang="en"\s+href="https:\/\/www\.omniconverter\.co\.uk\/blog\/([^"]+)"/i);
      const enSlug = hreflangEnMatch ? hreflangEnMatch[1] : slug;

      if (KNOWN_TIMESTAMPS[slug]) {
        exactTimestamp = KNOWN_TIMESTAMPS[slug];
        cleanDisplayDate = exactTimestamp.split('T')[0];
      } else if (enMasterDates.has(enSlug)) {
        const enMeta = enMasterDates.get(enSlug);
        exactTimestamp = enMeta.publicationDate;
        cleanDisplayDate = enMeta.date;
      } else {
        const metaDateMatch = raw.match(/<meta\s+(?:name|property)="article:published_time"\s+content="([^"]+)"/i);
        const jsonLdDateMatch = raw.match(/"datePublished":\s*"([^"]+)"/);
        const rawPubDate = (metaDateMatch && metaDateMatch[1]) || (jsonLdDateMatch && jsonLdDateMatch[1]) || '2026-09-15';
        cleanDisplayDate = rawPubDate.split('T')[0];
        exactTimestamp = `${cleanDisplayDate}T00:00:00Z`;
      }

      const articleImgMatch = raw.match(/<article[\s\S]*?<img[^>]+src="([^"]+)"/i);
      const ogImgMatch = raw.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
      const ogUrl = ogImgMatch && ogImgMatch[1] && !ogImgMatch[1].endsWith('/logo.png') ? ogImgMatch[1] : null;
      const image = (articleImgMatch && articleImgMatch[1]) || ogUrl || `/assets/blog/${lang}/${slug}.png`;

      const { categoryKey, icon } = getCategoryInfo(slug, fullTitle);
      const localizedCategory = (CATEGORY_TRANSLATIONS[lang] && CATEGORY_TRANSLATIONS[lang][categoryKey]) || categoryKey;
      const author = (CATEGORY_TRANSLATIONS[lang] && CATEGORY_TRANSLATIONS[lang].author) || 'OmniConverter Editorial Team';
      const readTime = (CATEGORY_TRANSLATIONS[lang] && CATEGORY_TRANSLATIONS[lang].readTime) || '4 min read';

      const articleSlug = lang === 'en' ? `/blog/${slug}` : `/${lang}/blog/${slug}`;

      return {
        id: slug,
        slug: articleSlug,
        title: fullTitle,
        date: cleanDisplayDate,
        publicationDate: exactTimestamp,
        category: localizedCategory,
        categoryKey: categoryKey,
        author: author,
        readTime: readTime,
        icon: icon,
        image: image,
        summary: summary
      };
    });

    // Sort strictly newest first (descending timestamp)
    posts.sort((a, b) => new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime());

    // Assign deterministic order index
    posts.forEach((p, index) => {
      p.order = index;
    });

    return posts;
  }

  const enPosts = processBlogDirectory('en');
  const esPosts = processBlogDirectory('es');
  const dePosts = processBlogDirectory('de');
  const ptPosts = processBlogDirectory('pt');

  // Write English and localized blog-data.js files
  fs.writeFileSync('blog-data.js', `// Automatically synchronized blog data (Total: ${enPosts.length} articles)\nconst BLOG_POSTS = ${JSON.stringify(enPosts, null, 2)};\n\nwindow.BLOG_POSTS = BLOG_POSTS;\nwindow.blogArticles = BLOG_POSTS;\n`, 'utf8');
  fs.writeFileSync('es/blog-data.js', `// Datos sincronizados del blog en Español (Total: ${esPosts.length} artículos)\nconst BLOG_POSTS = ${JSON.stringify(esPosts, null, 2)};\n\nwindow.BLOG_POSTS = BLOG_POSTS;\nwindow.blogArticles = BLOG_POSTS;\n`, 'utf8');
  fs.writeFileSync('de/blog-data.js', `// Synchronisierte Blogdaten auf Deutsch (Gesamt: ${dePosts.length} Artikel)\nconst BLOG_POSTS = ${JSON.stringify(dePosts, null, 2)};\n\nwindow.BLOG_POSTS = BLOG_POSTS;\nwindow.blogArticles = BLOG_POSTS;\n`, 'utf8');
  fs.writeFileSync('pt/blog-data.js', `// Dados sincronizados do blog em Português (Total: ${ptPosts.length} artigos)\nconst BLOG_POSTS = ${JSON.stringify(ptPosts, null, 2)};\n\nwindow.BLOG_POSTS = BLOG_POSTS;\nwindow.blogArticles = BLOG_POSTS;\n`, 'utf8');
  console.log(`[OK] blog-data.js files rebuilt across EN (${enPosts.length}), ES (${esPosts.length}), DE (${dePosts.length}), and PT (${ptPosts.length}).`);

  // Update static directory blocks in blog hub HTML files
  function updateHubDirectory(hubFile, posts, lang) {
    if (!fs.existsSync(hubFile)) return;
    let html = fs.readFileSync(hubFile, 'utf8');

    const dirTitle = (CATEGORY_TRANSLATIONS[lang] && CATEGORY_TRANSLATIONS[lang].dirTitle) || 'Complete Directory of Conversion Guides';
    const listItems = posts.map(p => `        <li><a href="${p.slug}" style="color:var(--primary-600); font-weight:600;">${p.title}</a></li>`).join('\n');

    const newSection = `<!-- DIRECTORY_BLOCK -->\n    <section class="content-section" style="margin-top:2rem;">\n      <h2 style="font-size:1.2rem; font-weight:800; margin-bottom:1rem;">${dirTitle} (${posts.length} Guides)</h2>\n      <ul style="line-height:1.9; color:var(--text-muted); padding-left:1.5rem; display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:0.4rem;">\n${listItems}\n      </ul>\n    </section>`;

    if (html.includes('<!-- DIRECTORY_BLOCK -->')) {
      html = html.replace(/<!-- DIRECTORY_BLOCK -->[\s\S]*?<\/section>/i, newSection);
    } else if (/<!-- ORPHAN_LINKS_BLOCK -->[\s\S]*?<\/section>/i.test(html)) {
      html = html.replace(/<!-- ORPHAN_LINKS_BLOCK -->[\s\S]*?<\/section>/i, newSection);
    } else {
      const dirSectionRegex = /<section class="content-section"[^>]*>\s*<h2[^>]*>[^<]*(?:Directory|Directorio|Verzeichnis|Diretório)[^<]*<\/h2>[\s\S]*?<\/section>/i;
      if (dirSectionRegex.test(html)) {
        html = html.replace(dirSectionRegex, newSection);
      }
    }

    fs.writeFileSync(hubFile, html, 'utf8');
    console.log(`[OK] Updated static directory in ${hubFile} (${posts.length} guides).`);
  }

  updateHubDirectory('blog.html', enPosts, 'en');
  updateHubDirectory('es/blog.html', esPosts, 'es');
  updateHubDirectory('de/blog.html', dePosts, 'de');
  updateHubDirectory('pt/blog.html', ptPosts, 'pt');

  // Update sitemap.html blog list if file exists
  if (fs.existsSync('sitemap.html')) {
    try {
      let sitemapHtml = fs.readFileSync('sitemap.html', 'utf8');
      const blogListHtml = enPosts.map(p => `        <li><a href="${p.slug}" style="color:var(--primary-600); font-weight:600;">${p.title}</a></li>`).join('\n');
      sitemapHtml = sitemapHtml.replace(
        /<h2>3\. Blog &.*?<\/h2>[\s\S]*?<\/ul>/i,
        `<h2>3. Blog & Conversion Guides</h2>\n      <ul style="margin-left:1.5rem; margin-bottom:1.5rem; line-height:1.8;">\n        <li><a href="/blog" style="color:var(--primary-600); font-weight:700;">OmniConverter Blog Hub</a></li>\n${blogListHtml}\n      </ul>`
      );
      fs.writeFileSync('sitemap.html', sitemapHtml, 'utf8');
      console.log(`[OK] sitemap.html synchronized with ${enPosts.length} articles.`);
    } catch (e) {
      console.warn(`Could not sync sitemap.html: ${e.message}`);
    }
  }

  // Update feed.xml RSS with newest posts first
  try {
    const topFeedPosts = enPosts.slice(0, 25);
    const feedItems = topFeedPosts.map(p => {
      const cleanTitle = p.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const cleanSummary = p.summary.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const url = `https://www.omniconverter.co.uk${p.slug}`;
      const pubDate = new Date(p.publicationDate).toUTCString();
      return `    <item>
      <title>${cleanTitle}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${cleanSummary}</description>
    </item>`;
    }).join('\n');

    const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>OmniConverter Blog &amp; Guides</title>
    <link>https://www.omniconverter.co.uk/blog</link>
    <description>Daily conversion guides, measurement references, and unit calculation articles.</description>
    <language>en-gb</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="https://www.omniconverter.co.uk/feed.xml" rel="self" type="application/rss+xml"/>
${feedItems}
  </channel>
</rss>
`;
    fs.writeFileSync('feed.xml', feedXml, 'utf8');
    console.log(`[OK] feed.xml RSS updated for Google News with ${topFeedPosts.length} newest articles.`);
  } catch (e) {
    console.warn(`Could not sync feed.xml: ${e.message}`);
  }

  // Generate official Google News Sitemap (news-sitemap.xml) for articles published in the last 48 hours
  try {
    const twoDaysAgo = Date.now() - (48 * 60 * 60 * 1000);
    let recentNewsPosts = enPosts.filter(p => new Date(p.publicationDate).getTime() >= twoDaysAgo);
    if (recentNewsPosts.length === 0) {
      recentNewsPosts = enPosts.slice(0, 5);
    }

    const newsEntries = recentNewsPosts.map(p => {
      const cleanTitle = p.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const pubDateIso = p.publicationDate.split('T')[0];
      return `  <url>
    <loc>https://www.omniconverter.co.uk${p.slug}</loc>
    <news:news>
      <news:publication>
        <news:name>OmniConverter</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${pubDateIso}</news:publication_date>
      <news:title>${cleanTitle}</news:title>
    </news:news>
  </url>`;
    }).join('\n');

    const newsSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsEntries}
</urlset>
`;
    fs.writeFileSync('news-sitemap.xml', newsSitemapXml, 'utf8');
    console.log(`[OK] news-sitemap.xml synchronized with ${recentNewsPosts.length} articles for Google News.`);
  } catch (e) {
    console.warn(`Could not sync news-sitemap.xml: ${e.message}`);
  }

  // Update llms.txt AI assistant directory
  try {
    const articlesList = enPosts.map(p => `- [${p.title}](https://www.omniconverter.co.uk${p.slug}): ${p.summary}`).join('\n');
    const llmsContent = `# OmniConverter Web Suite

> OmniConverter is a free, fast, private, zero-dependency, client-side web utility for converting unit measurements (Temperature, Weight & Mass, Volume & Capacity, Time & Duration, Area, Speed) and client-side file media formats (Image, Document, Data).

## Key Features & Capabilities
- **Instant Browser Calculations**: All mathematical unit conversions execute in O(1) time in the user's web browser without server requests.
- **Client-Side Media Conversion**: Convert image formats (PNG, JPEG, WebP, BMP) using HTML5 Canvas & Blob API with 100% data privacy.
- **Document Format Transformation**: Parsing between JSON, CSV, and HTML text formats.
- **Accessibility & SEO**: Semantic HTML5 markup, WCAG AAA contrast ratios, keyboard navigation, and JSON-LD structured data.

## Documentation & Primary Routes
- [/index.html](https://www.omniconverter.co.uk/): Interactive unit converter calculator suite for Temperature, Weight, Volume, Time, Area, and Speed.
- [/currency](https://www.omniconverter.co.uk/currency): Currency Converter & Forex Calculator (USD, AUD, EUR, GBP, CAD, JPY, and 35+ currencies).
- [/length](https://www.omniconverter.co.uk/length): Length & Distance Converter (meters, feet, inches, cm, mm, yards, height).
- [/temperature](https://www.omniconverter.co.uk/temperature): Temperature Converter (Celsius, Fahrenheit, Kelvin, Rankine, Réaumur).
- [/weight-mass](https://www.omniconverter.co.uk/weight-mass): Weight & Mass Converter (kg, lbs, oz, grams, stones).
- [/volume-capacity](https://www.omniconverter.co.uk/volume-capacity): Volume & Capacity Converter (liters, gallons, cups, ml, fl oz).
- [/time-duration](https://www.omniconverter.co.uk/time-duration): Time & Duration Converter (hours, minutes, seconds, days, weeks).
- [/area](https://www.omniconverter.co.uk/area): Area Converter (square meters, square feet, acres, hectares).
- [/speed](https://www.omniconverter.co.uk/speed): Speed Converter (mph, km/h, knots, m/s).
- [/file-media](https://www.omniconverter.co.uk/file-media): Client-side image and document converter.
- [/blog](https://www.omniconverter.co.uk/blog): Official blog hub and conversion guides.
- [/sitemap.xml](https://www.omniconverter.co.uk/sitemap.xml): XML sitemap for search engines.
- [/feed.xml](https://www.omniconverter.co.uk/feed.xml): RSS 2.0 / Atom feed for Google News.
- [/llms-full.txt](https://www.omniconverter.co.uk/llms-full.txt): Complete, exhaustive technical reference of mathematical pivot formulas and unit definitions.

## Published Articles & Guides Directory (${enPosts.length} Articles)
${articlesList}

## Core Conversion Formulas Summary

### Temperature
- **Celsius to Fahrenheit**: °F = (°C × 9/5) + 32
- **Fahrenheit to Celsius**: °C = (°F − 32) × 5/9

### Area (Pivot: Square Meters m²)
- **1 Square Kilometer (km²)** = 1,000,000 Square Meters (m²)
- **1 Hectare (ha)** = 10,000 Square Meters (m²)
- **1 Acre (ac)** = 43,560 Square Feet (ft²)

### Speed (Pivot: Meters per Second m/s)
- **1 Kilometer per Hour (km/h)** = 0.277778 m/s
- **1 Mile per Hour (mph)** = 0.44704 m/s
- **1 Mach (sea level)** = 343 m/s
`;
    fs.writeFileSync('llms.txt', llmsContent, 'utf8');
    console.log(`[OK] llms.txt synchronized with ${enPosts.length} articles.`);
  } catch (e) {
    console.warn(`Could not sync llms.txt: ${e.message}`);
  }

  // Run blog-data sync, pre-rendered cards, and journaled recoverable sitemap transaction (fail-closed)
  const { execFileSync } = require('child_process');
  const postScripts = [
    'scripts/sync-all-blog-data.js',
    'scripts/prerender-blog-cards.js'
  ];
  for (const sc of postScripts) {
    if (!fs.existsSync(sc)) {
      throw new Error(`[P0_POSTSCRIPT_MISSING] Required post-publish script missing: ${sc}`);
    }
    execFileSync(process.execPath, [sc], { stdio: 'inherit' });
  }
  verifyProtectedFilesIntact(activeSnapshot, process.cwd(), 'POST_HUB_GENERATION');
  generateSitemapsAtomically(process.cwd());
  verifyProtectedFilesIntact(activeSnapshot, process.cwd(), 'POST_SITEMAP_GENERATION');
  console.log('[OK] Post-publish blog-data sync, pre-renderer, and journaled multilingual sitemaps verified.');
}

// ─── JOURNALED RECOVERABLE MULTILINGUAL SITEMAP TRANSACTION ───────────────────
function verifySitemapTransactionBackups(journal, rootDir, backupDir, sitemaps = ['sitemap-en.xml', 'sitemap-es.xml', 'sitemap-de.xml', 'sitemap-pt.xml', 'sitemap.xml']) {
  const crypto = require('crypto');
  const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

  if (!journal || typeof journal !== 'object' || !journal.originals || typeof journal.originals !== 'object') {
    throw new Error('[P0_SITEMAP_RECOVERY_INVALID_JOURNAL] Transaction journal is missing or malformed.');
  }
  const origKeys = Object.keys(journal.originals);
  if (origKeys.length !== sitemaps.length) {
    throw new Error(`[P0_SITEMAP_RECOVERY_INVALID_JOURNAL] Expected ${sitemaps.length} original sitemap entries in journal, found ${origKeys.length}.`);
  }

  const resolvedRoot = path.resolve(rootDir);
  const resolvedBackupDir = path.resolve(backupDir);

  for (const s of sitemaps) {
    const origInfo = journal.originals[s];
    if (!origInfo || typeof origInfo !== 'object' || !origInfo.livePath || !origInfo.backupPath || !origInfo.sha256) {
      throw new Error(`[P0_SITEMAP_RECOVERY_INVALID_JOURNAL] Incomplete journal entry for ${s}.`);
    }

    const resLive = path.resolve(origInfo.livePath);
    const resBak = path.resolve(origInfo.backupPath);

    // Prevent path traversal outside rootDir / backupDir
    const relLive = path.relative(resolvedRoot, resLive);
    const relBak = path.relative(resolvedBackupDir, resBak);
    if (
      relLive.startsWith('..') || path.isAbsolute(relLive) || relLive !== s ||
      relBak.startsWith('..') || path.isAbsolute(relBak) || relBak !== `${s}.bak`
    ) {
      throw new Error(`[P0_SITEMAP_RECOVERY_PATH_TRAVERSAL] Rejected unsafe path in transaction journal for ${s}: live=${origInfo.livePath}, backup=${origInfo.backupPath}`);
    }

    if (!fs.existsSync(resBak)) {
      throw new Error(`[P0_SITEMAP_RECOVERY_BACKUP_MISSING] Missing backup file for ${s} at ${resBak}`);
    }

    const bakBuf = fs.readFileSync(resBak);
    const bakSha = sha256Buf(bakBuf);
    if (bakSha !== origInfo.sha256) {
      throw new Error(`[P0_SITEMAP_RECOVERY_BACKUP_CORRUPT] Backup SHA-256 mismatch for ${s} BEFORE restoration (expected ${origInfo.sha256}, got ${bakSha})`);
    }
  }
  return true;
}

function recoverSitemapTransaction(rootDir = process.cwd(), opts = {}) {
  const crypto = require('crypto');
  const sitemaps = ['sitemap-en.xml', 'sitemap-es.xml', 'sitemap-de.xml', 'sitemap-pt.xml', 'sitemap.xml'];
  const txDir = opts.txDir || path.join(rootDir, '.sitemap-tx');
  const backupDir = path.join(txDir, 'backup');
  const journalPath = path.join(txDir, 'transaction-journal.json');
  const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

  if (!fs.existsSync(journalPath)) {
    throw new Error(`[P0_SITEMAP_RECOVERY_NO_JOURNAL] No transaction journal found at ${journalPath}`);
  }

  let journal = null;
  try {
    journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
  } catch (parseErr) {
    throw new Error(`[P0_SITEMAP_RECOVERY_INVALID_JOURNAL] Failed to parse transaction journal JSON: ${parseErr.message}`);
  }

  const writeJournal = () => {
    try {
      fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2), 'utf8');
    } catch (_) {}
  };

  try {
    // 1. Validate journal, prevent path traversal, and verify all 5 .bak SHA-256 hashes BEFORE copying any file
    verifySitemapTransactionBackups(journal, rootDir, backupDir, sitemaps);

    // 2. Only after all 5 backups pass pre-copy SHA-256 verification, copy each backup to its live path
    for (const s of sitemaps) {
      const origInfo = journal.originals[s];
      const resBak = path.resolve(origInfo.backupPath);
      const resLive = path.resolve(origInfo.livePath);
      fs.copyFileSync(resBak, resLive);
    }

    // 3. Re-read all 5 restored live sitemaps and verify post-copy SHA-256
    const restoredHashes = {};
    for (const s of sitemaps) {
      const origInfo = journal.originals[s];
      const resLive = path.resolve(origInfo.livePath);
      const liveSha = sha256Buf(fs.readFileSync(resLive));
      if (liveSha !== origInfo.sha256) {
        throw new Error(`[P0_SITEMAP_RECOVERY_POST_COPY_MISMATCH] Restored live sitemap ${s} SHA-256 mismatch (expected ${origInfo.sha256}, got ${liveSha})`);
      }
      restoredHashes[s] = liveSha;
    }

    journal.status = 'RECOVERED';
    journal.recoveredAt = new Date().toISOString();
    writeJournal();

    // 4. Clean up transaction directory after 5/5 restored files are verified
    fs.rmSync(txDir, { recursive: true, force: true });
    return {
      recovered: true,
      transactionId: journal.transactionId,
      previousStatus: journal.status,
      restoredFiles: sitemaps.length,
      restoredHashes
    };
  } catch (recErr) {
    if (journal && typeof journal === 'object') {
      journal.status = 'CRITICAL_RECOVERY_REQUIRED';
      journal.recoveryError = recErr.message;
      writeJournal();
    }
    throw new Error(`[P0_SITEMAP_RECOVERY_VALIDATION_FAILED] ${recErr.message}`);
  }
}

function generateSitemapsAtomically(rootDir = process.cwd(), opts = {}) {
  const crypto = require('crypto');
  const sitemaps = ['sitemap-en.xml', 'sitemap-es.xml', 'sitemap-de.xml', 'sitemap-pt.xml', 'sitemap.xml'];
  const txDir = opts.txDir || path.join(rootDir, '.sitemap-tx');
  const backupDir = path.join(txDir, 'backup');
  const stagedDir = path.join(txDir, 'staged');
  const journalPath = path.join(txDir, 'transaction-journal.json');

  const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

  // 1. Startup recovery detection: refuse to proceed if an incomplete transaction journal exists
  if (fs.existsSync(journalPath)) {
    throw new Error(`[P0_SITEMAP_TX_INCOMPLETE_RECOVERY_REQUIRED] Incomplete sitemap transaction journal exists at ${journalPath}. Verified recovery is required before running.`);
  }

  // 2. Verify all 5 original sitemaps exist and are readable BEFORE starting transaction
  for (const s of sitemaps) {
    const livePath = path.join(rootDir, s);
    if (!fs.existsSync(livePath) || fs.statSync(livePath).size === 0) {
      throw new Error(`[P0_SITEMAP_ORIGINAL_MISSING] Required original sitemap is missing or empty: ${s}`);
    }
  }

  // 3. Initialize isolated transaction directories, backup all 5 original sitemaps, and write journal
  fs.mkdirSync(backupDir, { recursive: true });
  fs.mkdirSync(stagedDir, { recursive: true });

  const journal = {
    transactionId: `tx_${Date.now()}`,
    startedAt: new Date().toISOString(),
    status: 'STAGING',
    originals: {},
    staged: {},
    replacedFiles: []
  };

  for (const s of sitemaps) {
    const livePath = path.join(rootDir, s);
    const bakPath = path.join(backupDir, `${s}.bak`);
    const buf = fs.readFileSync(livePath);
    const expectedSha = sha256Buf(buf);
    fs.writeFileSync(bakPath, buf);
    const diskBakSha = sha256Buf(fs.readFileSync(bakPath));
    if (diskBakSha !== expectedSha) {
      throw new Error(`[P0_SITEMAP_BACKUP_WRITE_MISMATCH] Backup write checksum mismatch on ${s}.bak`);
    }
    journal.originals[s] = {
      livePath,
      backupPath: bakPath,
      sha256: expectedSha,
      size: buf.length
    };
  }
  fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2), 'utf8');

  const writeJournal = () => {
    fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2), 'utf8');
  };

  try {
    function getLastModFromFile(filePath, defaultDate = '2026-10-12') {
      try {
        const raw = fs.readFileSync(filePath, 'utf8');
        const pubMatch = raw.match(/<meta\s+(?:name|property)="article:published_time"\s+content="([^"]+)"/i);
        if (pubMatch && pubMatch[1]) return pubMatch[1].split('T')[0];
        const modMatch = raw.match(/"dateModified":\s*"([^"]+)"/);
        if (modMatch && modMatch[1]) return modMatch[1].split('T')[0];
        const datePubMatch = raw.match(/"datePublished":\s*"([^"]+)"/);
        if (datePubMatch && datePubMatch[1]) return datePubMatch[1].split('T')[0];
      } catch (_) {}
      return defaultDate;
    }

    function isIndexable(filePath) {
      const base = path.basename(filePath);
      if (base === '404.html') return false;
      const raw = fs.readFileSync(filePath, 'utf8');
      if (/http-equiv="refresh"/i.test(raw)) return false;
      if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(raw)) return false;
      return true;
    }

    function buildUrlSet(entries) {
      let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
      for (const { url, lastmod } of entries) {
        let prio = '0.8';
        let freq = 'weekly';
        if (url === 'https://www.omniconverter.co.uk/' || url.endsWith('/es/') || url.endsWith('/de/') || url.endsWith('/pt/')) {
          prio = '1.0';
          freq = 'daily';
        } else if (url.endsWith('/blog')) {
          prio = '0.9';
          freq = 'daily';
        } else if (url.includes('/privacy-policy') || url.includes('/terms') || url.includes('/sitemap') || url.includes('/about') || url.includes('/contact')) {
          prio = '0.5';
          freq = 'monthly';
        }
        xml += `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${prio}</priority>\n  </url>\n`;
      }
      xml += `</urlset>\n`;
      return xml;
    }

    function collectLocaleEntries(localePrefix, dirRel, blogDirRel) {
      const entries = [];
      const seen = new Set();
      const fullDir = path.join(rootDir, dirRel);
      const htmls = fs.readdirSync(fullDir).filter(f => f.endsWith('.html'));
      for (const f of htmls) {
        const fp = path.join(fullDir, f);
        if (!isIndexable(fp)) continue;
        const p = f === 'index.html'
          ? (localePrefix ? `/${localePrefix}/` : '/')
          : (localePrefix ? `/${localePrefix}/${f.replace('.html', '')}` : `/${f.replace('.html', '')}`);
        const url = `https://www.omniconverter.co.uk${p}`;
        if (!seen.has(url)) {
          seen.add(url);
          const isStaticPolicy = /privacy-policy|terms|about|contact|sitemap/.test(f);
          const defDate = f === 'index.html' || f === 'currency.html' || f === 'blog.html' ? '2026-10-16' : isStaticPolicy ? '2026-09-25' : '2026-10-14';
          entries.push({ url, lastmod: getLastModFromFile(fp, defDate) });
        }
      }
      const fullBlogDir = path.join(rootDir, blogDirRel);
      if (fs.existsSync(fullBlogDir)) {
        const blogHtmls = fs.readdirSync(fullBlogDir).filter(f => f.endsWith('.html'));
        for (const f of blogHtmls) {
          const fp = path.join(fullBlogDir, f);
          if (!isIndexable(fp)) continue;
          const p = localePrefix ? `/${localePrefix}/blog/${f.replace('.html', '')}` : `/blog/${f.replace('.html', '')}`;
          const url = `https://www.omniconverter.co.uk${p}`;
          if (!seen.has(url)) {
            seen.add(url);
            entries.push({ url, lastmod: getLastModFromFile(fp, '2026-10-08') });
          }
        }
      }
      return entries;
    }

    const localeSpecs = [
      { file: 'sitemap-en.xml', prefix: '', dir: '.', blogDir: 'blog' },
      { file: 'sitemap-es.xml', prefix: 'es', dir: 'es', blogDir: 'es/blog' },
      { file: 'sitemap-de.xml', prefix: 'de', dir: 'de', blogDir: 'de/blog' },
      { file: 'sitemap-pt.xml', prefix: 'pt', dir: 'pt', blogDir: 'pt/blog' }
    ];

    const allUnifiedBlocks = [];
    const localeUrlSets = new Set();
    for (const spec of localeSpecs) {
      const entries = collectLocaleEntries(spec.prefix, spec.dir, spec.blogDir);
      const minLocCount = opts.simulateIncompleteLocale === spec.file ? 99999 : 100;
      if (entries.length < minLocCount) {
        throw new Error(`[P0_SITEMAP_ATOMIC_FAILURE] ${spec.file} has too few URLs (${entries.length} < ${minLocCount})`);
      }
      let xml = buildUrlSet(entries);
      if (opts.simulateInvalidXml === spec.file) {
        xml = xml.replace('</urlset>', '<!-- broken xml without closing tag');
      }
      if (opts.testMarker) {
        xml = xml.replace('</urlset>', `<!-- ${opts.testMarker} -->\n</urlset>`);
      }
      const stagedPath = path.join(stagedDir, `${spec.file}.staged`);
      fs.writeFileSync(stagedPath, xml, 'utf8');
      journal.staged[spec.file] = { stagedPath, sha256: sha256Buf(Buffer.from(xml, 'utf8')) };
      const blocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
      allUnifiedBlocks.push(...blocks.map(b => b.trim()));
      for (const e of entries) localeUrlSets.add(e.url);
    }

    if (opts.simulateChildFailure) {
      throw new Error('[P0_SITEMAP_ATOMIC_FAILURE] Simulated child sitemap failure before unified sitemap completion');
    }

    let unifiedXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    for (const block of allUnifiedBlocks) {
      unifiedXml += `  ${block}\n`;
    }
    if (opts.testMarker) {
      unifiedXml += `<!-- ${opts.testMarker} -->\n`;
    }
    unifiedXml += `</urlset>\n`;
    if (opts.simulateInvalidXml === 'sitemap.xml') {
      unifiedXml = unifiedXml.replace('</urlset>', '');
    }
    const unifiedStagedPath = path.join(stagedDir, 'sitemap.xml.staged');
    fs.writeFileSync(unifiedStagedPath, unifiedXml, 'utf8');
    journal.staged['sitemap.xml'] = { stagedPath: unifiedStagedPath, sha256: sha256Buf(Buffer.from(unifiedXml, 'utf8')) };
    writeJournal();

    // 4. Validate all 5 staged XML files before touching any live file
    for (const s of sitemaps) {
      const sf = journal.staged[s].stagedPath;
      const content = fs.readFileSync(sf, 'utf8');
      if (!content.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !content.includes('<urlset ') || !content.trim().endsWith('</urlset>')) {
        throw new Error(`[P0_SITEMAP_ATOMIC_FAILURE] Malformed XML in staged ${s}`);
      }
      if (content.includes('/404<')) {
        throw new Error(`[P0_SITEMAP_ATOMIC_FAILURE] Forbidden noindex/redirect URL found in staged ${s}`);
      }
    }

    const masterLocs = [...unifiedXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const minUrls = opts.minExpectedUrls || 462;
    if (masterLocs.length < minUrls) {
      throw new Error(`[P0_SITEMAP_ATOMIC_FAILURE] Unified sitemap.xml URL count (${masterLocs.length}) below minimum (${minUrls})`);
    }
    if (!masterLocs.some(u => u.includes('/es/')) || !masterLocs.some(u => u.includes('/de/')) || !masterLocs.some(u => u.includes('/pt/'))) {
      throw new Error('[P0_SITEMAP_ATOMIC_FAILURE] Unified sitemap.xml is missing localized URLs');
    }
    if (masterLocs.length !== localeUrlSets.size || !masterLocs.every(u => localeUrlSets.has(u))) {
      throw new Error('[P0_SITEMAP_ATOMIC_FAILURE] Master sitemap.xml and 4 locale sitemaps do not represent the exact same URL generation');
    }

    journal.status = 'REPLACING';
    writeJournal();

    // 5. Replace live files sequentially with full journal tracking
    for (let idx = 0; idx < sitemaps.length; idx++) {
      const s = sitemaps[idx];
      if (opts.failAtReplacement === idx + 1) {
        throw new Error(`[P0_SITEMAP_REPLACEMENT_FAILURE] Simulated replacement failure at step #${idx + 1} (${s})`);
      }
      const stagedPath = journal.staged[s].stagedPath;
      const livePath = journal.originals[s].livePath;
      fs.copyFileSync(stagedPath, livePath);
      const writtenHash = sha256Buf(fs.readFileSync(livePath));
      if (writtenHash !== journal.staged[s].sha256) {
        throw new Error(`[P0_SITEMAP_REPLACEMENT_FAILURE] Post-write checksum mismatch on ${s}`);
      }
      journal.replacedFiles.push(s);
      writeJournal();
    }

    journal.status = 'COMMITTED';
    writeJournal();
    fs.rmSync(txDir, { recursive: true, force: true });
    return { totalUrls: masterLocs.length };
  } catch (err) {
    // 6. Automatic Rollback from Backup + SHA-256 Verification
    journal.status = 'ROLLING_BACK';
    journal.failureReason = err.message;
    try { writeJournal(); } catch (_) {}

    try {
      if (opts.simulateRollbackFailure) {
        throw new Error('Simulated disk I/O error during rollback restoration');
      }
      // Verify all 5 .bak files exist and match journal SHA-256 BEFORE overwriting even the first live sitemap
      verifySitemapTransactionBackups(journal, rootDir, backupDir, sitemaps);

      for (const s of sitemaps) {
        const origInfo = journal.originals[s];
        fs.copyFileSync(origInfo.backupPath, origInfo.livePath);
      }
      for (const s of sitemaps) {
        const origInfo = journal.originals[s];
        const restoredSha = sha256Buf(fs.readFileSync(origInfo.livePath));
        if (restoredSha !== origInfo.sha256) {
          throw new Error(`Restored SHA-256 mismatch on ${s} (expected ${origInfo.sha256}, got ${restoredSha})`);
        }
      }
      // Remove only staged files and clean up transaction dir after 5/5 rollback hashes are verified
      fs.rmSync(txDir, { recursive: true, force: true });
    } catch (rollbackErr) {
      // CRITICAL: Preserve backup directory and journal so original copies are never lost!
      journal.status = 'CRITICAL_RECOVERY_REQUIRED';
      journal.rollbackError = rollbackErr.message;
      try { writeJournal(); } catch (_) {}
      throw new Error(`[P0_SITEMAP_CRITICAL_ROLLBACK_FAILURE] Primary failure (${err.message}) followed by rollback failure (${rollbackErr.message}). Backup and journal preserved at ${txDir}`);
    }

    throw new Error(`[P0_SITEMAP_TX_ROLLED_BACK] ${err.message} (All 5 original sitemaps restored and SHA-256 verified)`);
  }
}

// ─── P0 FAIL-CLOSED CONTENT QUALITY GATES & TRUSTED BASELINE ──────────────────
const PROTECTED_67_FILES = Object.freeze([
  'blog/1-aud-to-vnd.html', 'blog/1-billion-korean-won-to-gbp.html', 'blog/10-billion-won-to-gbp.html',
  'blog/100-usd-in-australian.html', 'blog/100-usd-to-aud.html', 'blog/104-kg-pounds.html',
  'blog/12-degrees-celsius-to-fahrenheit.html', 'blog/14-stone-in-pounds.html', 'blog/15-meters-to-feet.html',
  'blog/1500-usd-to-aud.html', 'blog/1500-usd-to-gbp.html', 'blog/16-ounces-to-milliliters.html',
  'blog/165-lbs-to-kg.html', 'blog/170lbs-in-stone.html', 'blog/199-usd-in-aud.html',
  'blog/20-gbp-aud.html', 'blog/20-pounds-sterling-in-australian-dollars.html', 'blog/2000-dollars-in-pounds.html',
  'blog/2000-usd-to-aud.html', 'blog/3-cups-in-ml.html', 'blog/300-dollars-in-gbp.html',
  'blog/4-meters-to-feet.html', 'blog/65-kg-pounds.html', 'blog/700-pounds-to-aud.html',
  'blog/70kg-in-stone.html', 'blog/71-pounds-to-kg.html', 'blog/80-kilo-lbs.html',
  'blog/95-usd-to-gbp.html', 'blog/convert-file-type-to-pdf.html', 'blog/convert-lakh-to-usd.html',
  'blog/convert-pdf-form.html', 'blog/converter-application-download.html', 'blog/convertor-or-converter.html',
  'blog/currency-for-turkish-lira.html', 'blog/currency-jpy-to-inr.html', 'blog/file-changer.html',
  'blog/how-to-change-file-format.html', 'es/blog/cambiador-de-archivos.html', 'blog/korean-to-aud.html',
  'blog/mastercard-foreign-exchange-rate.html', 'blog/rupiah-to-aud.html', 'blog/weeks-calculator.html',
  'de/blog/1500-usd-in-gbp.html', 'de/blog/95-usd-in-gbp.html', 'de/blog/dateiformat-aendern-anleitung.html',
  'de/blog/dateityp-in-pdf-umwandeln.html', 'de/blog/dateiumwandler.html', 'de/blog/pdf-formular-umwandeln.html',
  'es/blog/1500-usd-a-gbp.html', 'es/blog/4-metros-a-pies.html', 'es/blog/95-usd-a-gbp.html',
  'es/blog/como-cambiar-formato-de-archivo.html', 'es/blog/convertir-formulario-pdf.html', 'es/blog/convertir-tipo-de-archivo-a-pdf.html',
  'index.html', 'pt/blog/1500-usd-para-gbp.html', 'pt/blog/95-usd-para-gbp.html',
  'pt/blog/como-mudar-formato-de-arquivo.html', 'pt/blog/converter-formulario-pdf.html', 'pt/blog/converter-tipo-de-arquivo-para-pdf.html',
  'pt/blog/modificador-de-arquivos.html', 'de/blog/1-3-tasse-in-gramm.html', 'pt/blog/1-3-xicara-em-gramas.html',
  'blog/2000-usd-to-gbp.html', 'de/blog/2000-usd-in-gbp.html', 'es/blog/2000-usd-a-gbp.html',
  'pt/blog/2000-usd-para-gbp.html'
]);

const TRUSTED_PROTECTED_BASELINE_HASHES = Object.freeze({
  'blog/1-aud-to-vnd.html': 'ee7ba58638bd72a9b6a3db59efe9d11c34f3bceeca2ac841ae6d0170542f6fba',
  'blog/1-billion-korean-won-to-gbp.html': '3b63720c8ae03b4cfc94dd93c6aa64cb6e3fc2787ede59c4af6e9f8b759a5534',
  'blog/10-billion-won-to-gbp.html': '3257efaab191595e4098e42eaa7de8750bd278c82b926e9b38e6699977857a72',
  'blog/100-usd-in-australian.html': 'd279cd46919f6c8338c16929fdd5615802e0ac9900225e1136b7021cfc87a841',
  'blog/100-usd-to-aud.html': '6bb270d3dfc1effa926835234fe3392f17bb06a11a7115b4aa6b36642163eb54',
  'blog/104-kg-pounds.html': '28489e39304f5dd91b9829c8ca670a955db8902c77efe4d2a987d757b7aa930e',
  'blog/12-degrees-celsius-to-fahrenheit.html': 'c02f2246f98cbe09934d34b2391a681d0df784e7c953e823c9b66b70b43ec4e2',
  'blog/14-stone-in-pounds.html': 'c7f192ee3590adfb625c4cfab536d38ae9aa0f698b2d74eb8ddcb260f2f5ebba',
  'blog/15-meters-to-feet.html': '5aa8cde6025df5243a30a51b77ac55a11930cff6250dde616aff3401e3efd0af',
  'blog/1500-usd-to-aud.html': 'f13974d5bf287a2ce559db890867d52e4b8c5a4787b620a7be4c7bb532f8b6be',
  'blog/1500-usd-to-gbp.html': 'c865ca157744e70b8a797bbff1e368a89f8f2b2ad16e1900a2f721bb2b1b13a1',
  'blog/16-ounces-to-milliliters.html': '17821539b4fc4b7b432330bd5bcb746341c22f7ee67083d507f8ce414c2f5081',
  'blog/165-lbs-to-kg.html': 'de48e31a1609cc49f819b09b21647555ce9b4979b577cbbcd76d5f70b6c76f5e',
  'blog/170lbs-in-stone.html': 'b178e8abe864df25e962b796738609a66f51cb727645e7955390695a1d37e34d',
  'blog/199-usd-in-aud.html': 'f70b897c7062f35e47d5cc15bf2f1d971776fa7cdbaffdaada7c1a921b7d381a',
  'blog/20-gbp-aud.html': 'cc0df6ea1ea1156bb8b4bd7171b5219e7b56726f222b8059c541071ea649afbc',
  'blog/20-pounds-sterling-in-australian-dollars.html': 'f63a230be0a54160a64d77855a1af57e151a27ff1e4ab22987e41114ab915bea',
  'blog/2000-dollars-in-pounds.html': '094105c567c7d0e8f24e4fbc7ebe99578bf4e788b12839e136cf1e5f3e600be0',
  'blog/2000-usd-to-aud.html': '4f955efdcb8fbbc4c723676ba49d22a27dd24fcf8feb62667f3be0ef035e16e1',
  'blog/3-cups-in-ml.html': 'bb44726eebe4f7f510e37bf258590b43ae2435e62e8af3c319777a9164ee1ad6',
  'blog/300-dollars-in-gbp.html': '4624090fcc287185262779dadf300c66cfde37b69e4f61ac8de4e3a1f0b72477',
  'blog/4-meters-to-feet.html': 'd2e54f42217dd6084f3bf6a2e333e7500142f6dbc10043a0bd7700d741739f42',
  'blog/65-kg-pounds.html': '62e1d90b9c71815345b265acff818145e90b6b2cd3eb85bebb034f90f1919232',
  'blog/700-pounds-to-aud.html': 'e3c8226d06fcc45eb604bd26cbbd8aed0e6128e0a9673ea61e98ce53636d2391',
  'blog/70kg-in-stone.html': 'f1a3dfaccedef7ed85ac47b9dcb7d90dc1487907f2f5de9954b749327d688a9d',
  'blog/71-pounds-to-kg.html': '7423c03304975b61225507a6866ad00152c94dac24e57f21cb941101d11d4804',
  'blog/80-kilo-lbs.html': 'e39327c6ca5a55bd6eb9c517b54c6ed5f8003fc3bab53bf437719833656487c9',
  'blog/95-usd-to-gbp.html': '7f9637fe315ce59f4035d91b0ebc3f45359a3630ecd5f9608b1b669923c7faec',
  'blog/convert-file-type-to-pdf.html': '1038d2f84b9660df9c2c806a20fcab862185bae582f0e421543e0e4a88bf11c7',
  'blog/convert-lakh-to-usd.html': '8394ef6c59b3019ae721399616a964f624c7deb369422ebb597f07d99d8382d5',
  'blog/convert-pdf-form.html': 'b00e5fa0ea38f8f921a1a45a10fceb30c8003f89af8dd6965eb8d79118c931b3',
  'blog/converter-application-download.html': 'b9bc70edd48e8503058742a100000aef53d1ecdae5b34b5410c21ac5efeed2ee',
  'blog/convertor-or-converter.html': '26dcd20b2d90ce5bf89c2bab15d73f9e9c97252b277a376dc6739b6f7849402d',
  'blog/currency-for-turkish-lira.html': '5d4da4a28dd2f4b8fff6a7a85d4a0781d812da369dc29abd117818d722a48782',
  'blog/currency-jpy-to-inr.html': 'c6b59e019522658a96ec1a4c1f15a235d39a72678447a612070439701c2cb510',
  'blog/file-changer.html': 'ab1663b35869b47d2b3340d875b5e21feefd1dfcb56647a37dcaef0ad8cf066f',
  'blog/how-to-change-file-format.html': '4d16e821e09e14a4655d778957b330f5877817334c40e179d6f2a4c1a75d9b3d',
  'es/blog/cambiador-de-archivos.html': '89141dbc159f08d766d0a0323c164ab9472243eb295ac702b19939c1c183d498',
  'blog/korean-to-aud.html': '27e8f11bbb550826130edf8a5085edb1840b84e5b19a474ff73967ee1d81e7b8',
  'blog/mastercard-foreign-exchange-rate.html': '7f67166d17cf2dd682410e9e87d570b5dc2e5c246df35be4a92ec9dc9b0db41f',
  'blog/rupiah-to-aud.html': '69ced0fa5a656f5bf6b58600bb4686b29c1264fd751b871d8d22d324b069bd71',
  'blog/weeks-calculator.html': '71be4bb269fd956e223cf357e1d184b4b9dd0728afec176056f25264c1a9369d',
  'de/blog/1500-usd-in-gbp.html': '3e86ca0672ef9e17296a2fc12fa05b9c1b6ae4509aa2d73e6bf8e044e92a643c',
  'de/blog/95-usd-in-gbp.html': 'b68d3e08d61558ceb1d8557ef24e7e100702519c780d88cff0f8335894d97d11',
  'de/blog/dateiformat-aendern-anleitung.html': '14a45a545fd8bae7e7d36d5868194f0d8b1d05613c967c3bbaee99d0556f0cc0',
  'de/blog/dateityp-in-pdf-umwandeln.html': '6bf456644b7341a9f0605868e7ded86276f5630d56b3615bba43d3f394157847',
  'de/blog/dateiumwandler.html': 'ef86229cec581146fc0e846dc2db9a2590fc7da333d052e1642d1fbcf2f1647b',
  'de/blog/pdf-formular-umwandeln.html': 'bec407dd8335edbf99dc04391f0c41d582afa3a77c170d235c108cb608e97fb6',
  'es/blog/1500-usd-a-gbp.html': '6bda71d6041bcf669e2c3d3c21efd93d35109d437aceac628b382946461c0e80',
  'es/blog/4-metros-a-pies.html': '4803d598c0563bf360f96c21bcdbbec47828676355cd2904524a22bd680d97f2',
  'es/blog/95-usd-a-gbp.html': '36ffae1a6638211eb9b3c034a86b5f23c83ac79c8502b7173549b4ca4fa0689b',
  'es/blog/como-cambiar-formato-de-archivo.html': '65af84d95b6220cc7d80b4da80f758ba1a44c2c1edbc64d9234739647944cbec',
  'es/blog/convertir-formulario-pdf.html': '6c20abd72e0f56c52af6d6748cc466558ca862f9d580ae074b5847c854cc7d46',
  'es/blog/convertir-tipo-de-archivo-a-pdf.html': '149bb6cc8d80d9d2b685a79dc1a3123f195cfcd3a884d5b06d976e4d68b47946',
  'index.html': '9ce90033c3729626ee1466d252d32ce077dcfc0833529845a3eacb5f0668850d',
  'pt/blog/1500-usd-para-gbp.html': '83306c115d8b08425ab5c5acf43a4a5ea7b26f604177cc720b5ea08f50e38d48',
  'pt/blog/95-usd-para-gbp.html': 'cabcb3fb89edfe71f0bea2009ee90983964c7e367e2c942bfc75ab446801c20a',
  'pt/blog/como-mudar-formato-de-arquivo.html': '281e450144043dcf5282bfe478e466c56da3c2d7d95eea7e4782b5df176449c8',
  'pt/blog/converter-formulario-pdf.html': '86851b5066274984c7a40a53fb35a673daaa6b9d4835e4bc4591410614e187c7',
  'pt/blog/converter-tipo-de-arquivo-para-pdf.html': 'f6d4ba6914527723d6f429a3e371e538d4d5fddf19fd7a910aedd605cacc7cbc',
  'pt/blog/modificador-de-arquivos.html': '74087331ba7af08dd72f3afcc02e11ace5a65e75604e9f006da2b4a4a7790f99',
  'de/blog/1-3-tasse-in-gramm.html': '300f4d61af4ca9bb9b938ea63404a99562f1ed0c2871ac724ba8324e7efb0058',
  'pt/blog/1-3-xicara-em-gramas.html': '26935f3477c2946f9e0e632c2236c6650f7ec3ab1e31a2b996b3a972026cf0c8',
  'blog/2000-usd-to-gbp.html': '9fc7d3ca2d2930ed79cd971d5ec51e1b614b9676ee73e86616de3ef7859f6270',
  'de/blog/2000-usd-in-gbp.html': '30c9c042df7abe3eedeb38ef3331d8e964b3765e851ff55bb5781d412c6c26d2',
  'es/blog/2000-usd-a-gbp.html': '43c438e9d7006dc16be41f6c81802801926ad9a95ff73a02a7fcb0e63f100c2e',
  'pt/blog/2000-usd-para-gbp.html': 'debb51645ed39944bea3fa9e5613187bc43ef45706bfe7354ccf1d7871494fde'
});

const PROTECTED_61_FILES = PROTECTED_67_FILES;


/**
 * Computes canonical UTF-8 LF-normalized SHA-256 hash.
 * Normalizes only CRLF (\r\n) to LF (\n) so Windows checkouts and Linux checkouts/Git blobs
 * produce identical SHA-256 digests without trimming whitespace, altering encoding,
 * normalizing Unicode, or removing final newlines.
 */
function computeCanonicalSha256(bufOrStr) {
  const crypto = require('crypto');
  const text = Buffer.isBuffer(bufOrStr) ? bufOrStr.toString('utf8') : String(bufOrStr);
  const normalizedLf = text.replace(/\r\n/g, '\n');
  return crypto.createHash('sha256').update(Buffer.from(normalizedLf, 'utf8')).digest('hex');
}

function collectExistingSlugsByLocale(rootDir = process.cwd()) {
  const result = { en: new Set(), es: new Set(), de: new Set(), pt: new Set() };
  const dirs = [
    { lang: 'en', rel: 'blog' },
    { lang: 'es', rel: 'es/blog' },
    { lang: 'de', rel: 'de/blog' },
    { lang: 'pt', rel: 'pt/blog' }
  ];
  for (const d of dirs) {
    const full = path.join(rootDir, d.rel);
    if (fs.existsSync(full)) {
      for (const f of fs.readdirSync(full)) {
        if (f.endsWith('.html')) result[d.lang].add(f.replace(/\.html$/, ''));
      }
    }
  }
  return result;
}

function snapshotProtectedFiles(rootDir = process.cwd(), opts = {}) {
  if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
    throw new Error('[P0_PROTECTED_BASELINE_REQUIRED] snapshotProtectedFiles options must be a non-null object.');
  }
  const requiredList = opts.requiredFiles !== undefined ? opts.requiredFiles : PROTECTED_67_FILES;
  if (!Array.isArray(requiredList) || requiredList.length < 67) {
    throw new Error('[P0_PROTECTED_BASELINE_REQUIRED] snapshotProtectedFiles requires a valid requiredFiles manifest of at least 67 files.');
  }

  const trustedBaseline = opts.trustedBaseline === undefined
    ? TRUSTED_PROTECTED_BASELINE_HASHES
    : opts.trustedBaseline;

  if (!trustedBaseline || typeof trustedBaseline !== 'object' || Array.isArray(trustedBaseline) || Object.keys(trustedBaseline).length < 67) {
    throw new Error('[P0_PROTECTED_BASELINE_REQUIRED] snapshotProtectedFiles requires a valid trustedBaseline map (>= 67 entries) and cannot run unverified.');
  }

  const map = new Map();

  for (const rel of requiredList) {
    if (!trustedBaseline[rel] || typeof trustedBaseline[rel] !== 'string' || !/^[a-f0-9]{64}$/i.test(trustedBaseline[rel])) {
      throw new Error(`[P0_PROTECTED_BASELINE_MISSING_ENTRY] Protected manifest file ${rel} does not have a valid SHA-256 entry in trustedBaseline.`);
    }
    const fp = path.join(rootDir, rel);
    if (!fs.existsSync(fp)) {
      throw new Error(`[P0_PROTECTED_FILE_MISSING] Required protected file does not exist on disk: ${rel}`);
    }
    const hash = computeCanonicalSha256(fs.readFileSync(fp));
    if (hash !== trustedBaseline[rel]) {
      throw new Error(`[P0_PROTECTED_BASELINE_TAMPERED] Protected file ${rel} already differs from trusted immutable baseline before snapshot creation`);
    }
    map.set(rel, hash);
  }
  return map;
}

function verifyProtectedFilesIntact(protectedHashesBefore, rootDir = process.cwd(), stageName = 'CHECKPOINT') {
  if (!(protectedHashesBefore instanceof Map) || protectedHashesBefore.size < 67) {
    throw new Error(`[P0_GATE_FAILURE] Missing or incomplete protectedHashesBefore map at ${stageName} (expected >= 67 entries)`);
  }
  for (const [rel, expectedHash] of protectedHashesBefore.entries()) {
    const fp = path.join(rootDir, rel);
    if (!fs.existsSync(fp)) {
      throw new Error(`[P0_GATE_FAILURE] [${stageName}] Protected file deleted: ${rel}`);
    }
    const actualHash = computeCanonicalSha256(fs.readFileSync(fp));
    if (actualHash !== expectedHash) {
      throw new Error(`[P0_GATE_FAILURE] [${stageName}] Protected SEO file was unexpectedly modified: ${rel}`);
    }
  }
  return true;
}

const UNSUPPORTED_CLAIM_PATTERNS = [
  { id: 'ZERO_ADS_CLAIM', regex: /\b(zero ads|ad-free|sin anuncios|ohne werbung|sem anúncios)\b/i },
  { id: 'EN_PDF_AUDIO_TOOL_CLAIM', regex: /Local Browser File,\s*Image\s*(?:&|&amp;)\s*PDF Converter|Interactive File,\s*Image\s*(?:&|&amp;)\s*PDF Format Converter|Convert images,\s*(?:documents,\s*audio|audio,\s*and documents)/i },
  { id: 'ES_PDF_AUDIO_TOOL_CLAIM', regex: /Conversor de Archivos,\s*Imágenes y PDF|Convierta imágenes,\s*audio,\s*(?:y\s*)?documentos/i },
  { id: 'DE_PDF_AUDIO_TOOL_CLAIM', regex: /Datei-,\s*Bild-\s*(?:&|&amp;|und)\s*PDF-Umwandler|Wandeln Sie Bilder,\s*Audio und Dokumente/i },
  { id: 'PT_PDF_AUDIO_TOOL_CLAIM', regex: /Conversor de Arquivos,\s*Imagens e PDF|Converta imagens,\s*áudio,\s*(?:e\s*)?documentos/i },
  { id: 'EN_ZIP_VIDEO_TOOL_CLAIM', regex: /(?:Convert|Transform)\s+(?:ZIP\s+archives?,\s*videos?(?:\s*(?:,|and)\s*(?:and\s+)?PDF)?|videos?,\s*ZIP\s+archives?)\s+(?:directly\s+)?in\s+(?:your|the)\s+browser|(?:Local\s+Browser|Interactive)\s+(?:ZIP|Video)(?:\s*(?:,|&|&amp;|and)\s*(?:Video|ZIP|PDF|Audio))*\s+Converter/i },
  { id: 'ES_ZIP_VIDEO_TOOL_CLAIM', regex: /Conviert[ae]\s+(?:archivos\s+ZIP,\s*videos?(?:\s*(?:,|y)\s*PDF)?|videos?,\s*archivos\s+ZIP)\s+(?:directamente\s+)?en\s+(?:su|el|tu)\s+navegador|Conversor\s+de\s+(?:Archivos\s+ZIP|Videos?)(?:\s*(?:,|y)\s*(?:Videos?|ZIP|PDF|Audio))*\s+en\s+el\s+Navegador/i },
  { id: 'DE_ZIP_VIDEO_TOOL_CLAIM', regex: /Wandeln\s+Sie\s+(?:ZIP-Archive,\s*Videos?(?:\s*(?:,|und)\s*PDF)?|Videos?,\s*ZIP-Archive)\s+(?:direkt\s+)?im\s+Browser\s+um|(?:Lokaler\s+)?(?:ZIP-|Video-)(?:,\s*(?:Video-|ZIP-|PDF-|Audio-))*Umwandler\s+im\s+Browser/i },
  { id: 'PT_ZIP_VIDEO_TOOL_CLAIM', regex: /Converta\s+(?:arquivos\s+ZIP,\s*vídeos?(?:\s*(?:,|e)\s*PDF)?|vídeos?,\s*arquivos\s+ZIP)\s+(?:diretamente\s+)?no\s+(?:seu\s+)?navegador|Conversor\s+de\s+(?:Arquivos\s+ZIP|Vídeos?)(?:\s*(?:,|e)\s*(?:Vídeos?|ZIP|PDF|Áudio))*\s+no\s+Navegador/i }
];

function parseHtmlTagAttributes(tagStr) {
  const attrs = {};
  const attrRegex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = attrRegex.exec(tagStr)) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : m[3];
    attrs[key] = val;
  }
  return attrs;
}

function extractLinkTagsFromHead(headHtml) {
  const tags = [];
  const linkRegex = /<link\b[^>]*>/gi;
  let m;
  while ((m = linkRegex.exec(headHtml)) !== null) {
    tags.push(parseHtmlTagAttributes(m[0]));
  }
  return tags;
}

async function runPrePublishQualityGates({
  articles,
  protectedHashesBefore,
  existingSlugsBefore = new Set(),
  rootDir = process.cwd(),
  checkHubs = true,
  hubOverrides = null,
  skipReciprocityDiskCheck = false,
  stageName = 'PRE_COMMIT'
}) {
  const sharp = require(path.resolve(rootDir, 'node_modules/sharp'));

  if (!Array.isArray(articles) || articles.length === 0) {
    throw new Error('[P0_GATE_FAILURE] No articles provided to quality gate validator.');
  }

  // [BATCH 24E] Permanent Fail-Closed High-CTR SEO Metadata Quality Gate
  const _b24eDecode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  const _b24eEmojiRx = /\p{Extended_Pictographic}/u;
  const _b24eBoilerRx = /(Exact Formula\s*&\s*Live Calculator|mental math shortcuts,\s*full reference tables,\s*and an instant interactive calculator)/i;
  const _seenTitles = new Set();
  const _seenDescs = new Set();
  for (const _art of articles) {
    const _html = _art && (_art.html || _art.content);
    if (typeof _html === 'string' && !/<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(_html)) {
      const _tMatch = _html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
      const _dMatch = _html.match(/<meta\b[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) || _html.match(/<meta\b[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
      const _ogTMatch = _html.match(/<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
      const _ogDMatch = _html.match(/<meta\b[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
      const _twTMatch = _html.match(/<meta\b[^>]*name=["']twitter:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
      const _twDMatch = _html.match(/<meta\b[^>]*name=["']twitter:description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
      const _t = _tMatch ? _b24eDecode(_tMatch[1].replace(/<[^>]+>/g, ' ')) : '';
      const _d = _dMatch ? _b24eDecode(_dMatch[1]) : '';
      if (!_t || !_d) {
        throw new Error('[P0_MISSING_METADATA] Meta title and meta description are required.');
      }
      if (_t.length !== 55) {
        throw new Error(`[P0_META_TITLE_LENGTH_INVALID] Meta title must be exactly 55 rendered chars (got ${_t.length}): ${_t}`);
      }
      if (_d.length < 140 || _d.length > 145) {
        throw new Error(`[P0_META_DESC_LENGTH_INVALID] Meta description must be 140-145 rendered chars (got ${_d.length})`);
      }
      if (_b24eEmojiRx.test(_t) || _b24eEmojiRx.test(_d)) {
        throw new Error('[P0_META_EMOJI_PROHIBITED] Emojis or decorative pictographs are prohibited in Meta Title and Meta Description.');
      }
      if (_b24eBoilerRx.test(_t) || _b24eBoilerRx.test(_d)) {
        throw new Error('[P0_GENERIC_BOILERPLATE_META] Generic formula/shortcut boilerplate is prohibited in metadata.');
      }
      if (_seenTitles.has(_t)) {
        throw new Error(`[P0_DUPLICATE_META_TITLE] Duplicate meta title detected: ${_t}`);
      }
      if (_seenDescs.has(_d)) {
        throw new Error('[P0_DUPLICATE_META_DESC] Duplicate meta description detected.');
      }
      const _ogT = _ogTMatch ? _b24eDecode(_ogTMatch[1]) : '';
      const _ogD = _ogDMatch ? _b24eDecode(_ogDMatch[1]) : '';
      const _twT = _twTMatch ? _b24eDecode(_twTMatch[1]) : '';
      const _twD = _twDMatch ? _b24eDecode(_twDMatch[1]) : '';
      if (_ogT !== _t || _ogD !== _d || _twT !== _t || _twD !== _d) {
        throw new Error('[P0_SOCIAL_META_MISMATCH] OG and Twitter titles/descriptions must exactly match Meta Title and Meta Description.');
      }
      _seenTitles.add(_t);
      _seenDescs.add(_d);
    }
  }

  // 1. Check all protected files are unmodified and present
  if (protectedHashesBefore instanceof Map) {
    verifyProtectedFilesIntact(protectedHashesBefore, rootDir, stageName);
  }

  // Map in-batch articles by canonical URL so multi-locale batches can cross-verify
  const batchByCanonical = new Map();
  for (const a of articles) {
    if (a.expectedCanonical) batchByCanonical.set(a.expectedCanonical, a);
  }

  // 2. Validate each generated article
  for (const art of articles) {
    const fp = path.isAbsolute(art.filePath) ? art.filePath : path.join(rootDir, art.filePath);
    if (!fs.existsSync(fp)) {
      throw new Error(`[P0_GATE_FAILURE] Article file does not exist: ${art.filePath}`);
    }

    const relNorm = path.relative(rootDir, fp).replace(/\\/g, '/');
    const inferredLang = art.lang || (relNorm.startsWith('es/') ? 'es' : relNorm.startsWith('de/') ? 'de' : relNorm.startsWith('pt/') ? 'pt' : 'en');

    // Locale-aware duplicate slug check
    if (art.slug) {
      const slugSet = existingSlugsBefore instanceof Set
        ? existingSlugsBefore
        : (existingSlugsBefore && existingSlugsBefore[inferredLang]);
      if (slugSet instanceof Set && slugSet.has(art.slug)) {
        throw new Error(`[P0_GATE_FAILURE] Duplicate article slug detected for locale '${inferredLang}': ${art.slug}`);
      }
    }

    const html = fs.readFileSync(fp, 'utf8');

    // HTML structure, root <html lang="...">, & <head> integrity
    if (!/^<!DOCTYPE html>/i.test(html.trim())) {
      throw new Error(`[P0_GATE_FAILURE] Missing <!DOCTYPE html> in ${art.filePath}`);
    }
    const htmlTagMatch = html.match(/<html\b[^>]*>/i);
    if (!htmlTagMatch) {
      throw new Error(`[P0_GATE_FAILURE] Missing <html> root tag in ${art.filePath}`);
    }
    const htmlRootAttrs = parseHtmlTagAttributes(htmlTagMatch[0]);
    const htmlRootLang = (htmlRootAttrs.lang || '').toLowerCase().split('-')[0];
    if (!htmlRootLang || htmlRootLang !== inferredLang) {
      throw new Error(`[P0_GATE_FAILURE] Root <html lang="${htmlRootAttrs.lang || ''}"> does not match expected locale '${inferredLang}' in ${art.filePath}`);
    }
    const headMatches = html.match(/<head>[\s\S]*?<\/head>/gi) || [];
    if (headMatches.length !== 1) {
      throw new Error(`[P0_GATE_FAILURE] Missing or duplicate <head> in ${art.filePath}`);
    }
    const head = headMatches[0];
    if (/>>/.test(head)) {
      throw new Error(`[P0_GATE_FAILURE] Stray '>>' detected inside <head> of ${art.filePath}`);
    }

    // Title, meta description, H1
    const titleM = head.match(/<title>([^<]+)<\/title>/i);
    const descM = head.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (!titleM || !titleM[1].trim() || !descM || !descM[1].trim() || h1Matches.length !== 1 || !h1Matches[0][1].trim()) {
      throw new Error(`[P0_GATE_FAILURE] Invalid or missing <title>, <meta name="description">, or <h1> in ${art.filePath}`);
    }

    // Order-independent <link> extraction for Canonical and Hreflang (GATE-04)
    const headLinks = extractLinkTagsFromHead(head);
    const canonicalLinks = headLinks.filter(l => (l.rel || '').toLowerCase() === 'canonical');
    if (canonicalLinks.length !== 1 || !canonicalLinks[0].href || (art.expectedCanonical && canonicalLinks[0].href !== art.expectedCanonical)) {
      const foundCan = canonicalLinks.length > 0 ? canonicalLinks[0].href : 'NONE';
      throw new Error(`[P0_GATE_FAILURE] Invalid canonical (${foundCan}) in ${art.filePath}; expected ${art.expectedCanonical}`);
    }
    const pageCanonical = canonicalLinks[0].href;

    // GATE-04: Hardened Order-Independent Reciprocal Localized Hreflang Validation
    const alternateHlLinks = headLinks.filter(l => (l.rel || '').toLowerCase() === 'alternate' && l.hreflang !== undefined);
    const requiredHlLangs = ['en', 'es', 'de', 'pt', 'x-default'];
    const hlMap = new Map();
    for (const l of alternateHlLinks) {
      const code = l.hreflang;
      const url = l.href || '';
      if (!url) {
        throw new Error(`[P0_GATE_FAILURE] Missing href attribute on hreflang='${code}' in ${art.filePath}`);
      }
      if (!requiredHlLangs.includes(code)) {
        throw new Error(`[P0_GATE_FAILURE] Unsupported hreflang locale code '${code}' in ${art.filePath}`);
      }
      if (hlMap.has(code)) {
        throw new Error(`[P0_GATE_FAILURE] Duplicate hreflang='${code}' detected in ${art.filePath}`);
      }
      hlMap.set(code, url);
    }
    for (const reqLang of requiredHlLangs) {
      if (!hlMap.has(reqLang)) {
        throw new Error(`[P0_GATE_FAILURE] Missing hreflang="${reqLang}" in ${art.filePath}`);
      }
    }
    if (hlMap.get('x-default') !== hlMap.get('en')) {
      throw new Error(`[P0_GATE_FAILURE] hreflang x-default (${hlMap.get('x-default')}) does not match en (${hlMap.get('en')}) in ${art.filePath}`);
    }
    if (hlMap.get(inferredLang) !== pageCanonical) {
      throw new Error(`[P0_GATE_FAILURE] Self hreflang[${inferredLang}] (${hlMap.get(inferredLang)}) does not match canonical (${pageCanonical}) in ${art.filePath}`);
    }

    const expectedPrefixByLang = {
      en: 'https://www.omniconverter.co.uk/blog/',
      es: 'https://www.omniconverter.co.uk/es/blog/',
      de: 'https://www.omniconverter.co.uk/de/blog/',
      pt: 'https://www.omniconverter.co.uk/pt/blog/'
    };
    for (const lCode of ['en', 'es', 'de', 'pt']) {
      const targetUrl = hlMap.get(lCode);
      if (!targetUrl.startsWith(expectedPrefixByLang[lCode])) {
        throw new Error(`[P0_GATE_FAILURE] Incorrect locale target URL '${targetUrl}' for hreflang="${lCode}" in ${art.filePath}`);
      }
      if (!skipReciprocityDiskCheck) {
        const relTarget = targetUrl.replace('https://www.omniconverter.co.uk/', '') + '.html';
        const batchEntry = batchByCanonical.get(targetUrl);
        const targetDiskPath = batchEntry
          ? (path.isAbsolute(batchEntry.filePath) ? batchEntry.filePath : path.join(rootDir, batchEntry.filePath))
          : path.join(rootDir, relTarget);
        if (!fs.existsSync(targetDiskPath)) {
          throw new Error(`[P0_GATE_FAILURE] Hreflang target file does not exist on disk for ${lCode}: ${relTarget} (referenced in ${art.filePath})`);
        }
        const targetHtml = fs.readFileSync(targetDiskPath, 'utf8');
        const targetHtmlTagM = targetHtml.match(/<html\b[^>]*>/i);
        const targetRootLang = targetHtmlTagM ? (parseHtmlTagAttributes(targetHtmlTagM[0]).lang || '').toLowerCase().split('-')[0] : '';
        if (targetRootLang !== lCode) {
          throw new Error(`[P0_GATE_FAILURE] Hreflang target ${relTarget} root <html lang="${targetRootLang}"> does not match target locale '${lCode}'`);
        }
        const targetHead = (targetHtml.match(/<head>[\s\S]*?<\/head>/i) || [''])[0];
        const targetLinks = extractLinkTagsFromHead(targetHead);
        const targetCans = targetLinks.filter(l => (l.rel || '').toLowerCase() === 'canonical');
        if (targetCans.length !== 1 || targetCans[0].href !== targetUrl) {
          const foundTCan = targetCans.length > 0 ? targetCans[0].href : 'NONE';
          throw new Error(`[P0_GATE_FAILURE] Hreflang target ${relTarget} canonical (${foundTCan}) does not match hreflang URL (${targetUrl})`);
        }
        const targetHls = new Map();
        for (const tl of targetLinks) {
          if ((tl.rel || '').toLowerCase() === 'alternate' && tl.hreflang !== undefined) {
            if (targetHls.has(tl.hreflang)) {
              throw new Error(`[P0_GATE_FAILURE] Duplicate hreflang='${tl.hreflang}' in target ${relTarget}`);
            }
            targetHls.set(tl.hreflang, tl.href || '');
          }
        }
        for (const [k, v] of hlMap.entries()) {
          if (targetHls.get(k) !== v) {
            throw new Error(`[P0_GATE_FAILURE] Non-reciprocal hreflang="${k}" in ${relTarget}: expected '${v}', found '${targetHls.get(k) || 'MISSING'}'`);
          }
        }
      }
    }

    // JSON-LD validity
    const ldMatches = [...head.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    if (ldMatches.length === 0) {
      throw new Error(`[P0_GATE_FAILURE] Missing application/ld+json in ${art.filePath}`);
    }
    for (const m of ldMatches) {
      try {
        JSON.parse(m[1]);
      } catch (e) {
        throw new Error(`[P0_GATE_FAILURE] Invalid JSON-LD in ${art.filePath}: ${e.message}`);
      }
    }

    // Skip link, main#main-content, and /pwa-installer.js
    const skipMatches = html.match(/<a\s+href="#main-content"\s+class="skip-link">/gi) || [];
    const mainMatches = html.match(/<main\b[^>]*\bid="main-content"[^>]*>/gi) || [];
    const pwaMatches = html.match(/<script\s+src="\/pwa-installer\.js"\s+defer><\/script>/gi) || [];
    if (skipMatches.length !== 1 || mainMatches.length !== 1 || pwaMatches.length !== 1) {
      throw new Error(`[P0_GATE_FAILURE] Accessibility/PWA gate failed in ${art.filePath} (skip=${skipMatches.length}, mainId=${mainMatches.length}, pwa=${pwaMatches.length})`);
    }

    // AdSense publisher ID and ad containers
    if (!html.includes('ca-pub-4766868021895107') || (html.match(/<ins\s+class="adsbygoogle"/gi) || []).length < 2) {
      throw new Error(`[P0_GATE_FAILURE] Missing AdSense publisher ID or ad slots in ${art.filePath}`);
    }

    // Calculator elements
    for (const reqId of ['liveToolInput', 'liveToolFromUnit', 'liveToolToUnit', 'liveToolSwapBtn', 'liveToolResultVal']) {
      if (!html.includes(`id="${reqId}"`)) {
        throw new Error(`[P0_GATE_FAILURE] Missing calculator element #${reqId} in ${art.filePath}`);
      }
    }

    // GATE-15: Multilingual Unsupported Claims Check (EN, DE, ES, PT)
    for (const pat of UNSUPPORTED_CLAIM_PATTERNS) {
      if (pat.regex.test(html)) {
        throw new Error(`[P0_GATE_FAILURE] Unsupported product/converter claim (${pat.id}) detected in ${art.filePath}`);
      }
    }

    // Images existence & intrinsic dimensions match via sharp
    const imgTags = [...html.matchAll(/<img\b([^>]*)>/gi)];
    if (imgTags.length < 2) {
      throw new Error(`[P0_GATE_FAILURE] Missing logo or hero <img> in ${art.filePath}`);
    }
    for (const im of imgTags) {
      const attrs = im[1];
      const srcM = attrs.match(/\bsrc="([^"]+)"/i);
      const wM = attrs.match(/\bwidth="(\d+)"/i);
      const hM = attrs.match(/\bheight="(\d+)"/i);
      if (!srcM || !wM || !hM) {
        throw new Error(`[P0_GATE_FAILURE] <img> missing src, width, or height in ${art.filePath}`);
      }
      const diskImg = path.join(rootDir, srcM[1].replace(/^\//, '').split('?')[0]);
      if (!fs.existsSync(diskImg)) {
        throw new Error(`[P0_GATE_FAILURE] Referenced image file does not exist on disk: ${srcM[1]} in ${art.filePath}`);
      }
      const meta = await sharp(diskImg).metadata();
      if (meta.width !== Number(wM[1]) || meta.height !== Number(hM[1])) {
        throw new Error(`[P0_GATE_FAILURE] Image dimension mismatch for ${srcM[1]} in ${art.filePath}: HTML=${wM[1]}x${hM[1]} vs intrinsic=${meta.width}x${meta.height}`);
      }
    }

    // Internal links existence check
    const internalHrefs = [...html.matchAll(/\bhref="(\/[^"#?]*)"/gi)].map(m => m[1]);
    for (const href of internalHrefs) {
      if (href === '/' || href === '/es/' || href === '/de/' || href === '/pt/') continue;
      if (href.endsWith('.xml') || href.endsWith('.ico') || href.endsWith('.css') || href.endsWith('.js') || href.endsWith('.png') || href.endsWith('.json') || href.endsWith('.svg') || href.endsWith('.webp') || href.endsWith('.txt')) {
        const assetP = path.join(rootDir, href.replace(/^\//, ''));
        if (!fs.existsSync(assetP)) {
          throw new Error(`[P0_GATE_FAILURE] Broken internal asset link ${href} in ${art.filePath}`);
        }
        continue;
      }
      const htmlCandidate = path.join(rootDir, `${href.replace(/^\//, '')}.html`);
      const indexCandidate = path.join(rootDir, href.replace(/^\//, ''), 'index.html');
      if (!fs.existsSync(htmlCandidate) && !fs.existsSync(indexCandidate)) {
        throw new Error(`[P0_GATE_FAILURE] Broken internal link ${href} in ${art.filePath}`);
      }
    }
  }

  // 3. GATE-14 & GATE-15 on all 4 localized blog hubs (#blogGrid + DIRECTORY_BLOCK + unsupported claims)
  if (checkHubs) {
    const hubSpecs = [
      { rel: 'blog.html', prefix: '/blog/' },
      { rel: 'es/blog.html', prefix: '/es/blog/' },
      { rel: 'de/blog.html', prefix: '/de/blog/' },
      { rel: 'pt/blog.html', prefix: '/pt/blog/' }
    ];
    for (const hs of hubSpecs) {
      const hubPath = (hubOverrides && hubOverrides[hs.rel]) || path.join(rootDir, hs.rel);
      if (fs.existsSync(hubPath)) {
        const hubHtml = fs.readFileSync(hubPath, 'utf8');
        for (const pat of UNSUPPORTED_CLAIM_PATTERNS) {
          if (pat.regex.test(hubHtml)) {
            throw new Error(`[P0_GATE_FAILURE] Unsupported claim (${pat.id}) detected in ${hs.rel}`);
          }
        }
        const gridM = hubHtml.match(/<section class="blog-cards-grid" id="blogGrid">[\s\S]*?<\/section>/);
        if (gridM) {
          const cardBlocks = [...gridM[0].matchAll(/<article class="blog-card"[\s\S]*?<\/article>/gi)].map(m => m[0]);
          const cardCanonicalHrefs = [];
          for (let cIdx = 0; cIdx < cardBlocks.length; cIdx++) {
            const cardHtml = cardBlocks[cIdx];
            const cardAnchors = [...cardHtml.matchAll(/<a\b[^>]*>/gi)]
              .map(m => parseHtmlTagAttributes(m[0]).href)
              .filter(Boolean);
            if (cardAnchors.length === 0) {
              throw new Error(`[P0_GATE_FAILURE] Blog card #${cIdx + 1} in ${hs.rel} #blogGrid has no anchor links`);
            }
            const primaryHref = cardAnchors[0];
            for (const aHref of cardAnchors) {
              if (!aHref.startsWith(hs.prefix)) {
                throw new Error(`[P0_GATE_FAILURE] Cross-locale card link '${aHref}' in ${hs.rel} #blogGrid (card #${cIdx + 1})`);
              }
              if (aHref !== primaryHref) {
                throw new Error(`[P0_GATE_FAILURE] Mismatched internal anchor links inside card #${cIdx + 1} in ${hs.rel} #blogGrid ('${primaryHref}' vs '${aHref}')`);
              }
            }
            cardCanonicalHrefs.push(primaryHref);
          }
          if (cardCanonicalHrefs.length !== new Set(cardCanonicalHrefs).size) {
            throw new Error(`[P0_GATE_FAILURE] Duplicate article cards detected in ${hs.rel} #blogGrid`);
          }
        }
        const dirM = hubHtml.match(/<!-- DIRECTORY_BLOCK -->[\s\S]*?<\/section>/);
        if (dirM) {
          const dirHrefs = [...dirM[0].matchAll(/<li><a href="([^"]+)"/g)].map(m => m[1]);
          if (dirHrefs.length !== new Set(dirHrefs).size) {
            throw new Error(`[P0_GATE_FAILURE] Duplicate article links detected in ${hs.rel} DIRECTORY_BLOCK`);
          }
          for (const dh of dirHrefs) {
            if (!dh.startsWith(hs.prefix)) {
              throw new Error(`[P0_GATE_FAILURE] Cross-locale directory link '${dh}' in ${hs.rel} DIRECTORY_BLOCK`);
            }
          }
        }
      }
    }
  }

  return { passed: true, checkedArticles: articles.length };
}

// ─── INTERACTIVE IN-PAGE CONVERTER GENERATOR ──────────────────────────────────
function getInteractiveWidget(rawKw, category, toolLink) {
  const kw = rawKw.toLowerCase();
  let units = [];
  let defaultFrom = '';
  let defaultTo = '';
  let defaultVal = '1';

  const numMatch = kw.match(/\b(\d+(?:\.\d+)?)\b/);
  if (numMatch) {
    defaultVal = numMatch[1];
  }

  if (kw.includes('fahrenheit') || kw.includes('celsius') || kw.includes('kelvin') || category.toLowerCase().includes('temperature')) {
    units = [
      { id: 'F', name: 'Fahrenheit (°F)' },
      { id: 'C', name: 'Celsius (°C)' },
      { id: 'K', name: 'Kelvin (K)' },
      { id: 'R', name: 'Rankine (°R)' }
    ];
    defaultFrom = kw.includes('celsius') && !kw.startsWith('fahrenheit') ? 'C' : 'F';
    defaultTo = defaultFrom === 'F' ? 'C' : 'F';
    if (!numMatch) defaultVal = '50';
  } else if (kw.includes('kg') || kw.includes('pound') || kw.includes('lbs') || kw.includes('gram') || kw.includes('ounce') || kw.includes('stone') || category.toLowerCase().includes('weight')) {
    units = [
      { id: 'kg', name: 'Kilograms (kg)' },
      { id: 'lb', name: 'Pounds (lbs)' },
      { id: 'oz', name: 'Ounces (oz)' },
      { id: 'g', name: 'Grams (g)' },
      { id: 'st', name: 'Stones (st)' }
    ];
    defaultFrom = (kw.includes('pound') || kw.includes('lbs')) ? 'lb' : 'kg';
    defaultTo = defaultFrom === 'kg' ? 'lb' : 'kg';
    if (!numMatch) defaultVal = '100';
  } else if (kw.includes('cup') || kw.includes('liter') || kw.includes('litre') || kw.includes('ml') || kw.includes('gallon') || category.toLowerCase().includes('volume')) {
    units = [
      { id: 'ml', name: 'Milliliters (mL)' },
      { id: 'l', name: 'Liters (L)' },
      { id: 'cup', name: 'US Cups (cup)' },
      { id: 'gal', name: 'US Gallons (gal)' },
      { id: 'floz', name: 'Fluid Ounces (fl oz)' },
      { id: 'tbsp', name: 'Tablespoons (tbsp)' },
      { id: 'tsp', name: 'Teaspoons (tsp)' }
    ];
    defaultFrom = kw.includes('cup') ? 'cup' : (kw.includes('liter') || kw.includes('litre') ? 'l' : 'ml');
    defaultTo = defaultFrom === 'ml' ? 'cup' : 'ml';
    if (!numMatch) defaultVal = '500';
  } else if (kw.includes('mph') || kw.includes('kmh') || kw.includes('knot') || category.toLowerCase().includes('speed')) {
    units = [
      { id: 'mph', name: 'Miles per hour (mph)' },
      { id: 'kmh', name: 'Kilometers per hour (km/h)' },
      { id: 'ms', name: 'Meters per second (m/s)' },
      { id: 'knot', name: 'Knots (kn)' }
    ];
    defaultFrom = kw.includes('mph') ? 'mph' : 'kmh';
    defaultTo = defaultFrom === 'kmh' ? 'mph' : 'kmh';
    if (!numMatch) defaultVal = '100';
  } else if (kw.includes('meter') || kw.includes('feet') || kw.includes('foot') || kw.includes('inch') || kw.includes('cm') || kw.includes('mile') || category.toLowerCase().includes('length')) {
    units = [
      { id: 'm', name: 'Meters (m)' },
      { id: 'km', name: 'Kilometers (km)' },
      { id: 'ft', name: 'Feet (ft)' },
      { id: 'in', name: 'Inches (in)' },
      { id: 'cm', name: 'Centimeters (cm)' },
      { id: 'mm', name: 'Millimeters (mm)' },
      { id: 'yd', name: 'Yards (yd)' },
      { id: 'mi', name: 'Miles (mi)' }
    ];
    defaultFrom = (kw.includes('feet') || kw.includes('foot')) ? 'ft' : (kw.includes('inch') ? 'in' : 'm');
    defaultTo = defaultFrom === 'm' ? 'ft' : 'm';
    if (!numMatch) defaultVal = '10';
  } else if (kw.includes('hour') || kw.includes('minute') || kw.includes('second') || category.toLowerCase().includes('time')) {
    units = [
      { id: 'hr', name: 'Hours (hr)' },
      { id: 'min', name: 'Minutes (min)' },
      { id: 'sec', name: 'Seconds (sec)' },
      { id: 'day', name: 'Days (day)' }
    ];
    defaultFrom = kw.includes('hour') ? 'hr' : 'min';
    defaultTo = defaultFrom === 'hr' ? 'min' : 'hr';
    if (!numMatch) defaultVal = '24';
  } else if (kw.includes('usd') || kw.includes('aud') || kw.includes('vnd') || kw.includes('gbp') || kw.includes('won') || kw.includes('rupiah') || kw.includes('currency') || kw.includes('forex') || category.toLowerCase().includes('currency')) {
    units = [
      { id: 'USD', name: 'US Dollar ($)' },
      { id: 'AUD', name: 'Australian Dollar (A$)' },
      { id: 'EUR', name: 'Euro (€)' },
      { id: 'GBP', name: 'British Pound (£)' },
      { id: 'CAD', name: 'Canadian Dollar (C$)' },
      { id: 'JPY', name: 'Japanese Yen (¥)' },
      { id: 'INR', name: 'Indian Rupee (₹)' },
      { id: 'VND', name: 'Vietnamese Dong (₫)' }
    ];
    defaultFrom = kw.includes('aud') && !kw.includes('to aud') ? 'AUD' : (kw.includes('gbp') ? 'GBP' : (kw.includes('eur') ? 'EUR' : 'USD'));
    defaultTo = defaultFrom === 'USD' ? (kw.includes('aud') ? 'AUD' : (kw.includes('gbp') ? 'GBP' : 'EUR')) : 'USD';
    if (!numMatch) defaultVal = '5';
  } else {
    units = [
      { id: 'sqm', name: 'Square Meters (m²)' },
      { id: 'sqft', name: 'Square Feet (sq ft)' },
      { id: 'acre', name: 'Acres (ac)' },
      { id: 'ha', name: 'Hectares (ha)' }
    ];
    defaultFrom = 'sqm';
    defaultTo = 'sqft';
    if (!numMatch) defaultVal = '100';
  }

  const widgetHtml = `
      <!-- Embedded Live Interactive In-Page Calculator -->
      <div style="background:var(--bg-elevated); border:1px solid var(--card-border); border-radius:var(--radius-xl); padding:1.5rem; margin:2rem 0; box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="margin:0; font-size:1.2rem; font-weight:800; color:var(--text-main);">⚡ Live In-Page Conversion Calculator</h3>
          <span style="font-size:0.8rem; background:rgba(99,102,241,0.12); color:var(--primary-600); padding:0.25rem 0.65rem; border-radius:999px; font-weight:700;">Instant Calculation</span>
        </div>
        <p style="font-size:0.92rem; color:var(--text-muted); margin:0 0 1.25rem 0;">Type any number below to calculate instant results with standard conversion ratios:</p>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:1rem; align-items:flex-end;">
          <div>
            <label for="liveToolInput" style="display:block; font-size:0.85rem; font-weight:700; margin-bottom:0.4rem; color:var(--text-muted);">Enter Value</label>
            <input type="number" id="liveToolInput" value="${defaultVal}" step="any" style="width:100%; padding:0.75rem 1rem; border:1px solid var(--card-border); border-radius:var(--radius-md); background:var(--bg-surface); color:var(--text-main); font-size:1.1rem; font-weight:700; box-sizing:border-box;">
          </div>
          <div>
            <label for="liveToolFromUnit" style="display:block; font-size:0.85rem; font-weight:700; margin-bottom:0.4rem; color:var(--text-muted);">From Unit</label>
            <select id="liveToolFromUnit" style="width:100%; padding:0.75rem 1rem; border:1px solid var(--card-border); border-radius:var(--radius-md); background:var(--bg-surface); color:var(--text-main); font-size:1rem; font-weight:600; box-sizing:border-box;">
              ${units.map(u => `<option value="${u.id}" ${u.id === defaultFrom ? 'selected' : ''}>${u.name}</option>`).join('\n              ')}
            </select>
          </div>
          <div style="display:flex; justify-content:center; align-items:center;">
            <button type="button" id="liveToolSwapBtn" title="Swap Units" style="width:100%; padding:0.75rem; border:1px solid var(--card-border); border-radius:var(--radius-md); background:var(--bg-surface); color:var(--text-main); cursor:pointer; font-weight:700;">⇄ Swap Units</button>
          </div>
          <div>
            <label for="liveToolToUnit" style="display:block; font-size:0.85rem; font-weight:700; margin-bottom:0.4rem; color:var(--text-muted);">To Unit</label>
            <select id="liveToolToUnit" style="width:100%; padding:0.75rem 1rem; border:1px solid var(--card-border); border-radius:var(--radius-md); background:var(--bg-surface); color:var(--text-main); font-size:1rem; font-weight:600; box-sizing:border-box;">
              ${units.map(u => `<option value="${u.id}" ${u.id === defaultTo ? 'selected' : ''}>${u.name}</option>`).join('\n              ')}
            </select>
          </div>
        </div>

        <div style="margin-top:1.25rem; padding:1.25rem; background:var(--bg-surface); border-radius:var(--radius-lg); border:1px solid var(--card-border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
          <div>
            <div style="font-size:0.82rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted);">Converted Result</div>
            <div id="liveToolResultVal" style="font-size:1.8rem; font-weight:800; color:var(--primary-600); margin-top:0.2rem;">--</div>
            <div id="liveToolFormulaText" style="font-size:0.85rem; color:var(--text-muted); margin-top:0.25rem;">Live formula calculation</div>
          </div>
          <button type="button" id="liveToolCopyBtn" class="tab-btn active" style="padding:0.6rem 1.25rem; font-weight:700; border:none; cursor:pointer;">📋 Copy Result</button>
        </div>
      </div>`;

  const widgetScript = `
  <script>
  (function() {
    const input = document.getElementById('liveToolInput');
    const fromSel = document.getElementById('liveToolFromUnit');
    const toSel = document.getElementById('liveToolToUnit');
    const swapBtn = document.getElementById('liveToolSwapBtn');
    const resVal = document.getElementById('liveToolResultVal');
    const formulaText = document.getElementById('liveToolFormulaText');
    const copyBtn = document.getElementById('liveToolCopyBtn');

    const rates = {
      g: 1, kg: 1000, lb: 453.59237, oz: 28.349523125, st: 6350.29318,
      ml: 1, l: 1000, cup: 236.5882365, gal: 3785.411784, floz: 29.5735295625, tbsp: 14.78676478125, tsp: 4.92892159375,
      m: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254, yd: 0.9144, mi: 1609.344,
      kmh: 1, mph: 1.609344, ms: 3.6, knot: 1.852,
      sec: 1, min: 60, hr: 3600, day: 86400,
      sqm: 1, sqft: 0.09290304, acre: 4046.8564224, ha: 10000
    };

    function convertTemp(val, from, to) {
      let k;
      if (from === 'C') k = val + 273.15;
      else if (from === 'F') k = (val - 32) * 5/9 + 273.15;
      else if (from === 'K') k = val;
      else if (from === 'R') k = val * 5/9;

      if (to === 'C') return k - 273.15;
      if (to === 'F') return (k - 273.15) * 9/5 + 32;
      if (to === 'K') return k;
      if (to === 'R') return k * 9/5;
      return k;
    }

    function calculate() {
      if (!input || !resVal || !formulaText) return;
      const val = parseFloat(input.value);
      if (isNaN(val)) {
        resVal.textContent = '--';
        formulaText.textContent = 'Please enter a valid numeric value.';
        return;
      }
      const from = fromSel ? fromSel.value : '';
      const to = toSel ? toSel.value : '';

      let result;
      if (['F','C','K','R'].includes(from) && ['F','C','K','R'].includes(to)) {
        result = convertTemp(val, from, to);
        formulaText.textContent = val + ' ' + from + ' = ' + result.toFixed(2) + ' ' + to;
      } else if (['USD','AUD','EUR','GBP','CAD','JPY','INR','VND'].includes(from) && ['USD','AUD','EUR','GBP','CAD','JPY','INR','VND'].includes(to)) {
        const fx = { USD: 1, AUD: 1.4258, EUR: 0.8784, GBP: 0.7556, CAD: 1.4149, JPY: 157.489, INR: 95.9279, VND: 25936.55, IDR: 17921.04, KRW: 1356.04, TRY: 48.9485 };
        const rate = fx[to] / fx[from];
        result = val * rate;
        formulaText.textContent = '1 ' + from + ' = ' + (rate >= 1 ? rate.toFixed(4) : rate.toPrecision(4)) + ' ' + to;
      } else if (rates[from] && rates[to]) {
        const inBase = val * rates[from];
        result = inBase / rates[to];
        formulaText.textContent = val + ' ' + from + ' × (' + rates[from] + ' / ' + rates[to] + ') = ' + result.toFixed(4) + ' ' + to;
      } else {
        result = val;
        formulaText.textContent = val + ' ' + from + ' = ' + result + ' ' + to;
      }

      const formatted = Math.abs(result % 1) < 1e-4 ? result.toFixed(0) : (Math.abs(result) > 100 ? result.toFixed(2) : result.toFixed(4));
      resVal.textContent = formatted + ' ' + to;
    }

    if (input && fromSel && toSel) {
      input.addEventListener('input', calculate);
      fromSel.addEventListener('change', calculate);
      toSel.addEventListener('change', calculate);
    }

    if (swapBtn) {
      swapBtn.addEventListener('click', function() {
        const temp = fromSel.value;
        fromSel.value = toSel.value;
        toSel.value = temp;
        calculate();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async function() {
        try {
          await navigator.clipboard.writeText(resVal.textContent);
          const orig = copyBtn.textContent;
          copyBtn.textContent = '✓ Copied!';
          setTimeout(() => { copyBtn.textContent = orig; }, 2000);
        } catch(e) {}
      });
    }

    calculate();
  })();
  </script>`;

  return { widgetHtml, widgetScript };
}

// ─── BATCH 28A: RESILIENCE, QUOTA CIRCUIT BREAKER & TRANSACTION UTILITIES ──

const PRIMARY_EN_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'];
const PRIMARY_TRANS_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];

// Whitelist of universal technical symbols, units, currencies, and technical terms
const UNIVERSAL_TECH_WHITELIST = /\b(USD|GBP|EUR|AUD|CAD|JPY|INR|KRW|VND|IDR|TRY|kg|lbs|g|oz|ml|l|gal|cups?|celsius|fahrenheit|kelvin|psi|bar|km|mi|mph|kph|cm|mm|m|ft|in|html|api|seo|omniconverter|url|http|https)\b/gi;

// High-frequency English functional words that must NOT dominate localized prose
const ENGLISH_FUNCTION_WORDS = /\b(the|is|are|was|were|with|from|this|that|which|when|where|why|because|should|could|would|between|always|never|however|furthermore|step-by-step|how to|frequently asked)\b/gi;

const NATIVE_STOP_WORDS = {
  es: /\b(el|la|los|las|un|una|unos|unas|para|como|con|en|por|tabla|fórmula|conversión|cálculo|paso|ejemplo|grados|medida|unidades)\b/gi,
  de: /\b(der|die|das|ein|eine|eines|für|mit|von|umrechnen|tabelle|formel|schritt|beispiel|grad|berechnung|einheiten|anleitung)\b/gi,
  pt: /\b(o|a|os|as|um|uma|uns|umas|para|como|com|em|por|tabela|fórmula|conversão|cálculo|passo|exemplo|graus|medida|unidades)\b/gi
};

/**
 * Classifies an error from the Google GenAI API defensively using structured details.
 */
function classifyApiError(err) {
  const result = {
    httpStatus: (err && err.status) || 0,
    isDailyQuotaExhausted: false,
    isRateLimit429: false,
    isTransient503: false,
    isAuthOrConfigError: false,
    quotaMetric: null,
    retryDelaySeconds: null,
    reason: null,
    rawSummary: (err && err.message ? err.message : String(err || '')).split('\n')[0]
  };

  let errorJson = null;
  if (err && typeof err.message === 'string' && err.message.trim().startsWith('{')) {
    try {
      errorJson = JSON.parse(err.message);
    } catch (_) {}
  }

  const errPayload = errorJson?.error || errorJson || {};
  result.httpStatus = result.httpStatus || errPayload.code || 0;

  const details = Array.isArray(errPayload.details) ? errPayload.details : [];
  for (const item of details) {
    if (item['@type'] && item['@type'].includes('ErrorInfo')) {
      result.reason = item.reason;
      if (item.metadata && item.metadata.quota_metric) {
        result.quotaMetric = item.metadata.quota_metric;
      }
    }
    if (item['@type'] && item['@type'].includes('RetryInfo') && item.retryDelay) {
      const match = String(item.retryDelay).match(/^(\d+(?:\.\d+)?)s?$/);
      if (match) {
        result.retryDelaySeconds = parseFloat(match[1]);
      }
    }
  }

  if (!result.quotaMetric && err && typeof err.message === 'string') {
    const qMatch = err.message.match(/quota_metric["']?\s*:\s*["']([^"']+)["']/i);
    if (qMatch) result.quotaMetric = qMatch[1];
  }
  if (result.retryDelaySeconds === null && err && typeof err.message === 'string') {
    const rMatch = err.message.match(/retryDelay["']?\s*:\s*["']?(\d+)s?["']?/i);
    if (rMatch) result.retryDelaySeconds = parseInt(rMatch[1], 10);
  }

  if (result.httpStatus === 429) {
    result.isRateLimit429 = true;
    const isPerDayMetric = result.quotaMetric && (
      result.quotaMetric.includes('per_day') ||
      result.quotaMetric.includes('requests_per_day') ||
      result.quotaMetric.includes('tokens_per_day') ||
      result.quotaMetric.includes('input_tokens_per_day')
    );
    const hasDailyProse = /requests per day limit exceeded|daily limit exceeded/i.test(err?.message || '');
    if (isPerDayMetric || hasDailyProse) {
      result.isDailyQuotaExhausted = true;
    }
  } else if ([500, 502, 503, 504].includes(result.httpStatus)) {
    result.isTransient503 = true;
  } else if ([400, 401, 403, 404].includes(result.httpStatus)) {
    result.isAuthOrConfigError = true;
  }

  return result;
}

/**
 * Shared pipeline circuit breaker for confirmed daily quota exhaustion.
 */
const pipelineCircuitBreaker = {
  isDailyQuotaTripped: false,
  tripReason: null,
  trip(metric, delaySeconds) {
    this.isDailyQuotaTripped = true;
    this.tripReason = `Daily quota exhausted [metric: ${metric || 'unknown'}, delay: ${delaySeconds || 'unknown'}s]`;
    console.error(`\n[CIRCUIT BREAKER TRIPPED] ${this.tripReason}. Halting all further Google API calls.`);
  },
  reset() {
    this.isDailyQuotaTripped = false;
    this.tripReason = null;
  },
  isOpen() {
    return this.isDailyQuotaTripped;
  }
};

/**
 * Executes a Gemini API call with dual-level timeout protection and resource release in finally.
 */
async function callGeminiWithTimeout(apiCallFn, perAttemptTimeoutMs = 65000, overallDeadlineMs = 120000) {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`[DEADLINE_EXCEEDED] Operation deadline exceeded (${overallDeadlineMs}ms)`));
  }, overallDeadlineMs);
  if (timer && typeof timer.unref === 'function') timer.unref();

  try {
    return await apiCallFn({
      abortSignal: controller.signal,
      httpOptions: {
        timeout: perAttemptTimeoutMs,
        retryOptions: { attempts: 1 }
      }
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validates localized content against mixed-language, untranslated blocks, and structural truncation.
 */
function validateLocalizedHtml(locBodyHtml, enBodyHtml, lang) {
  const issues = [];
  if (!locBodyHtml || typeof locBodyHtml !== 'string') {
    return { isValid: false, issues: ['Empty localized bodyHtml'] };
  }

  const enLen = (enBodyHtml || '').length;
  const locLen = locBodyHtml.length;
  if (enLen > 0) {
    if (locLen < 0.50 * enLen) {
      issues.push(`Localized body length (${locLen}) is < 50% of English length (${enLen})`);
    }
    if (locLen > 1.85 * enLen) {
      issues.push(`Localized body length (${locLen}) is > 185% of English length (${enLen})`);
    }
  }

  const blockMatches = locBodyHtml.match(/<(p|li|h[2-4])[^>]*>([\s\S]*?)<\/\1>/gi) || [];
  let taintedParagraphs = 0;
  let validNativeBlocks = 0;

  for (const block of blockMatches) {
    const cleanText = block.replace(/<[^>]+>/g, ' ').replace(UNIVERSAL_TECH_WHITELIST, ' ');
    const engMatches = cleanText.match(ENGLISH_FUNCTION_WORDS) || [];
    const nativeMatches = cleanText.match(NATIVE_STOP_WORDS[lang]) || [];

    if (engMatches.length >= 3 && nativeMatches.length < 2) {
      taintedParagraphs++;
    }
    if (nativeMatches.length >= 2) {
      validNativeBlocks++;
    }
  }

  if (taintedParagraphs > 0) {
    issues.push(`Detected ${taintedParagraphs} untranslated English prose blocks in "${lang}"`);
  }
  if (validNativeBlocks < 2) {
    issues.push(`Insufficient native language density: only ${validNativeBlocks} blocks contain valid "${lang}" vocabulary`);
  }

  const enHasTable = (enBodyHtml || '').includes('<table');
  const locHasTable = locBodyHtml.includes('<table');
  if (enHasTable && !locHasTable) {
    issues.push(`English contains a conversion table but "${lang}" translation is missing <table>`);
  }
  if (locHasTable) {
    const enRows = (enBodyHtml.match(/<tr\b/gi) || []).length;
    const locRows = (locBodyHtml.match(/<tr\b/gi) || []).length;
    if (Math.abs(enRows - locRows) > 2) {
      issues.push(`Table row mismatch in "${lang}": ${locRows} rows found vs ${enRows} expected`);
    }
  }

  for (const tag of ['div', 'table', 'tr', 'p']) {
    const opens = (locBodyHtml.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;
    const closes = (locBodyHtml.match(new RegExp(`</${tag}>`, 'gi')) || []).length;
    if (opens !== closes) {
      issues.push(`Unbalanced <${tag}> tags in "${lang}" (${opens} open vs ${closes} close)`);
    }
  }

  return {
    isValid: issues.length === 0,
    issues
  };
}

/**
 * Writes data to disk and guarantees physical flush via fsyncSync.
 */
function writeDurableFile(filePath, content) {
  const fd = fs.openSync(filePath, 'w');
  try {
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    fs.writeSync(fd, buf, 0, buf.length, 0);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Acquires an exclusive lock file to prevent concurrent publisher runs.
 */
function acquirePublisherLock(lockPath = '.publisher.lock') {
  try {
    const fd = fs.openSync(lockPath, 'wx');
    const lockData = JSON.stringify({
      pid: process.pid,
      acquiredAt: new Date().toISOString()
    });
    fs.writeSync(fd, lockData);
    fs.fsyncSync(fd);
    process.once('exit', () => releasePublisherLock(lockPath, fd));
    return fd;
  } catch (err) {
    if (err.code === 'EEXIST') {
      try {
        let existing = null;
        try {
          existing = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
        } catch (_) {}
        if (!existing || typeof existing.pid !== 'number') {
          console.warn(`[WARN] Clearing invalid publisher lock file at ${lockPath}.`);
          try { fs.unlinkSync(lockPath); } catch (_) {}
          return acquirePublisherLock(lockPath);
        }
        let isAlive = false;
        try {
          isAlive = process.kill(existing.pid, 0);
        } catch (checkErr) {
          if (checkErr.code === 'ESRCH') {
            isAlive = false;
          } else {
            throw checkErr;
          }
        }
        if (isAlive) {
          throw new Error(`[LOCK_HELD] Another publisher instance (PID ${existing.pid}) is currently running.`);
        } else {
          console.warn(`[WARN] Clearing stale publisher lock from terminated process (PID ${existing.pid}).`);
          try { fs.unlinkSync(lockPath); } catch (_) {}
          return acquirePublisherLock(lockPath);
        }
      } catch (checkErr) {
        if (checkErr.message && checkErr.message.startsWith('[LOCK_HELD]')) {
          throw checkErr;
        }
        if (checkErr.code === 'ESRCH') {
          console.warn(`[WARN] Clearing stale publisher lock from terminated process.`);
          try { fs.unlinkSync(lockPath); } catch (_) {}
          return acquirePublisherLock(lockPath);
        }
        throw checkErr;
      }
      throw new Error(`[LOCK_HELD] Active lock exists at ${lockPath}`);
    }
    throw err;
  }
}

/**
 * Releases the exclusive publisher lock.
 */
function releasePublisherLock(lockPath = '.publisher.lock', fd = null) {
  try {
    if (fd !== null) {
      try { fs.closeSync(fd); } catch (_) {}
    }
    if (fs.existsSync(lockPath)) {
      fs.unlinkSync(lockPath);
    }
  } catch (_) {}
}

/**
 * Startup recovery: checks for incomplete article transaction and restores consistency.
 */
function checkAndRecoverArticleTransaction(rootDir = process.cwd()) {
  const txParentDir = path.join(rootDir, '.article-tx');
  if (!fs.existsSync(txParentDir)) return { clean: true };

  const entries = fs.readdirSync(txParentDir).filter(f => f.startsWith('tx_'));
  for (const txId of entries) {
    const journalPath = path.join(txParentDir, txId, 'journal.json');
    if (fs.existsSync(journalPath)) {
      rollbackArticleTransaction(journalPath, rootDir);
    }
  }
  return { recovered: true };
}

/**
 * Rolls back an article transaction using verified backup copies.
 */
function rollbackArticleTransaction(journalPath, rootDir = process.cwd()) {
  const crypto = require('crypto');
  const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

  let journal = null;
  try {
    journal = JSON.parse(fs.readFileSync(journalPath, 'utf8'));
  } catch (e) {
    throw new Error(`[P0_ARTICLE_TX_CORRUPT_JOURNAL] Cannot parse transaction journal: ${e.message}`);
  }

  if (journal.status === 'COMMITTED') {
    fs.rmSync(path.dirname(journalPath), { recursive: true, force: true });
    return { status: 'COMMITTED_PREVIOUSLY' };
  }

  console.warn(`[ROLLBACK] Reverting transaction ${journal.transactionId} (previous status: ${journal.status})...`);

  // 1. Verify backups
  for (const [relPath, info] of Object.entries(journal.backups || {})) {
    if (fs.existsSync(info.backupPath)) {
      const diskHash = sha256Buf(fs.readFileSync(info.backupPath));
      if (diskHash !== info.sha256) {
        journal.status = 'CRITICAL_RECOVERY_REQUIRED';
        writeDurableFile(journalPath, JSON.stringify(journal, null, 2));
        throw new Error(`[P0_ARTICLE_TX_BACKUP_CORRUPT] Backup file ${info.backupPath} SHA-256 mismatch.`);
      }
    }
  }

  // 2. Restore live files from backup
  for (const [relPath, info] of Object.entries(journal.backups || {})) {
    if (fs.existsSync(info.backupPath)) {
      const livePath = path.join(rootDir, relPath);
      writeDurableFile(livePath, fs.readFileSync(info.backupPath));
    }
  }

  // 3. Remove any newly created live files that didn't have backups
  for (const relPath of (journal.createdLiveFiles || [])) {
    const livePath = path.join(rootDir, relPath);
    if (!journal.backups?.[relPath] && fs.existsSync(livePath)) {
      try { fs.unlinkSync(livePath); } catch (_) {}
    }
  }

  journal.status = 'ROLLED_BACK';
  writeDurableFile(journalPath, JSON.stringify(journal, null, 2));
  fs.rmSync(path.dirname(journalPath), { recursive: true, force: true });
  console.log(`[ROLLBACK COMPLETE] Transaction ${journal.transactionId} cleanly rolled back.`);
  return { status: 'ROLLED_BACK' };
}

/**
 * Commits a 4-language article cohort using a durable journaled transaction.
 */
function commitArticleTransaction(staging, rootDir = process.cwd(), opts = {}) {
  const crypto = require('crypto');
  const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

  const txId = `tx_${Date.now()}`;
  const txDir = path.join(rootDir, '.article-tx', txId);
  const stagedDir = path.join(txDir, 'staged');
  const backupDir = path.join(txDir, 'backup');
  const journalPath = path.join(txDir, 'journal.json');

  fs.mkdirSync(stagedDir, { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });

  const journal = {
    transactionId: txId,
    startedAt: new Date().toISOString(),
    status: 'PREPARED',
    backups: {},
    staged: {},
    createdLiveFiles: [],
    committedLiveFiles: []
  };

  try {
    // 1. Stage all 4 files and record backups
    for (const [loc, item] of Object.entries(staging)) {
      const livePath = path.join(rootDir, item.relPath);
      const liveExists = fs.existsSync(livePath);

      if (liveExists) {
        const liveBuf = fs.readFileSync(livePath);
        const liveHash = sha256Buf(liveBuf);
        const bakPath = path.join(backupDir, `${loc}.bak`);
        writeDurableFile(bakPath, liveBuf);
        const bakHash = sha256Buf(fs.readFileSync(bakPath));
        if (bakHash !== liveHash) {
          throw new Error(`[P0_ARTICLE_TX_BACKUP_MISMATCH] Backup checksum mismatch for ${item.relPath}`);
        }
        journal.backups[item.relPath] = { backupPath: bakPath, sha256: liveHash };
      }

      const stgPath = path.join(stagedDir, `${loc}.html`);
      writeDurableFile(stgPath, item.html);
      journal.staged[item.relPath] = { stagedPath: stgPath, sha256: sha256Buf(Buffer.from(item.html, 'utf8')) };
    }

    writeDurableFile(journalPath, JSON.stringify(journal, null, 2));

    if (opts.simulatePreparedCrash) {
      throw new Error('Simulated process crash in PREPARED state');
    }

    // 2. Commit phase
    journal.status = 'COMMITTING';
    writeDurableFile(journalPath, JSON.stringify(journal, null, 2));

    for (const [loc, item] of Object.entries(staging)) {
      if (opts.simulateCommitFailAtLocale === loc) {
        throw new Error(`Simulated I/O failure during commit of locale "${loc}"`);
      }
      const livePath = path.join(rootDir, item.relPath);
      const liveDir = path.dirname(livePath);
      if (!fs.existsSync(liveDir)) fs.mkdirSync(liveDir, { recursive: true });

      const stgPath = journal.staged[item.relPath].stagedPath;
      writeDurableFile(livePath, fs.readFileSync(stgPath));
      const postHash = sha256Buf(fs.readFileSync(livePath));
      if (postHash !== journal.staged[item.relPath].sha256) {
        throw new Error(`[P0_ARTICLE_TX_POST_WRITE_MISMATCH] Live checksum mismatch on ${item.relPath}`);
      }
      journal.committedLiveFiles.push(item.relPath);
      if (!journal.backups[item.relPath]) {
        journal.createdLiveFiles.push(item.relPath);
      }
      writeDurableFile(journalPath, JSON.stringify(journal, null, 2));
    }

    // 3. Complete
    journal.status = 'COMMITTED';
    writeDurableFile(journalPath, JSON.stringify(journal, null, 2));
    fs.rmSync(txDir, { recursive: true, force: true });
    console.log(`[ARTICLE_TX] Cohort ${txId} successfully committed across 4 locales.`);
    return { transactionId: txId, status: 'COMMITTED' };
  } catch (err) {
    journal.status = 'ROLLING_BACK';
    journal.failureError = err.message;
    try { writeDurableFile(journalPath, JSON.stringify(journal, null, 2)); } catch (_) {}
    rollbackArticleTransaction(journalPath, rootDir);
    throw err;
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('=== OmniConverter Auto-Publisher ===');

  // AUTO-PUBLISH GATE: Enabled in GitHub Actions CI environment and when explicitly set to true.
  // Can be temporarily paused in CI by setting ENABLE_AUTO_PUBLISH=false in repository variables/secrets.
  const isCI = process.env.GITHUB_ACTIONS === 'true' || process.env.CI === 'true';
  const isExplicitlyDisabled = process.env.ENABLE_AUTO_PUBLISH === 'false' || process.env.ENABLE_AUTO_PUBLISH === '0';
  const isExplicitlyEnabled = process.env.ENABLE_AUTO_PUBLISH === 'true' || process.env.ENABLE_AUTO_PUBLISH === '1';

  if (isExplicitlyDisabled || (!isCI && !isExplicitlyEnabled)) {
    console.log('[AUTO-PUBLISHER DISABLED] Auto-publishing is paused per release gate (set ENABLE_AUTO_PUBLISH=true to enable locally).');
    return;
  }

  // Acquire exclusive publisher lock FIRST
  const publisherLockFd = acquirePublisherLock('.publisher.lock');

  try {
    // Startup crash recovery for article transactions (protected under exclusive publisher lock)
    checkAndRecoverArticleTransaction(process.cwd());

    // Step 0 (PRE_GENERATION): Take trusted baseline snapshot and locale-aware slug sets BEFORE any source mutation
  const protectedHashesBefore = snapshotProtectedFiles(process.cwd(), {
    trustedBaseline: TRUSTED_PROTECTED_BASELINE_HASHES
  });
  verifyProtectedFilesIntact(protectedHashesBefore, process.cwd(), 'PRE_GENERATION');
  const existingSlugsByLocale = collectExistingSlugsByLocale(process.cwd());

  const today = new Date().toISOString().split('T')[0];
  const year = new Date().getFullYear();

  const apiKey = process.env.GEMINI_API_KEY;
  const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!apiKey) {
    console.error('ERROR: GEMINI_API_KEY is missing.');
    process.exit(1);
  }

// ─── CSV KEYWORD PLAN PARSER ──────────────────────────────────────────────────

function parseKeywordPlanCsv(csvText) {
  const lines = csvText.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];

  const headerLine = lines[0];
  const isMultiColumn = headerLine.includes(',') && (
    headerLine.toLowerCase().includes('canonical') || 
    headerLine.toLowerCase().includes('content_type') || 
    headerLine.toLowerCase().includes('role')
  );

  if (!isMultiColumn) {
    return lines
      .map(l => l.replace(/^"|"$/g, '').trim())
      .filter(l => l.length > 0 && l.toLowerCase() !== 'keyword')
      .map(kw => ({
        rawKw: kw,
        slug: slugify(kw),
        category: null,
        priority: 'P2',
        toolLink: null,
        snippetStrategy: null,
        lsiKeywords: []
      }));
  }

  function parseLine(line) {
    const row = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        row.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    row.push(cur.trim());
    return row;
  }

  const rows = lines.slice(1).map(parseLine);
  const clusters = new Map();

  for (const r of rows) {
    if (r.length < 5) continue;
    const [kw, category, cluster, contentType, targetSlug, role, action, intent, priority, toolLink, snippetStrategy] = r;
    const cleanSlug = (targetSlug || '').replace(/^\/blog\//, '').replace(/\.html$/, '').trim() || slugify(kw);
    if (!cleanSlug) continue;

    if (!clusters.has(cleanSlug)) {
      clusters.set(cleanSlug, {
        rawKw: kw,
        slug: cleanSlug,
        category: category || null,
        cluster: cluster || null,
        priority: priority || 'P2',
        toolLink: toolLink ? toolLink.replace('https://www.omniconverter.co.uk', '') : null,
        snippetStrategy: snippetStrategy || null,
        lsiKeywords: []
      });
    }

    if ((contentType && contentType.includes('LSI')) || (role && role.includes('LSI'))) {
      clusters.get(cleanSlug).lsiKeywords.push(kw);
    } else if ((contentType && contentType.includes('High-Priority')) || (role && role.includes('Primary'))) {
      clusters.get(cleanSlug).rawKw = kw;
    }
  }

  return Array.from(clusters.values());
}

  // 1. Load keywords
  const sheetCsvUrl = 'https://docs.google.com/spreadsheets/d/1ViVyX1fdyJqIoA-qMoz9-jrPjR-IFHCT/export?format=csv';
  console.log('Fetching keywords from Google Sheet...');

  let targetClusters = [];
  try {
    const csvData = await fetchUrl(sheetCsvUrl);
    targetClusters = parseKeywordPlanCsv(csvData);
    console.log(`Loaded ${targetClusters.length} candidate clusters from Google Sheet.`);
  } catch (e) {
    console.warn(`Sheet fetch failed: ${e.message}`);
  }

  if (targetClusters.length === 0 && fs.existsSync('keywords.csv')) {
    const csvData = fs.readFileSync('keywords.csv', 'utf8');
    targetClusters = parseKeywordPlanCsv(csvData);
    console.log(`Loaded ${targetClusters.length} candidate clusters from local backup.`);
  }

  if (targetClusters.length === 0) {
    console.error('ERROR: No keywords found.');
    process.exit(1);
  }

  // 2. Anti-cannibalization with Priority Selection
  const publishedFiles = fs.readdirSync('blog')
    .filter(f => f.endsWith('.html'))
    .map(f => f.replace('.html', ''));
  console.log(`Published articles: ${publishedFiles.length}`);

  const publishedSlugs = new Set(publishedFiles);
  const publishedSignatures = new Set(
    publishedFiles.map(f => getTopicSignature(f.replace(/-/g, ' ')))
  );

  // Filter all eligible keywords that pass anti-cannibalization
  const eligibleTargets = [];
  let ignoredPublishedCount = 0;
  for (const target of targetClusters) {
    const slug = target.slug;
    const sigKw = getTopicSignature(target.rawKw);
    const sigSlug = getTopicSignature(slug.replace(/-/g, ' '));
    if (publishedSlugs.has(slug) || publishedSignatures.has(sigKw) || publishedSignatures.has(sigSlug)) {
      ignoredPublishedCount++;
      continue;
    }
    eligibleTargets.push(target);
  }

  console.log(`[Anti-Cannibalization Shield] Filtered & Ignored ${ignoredPublishedCount} published variations (e.g. '1 3 a cup', '1 bar a psi').`);
  console.log(`[OK] Found ${eligibleTargets.length} 100% unique, verified unpublished candidates.`);

  if (eligibleTargets.length === 0) {
    console.log('All keywords already covered or cannibalized. Nothing to publish.');
    return;
  }

  // Priority selection: Sort by highest search volume descending (preserving top-down sheet order on ties) and pick #1!
  const parseVol = (t) => {
    const raw = t.volume ?? t.searchVolume ?? t.monthlyVolume ?? 0;
    const num = Number(String(raw).replace(/[^0-9.]/g, ''));
    return Number.isFinite(num) ? num : 0;
  };
  const p1Candidates = eligibleTargets.filter(t => (t.priority || '').includes('P1'));
  const pool = [...(p1Candidates.length > 0 ? p1Candidates : eligibleTargets)].sort((a, b) => parseVol(b) - parseVol(a));
  console.log(`Selecting highest-volume candidate from pool of ${pool.length} ${p1Candidates.length > 0 ? 'P1 Quick-Win' : 'eligible'} targets.`);

  const selectedTarget = pool[0];
  console.log(`[OK] Selected: "${selectedTarget.rawKw}" -> /blog/${selectedTarget.slug} (${selectedTarget.priority})`);
  if (selectedTarget.lsiKeywords && selectedTarget.lsiKeywords.length > 0) {
    console.log(`[LSI] Integrated secondary keywords (${selectedTarget.lsiKeywords.length}): ${selectedTarget.lsiKeywords.join(', ')}`);
  }

  // Collect all currently used Unsplash photo IDs from published articles
  const usedPhotoIds = new Set();
  publishedFiles.forEach(f => {
    try {
      const content = fs.readFileSync(path.join('blog', `${f}.html`), 'utf8');
      const matches = content.matchAll(/<img[^>]+src="([^"]+)"/gi);
      for (const m of matches) {
        if (m[1] && m[1].includes('unsplash.com')) {
          const photoIdMatch = m[1].match(/photo-([a-zA-Z0-9_-]+)/);
          if (photoIdMatch) usedPhotoIds.add(photoIdMatch[1]);
        }
      }
    } catch (e) {}
  });
  console.log(`Tracked ${usedPhotoIds.size} already-used Unsplash photo IDs to prevent duplicate image reuse.`);

  // 3. Unsplash photo (guaranteed unique)
  const imageUrl = await getUnsplashPhoto(selectedTarget.rawKw, unsplashKey, usedPhotoIds);
  console.log(`[OK] Unique photo fetched: ${imageUrl.substring(0, 60)}...`);

  // 4. Generate article — static GA model hierarchy (Batch 28A)
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `You are a world-class technical SEO copywriter and expert mathematician writing an authoritative reference guide for the search query: "${selectedTarget.rawKw}".

Your mission is to definitively rank #1 on Google by performing a comprehensive competitor content gap audit against top competing search results (such as Study.com, Cuemath, RapidTables, Calculator.net, and MetricConversions), and answering every primary, secondary, and semantic intent that competitors leave unanswered.

CRITICAL INSTRUCTIONS & FORMATTING RULES:
1. Return ONLY raw HTML body content starting with an introductory <p> tag. Do NOT include markdown code fences (\`\`\`html).
2. DO NOT include <h1>, <head>, or <body> tags (they are provided by the template).

3. SECTION 1: INTRODUCTION & DIRECT FEATURED SNIPPET ANSWER BOX:
   - Start with 1-2 introductory sentences defining the conversion, its origin systems (metric, US customary, or British imperial), and why people calculate it.
   - MANDATORY INTERNAL LINKING: Naturally embed 1 contextual text hyperlink inside the first 2 paragraphs pointing to our official converter tool: <a href="${selectedTarget.toolLink || '/currency'}" style="color:var(--primary-600);font-weight:700;text-decoration:underline;">[natural anchor phrase]</a>.
   - IMMEDIATELY follow with this exact Quick Summary Answer box (engineered to capture Google Position 0 / Featured Snippets):
     <div style="background:var(--bg-elevated); border-left:4px solid var(--accent); padding:1.25rem 1.5rem; border-radius:var(--radius-lg); margin:1.5rem 0;">
       <h3 style="margin:0 0 0.5rem 0; font-size:1.1rem; color:var(--text-primary);">Quick Summary Answer</h3>
       <p style="margin:0; font-size:1.2rem; font-weight:700; color:var(--text-primary);">
         [Target Query] = [Exact Direct Answer with Unit]
       </p>
       <p style="margin:0.5rem 0 0 0; font-size:0.95rem; color:var(--text-secondary);">
         [Alternative standard units, fractions/decimals, or key benchmark context]
       </p>
     </div>

4. SECTION 2: STEP-BY-STEP MATHEMATICAL FORMULA & CALCULATION:
   - Use <h2>The Exact Mathematical Conversion Formula</h2>.
   - Provide the standard conversion formula in a styled code box:
     <div style="background:var(--bg-elevated); padding:1rem 1.25rem; border-radius:var(--radius-md); font-family:monospace; margin:1rem 0;">...</div>
   - Provide clear, numbered step-by-step calculations (<ol> with <li>) showing the arithmetic breakdown.
   - Show BOTH decimal division/multiplication and rational fraction calculation methods where applicable.

5. SECTION 3: TRAVELER'S / RAPID MENTAL MATH SHORTCUT (COMPETITOR GAP #1):
   - Provide a practical mental arithmetic trick or rule-of-thumb that people can calculate in their head without a calculator. State how accurate it is using positive wording (e.g. "99.8% accurate" or "within 0.2% of exact calculation"). NEVER use the phrase "Error:" or "— Error:" as visitors mistake it for a software failure.

6. SECTION 4: COMPREHENSIVE MULTI-POINT CONVERSION REFERENCE TABLE:
   - Use <h2>Comprehensive Conversion Reference Table</h2>.
   - Include an HTML table wrapped in <div class="table-wrapper"><table class="conversion-table">...</table></div>.
   - Map at least 8 to 10 milestone values around the target keyword, with columns for: Input Unit, Converted Unit, Secondary Common Unit, and Practical Real-World Benchmark Context for each row.

7. SECTION 5: REAL-WORLD SENSORY, PRACTICAL OR INDUSTRY CONTEXT (COMPETITOR GAP #2):
   - What does this value mean in practical daily life?
   - If temperature: What does it feel like? What should you wear? Athletic running performance? Cold water shock or food storage danger zones? Thermostat heating savings?
   - If weight/mass: Body weight benchmarks, gym barbell plate standards, airline luggage limits, culinary cooking substitutions?
   - If volume/liquid: Kitchen recipe cups/spoons, baking density differences (water vs milk vs flour), fluid ounce standards?
   - If speed/distance: Highway speed limits, braking stopping distances, walking/running paces, aviation knots?

8. SECTION 6: COMMON CALCULATION MISTAKES & HOW TO AVOID THEM (COMPETITOR GAP #3):
   - Highlight common conversion pitfalls (e.g. confusing US customary vs UK imperial units, rounding errors too early, reversing multiplication and division, fluid oz vs dry weight oz).
   - Label each item "The Common Mistake:" and "The Solution:" (do NOT label it "The Error:").

9. SECTION 7: FREQUENTLY ASKED QUESTIONS (FAQS) (COMPETITOR GAP #4):
   - Use <h2>Frequently Asked Questions (FAQs)</h2>.
   - Container: <div style="background:var(--bg-elevated); border:1px solid var(--card-border); border-radius:var(--radius-lg); padding:1.25rem 1.5rem; margin:1.5rem 0;">
   - Provide 4 to 6 in-depth FAQs addressing real "People Also Ask" search queries.
   - Each FAQ must strictly use <h4> for the question and <p> for the answer.

10. SECTION 8: CONCLUSION:
    - A brief, helpful 2-sentence summary reiterating the conversion ratio and encouraging the reader to bookmark or use the calculator.

11. MANDATORY FORMULA & MATHEMATICAL TYPOGRAPHY RULES:
    - NEVER output raw LaTeX formatting (NO \\frac, NO \\text, NO \\times, NO \\mathbf, NO \\approx, NO $, NO $$).
    - NEVER use the words "certified", "verified against", "zero ads", or "ad-free".
    - Standard web browsers CANNOT render LaTeX syntax and will display broken code to users.
    - ALWAYS format mathematical formulas and equations using clean Unicode and native semantic HTML:
      * Use '×' (multiplication symbol) for multiplication (e.g. 5 × 100,000).
      * Use '÷' or '/' for division (e.g. 500,000 ÷ 83.50 or (A / B)).
      * Use '≈' for approximation.
      * Use '±' for tolerance.
      * Use <sup> for exponents and powers (e.g. 10<sup>5</sup>).
      * Use <sub> for subscripts (e.g. R<sub>INR/USD</sub>).
      * Use <strong> and <em> for variables and emphasis.

Minimum length: 1,500+ words EXCLUDING the FAQ section (write at least 1,500 substantive body words across Sections 1 through 6 and Conclusion, plus 4 to 6 in-depth FAQs on top). Written with natural, practical human editorial authority, clean semantic HTML, and zero filler.

12. STRICT HUMAN UNSLOP & EDITORIAL QUALITY RULES:
    - NEVER use em-dashes ("—") or en-dashes ("–") anywhere in headings, paragraphs, tables, or FAQs; use commas, periods, parentheses, or colons instead.
    - NEVER use AI-slop clichés or robotic filler phrases (no "delve", "tapestry", "unlock", "elevate", "navigating the landscape", "in today's fast-paced world", "it is worth noting", "seamless", "realm", "game-changer", or "look no further").
    - Write like a knowledgeable human editor: direct, clear, concrete, with real-world examples, exact arithmetic, and natural internal links to relevant OmniConverter calculators, converters, and related cluster guides.
    - Cover every relevant angle of the topic's Primary Keyword, Secondary Keywords, Keyword Group, Keyword Cluster, LSI Keywords, Semantic Keywords, and contextual Internal Linking naturally without keyword stuffing.
${selectedTarget.lsiKeywords && selectedTarget.lsiKeywords.length > 0 ? `
13. MANDATORY LSI & SEMANTIC KEYWORDS TO INTEGRATE:
    You MUST naturally integrate these secondary, cluster, LSI, and semantic search queries as H2/H3 subheadings, conversion table entries, or FAQ questions to dominate related search variants:
    ${selectedTarget.lsiKeywords.map(k => `* "${k}"`).join('\n    ')}
` : ''}
${selectedTarget.snippetStrategy ? `
14. FEATURED SNIPPET STRATEGY FOR POSITION #1:
    ${selectedTarget.snippetStrategy}
` : ''}`;

  let response = null;
  let lastError = null;
  let successfulEnglishModel = null;

  for (let idx = 0; idx < PRIMARY_EN_MODELS.length; idx++) {
    const model = PRIMARY_EN_MODELS[idx];
    if (pipelineCircuitBreaker.isOpen()) {
      console.warn(`[CIRCUIT BREAKER] Skipping English generation with "${model}": ${pipelineCircuitBreaker.tripReason}`);
      break;
    }
    const attempt = idx + 1;
    const t0 = Date.now();
    try {
      console.log(`[Auto-Publisher] (Attempt ${attempt}/${PRIMARY_EN_MODELS.length}) Generating English with: ${model}...`);
      response = await callGeminiWithTimeout(async ({ abortSignal, httpOptions }) => {
        return await ai.models.generateContent({
          model,
          contents: prompt,
          config: { abortSignal, httpOptions }
        });
      }, 65000, 120000);

      if (response && response.text) {
        successfulEnglishModel = model;
        const elapsed = Date.now() - t0;
        console.log(JSON.stringify({ stage: 'english_generation', model, attempt, elapsedMs: elapsed, status: 200, outcome: 'SUCCESS' }));
        console.log(`[OK] Generated English article with: ${model} in ${elapsed}ms`);
        break;
      }
    } catch (err) {
      const elapsed = Date.now() - t0;
      const classification = classifyApiError(err);
      console.log(JSON.stringify({ stage: 'english_generation', model, attempt, elapsedMs: elapsed, status: classification.httpStatus, errorCategory: classification.isDailyQuotaExhausted ? 'DAILY_QUOTA' : (classification.isRateLimit429 ? 'RATE_LIMIT' : 'ERROR'), outcome: 'FAILED' }));
      console.warn(`"${model}" failed: ${classification.rawSummary}`);

      if (classification.isDailyQuotaExhausted) {
        pipelineCircuitBreaker.trip(classification.quotaMetric, classification.retryDelaySeconds);
        break;
      }
      lastError = err;
    }
  }

  if (!response || !response.text) {
    throw new Error(`All English models failed. Last: ${lastError ? lastError.message : 'unknown'}`);
  }

  let articleBodyHtml = response.text
    .replace(/^```html\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  articleBodyHtml = sanitizeLatexMath(articleBodyHtml);

  // 5. Build HTML page with High-CTR Direct-Answer Title & Description across all locales
  const formatDisplayKw = (str) => (str || '')
    .replace(/\b\w/g, l => l.toUpperCase())
    .replace(/\b(Usd|Gbp|Aud|Eur|Vnd|Jpy|Inr|Krw|Idr|Try|Cad)\b/g, m => m.toUpperCase())
    .replace(/\bKg\b/g, 'kg')
    .replace(/\bLbs\b/g, 'lbs')
    .replace(/\bMl\b/g, 'mL')
    .replace(/\bTo\b/g, 'to')
    .replace(/\bIn\b/g, 'in');

  function normalizeKeyword(rawKw) {
    let kw = (rawKw || '').trim();
    kw = kw.replace(/^(\d+(?:\.\d+)?|\d+\/\d+)\s+([a-zA-Z°]+)\s+([a-zA-Z°]+)$/i, '$1 $2 to $3');
    kw = kw
      .replace(/\bkg\b/gi, 'kg')
      .replace(/\blbs\b/gi, 'lbs')
      .replace(/\bpounds?\b/gi, 'lbs')
      .replace(/\bml\b/gi, 'mL')
      .replace(/\bto\b/gi, 'to')
      .replace(/\bin\b/gi, 'in')
      .replace(/\busd\b/gi, 'USD')
      .replace(/\bgbp\b/gi, 'GBP')
      .replace(/\baud\b/gi, 'AUD')
      .replace(/\beur\b/gi, 'EUR')
      .replace(/\bvnd\b/gi, 'VND')
      .replace(/\bjpy\b/gi, 'JPY')
      .replace(/\binr\b/gi, 'INR')
      .replace(/\bkrw\b/gi, 'KRW')
      .replace(/\bcm\b/gi, 'cm')
      .replace(/\bmm\b/gi, 'mm')
      .replace(/\bkm\b/gi, 'km')
      .replace(/\bpsi\b/gi, 'PSI')
      .replace(/\bbar\b/gi, 'bar');
    return kw;
  }

  function calculateConversion(rawKw) {
    const kw = (rawKw || '').toLowerCase();
    const numMatch = kw.match(/^(\d+\/\d+|\d+(?:\.\d+)?)/);
    if (!numMatch) return null;

    const rawNumStr = numMatch[1];
    let val = 0;
    if (rawNumStr.includes('/')) {
      const parts = rawNumStr.split('/');
      val = parseFloat(parts[0]) / parseFloat(parts[1]);
    } else {
      val = parseFloat(rawNumStr);
    }

    // Weight: kg <-> lbs
    if ((kw.includes('kg') || kw.includes('kilo')) && (kw.includes('lb') || kw.includes('pound'))) {
      if (kw.indexOf('kg') < (kw.indexOf('lb') !== -1 ? kw.indexOf('lb') : kw.indexOf('pound'))) {
        const lbs = val * 2.20462262;
        const stones = Math.floor(lbs / 14);
        const remLbs = (lbs % 14).toFixed(1);
        const lbsStr = lbs.toFixed(2).replace(/\.00$/, '');
        return {
          val: rawNumStr,
          from: 'kg',
          fromName: 'kilograms',
          fromNameEs: 'kilogramos',
          fromNameDe: 'Kilogramm',
          fromNamePt: 'quilos',
          to: 'lbs',
          toName: 'pounds',
          ans: `${lbsStr} lbs`,
          stoneAns: `${stones} stone ${remLbs} lbs`,
          cat: 'weight'
        };
      } else {
        const kg = val * 0.45359237;
        const kgStr = kg.toFixed(2).replace(/\.00$/, '');
        return {
          val: rawNumStr,
          from: 'lbs',
          fromName: 'pounds',
          fromNameEs: 'libras',
          fromNameDe: 'Pfund',
          fromNamePt: 'libras',
          to: 'kg',
          toName: 'kilograms',
          ans: `${kgStr} kg`,
          cat: 'weight'
        };
      }
    }

    // Weight: g <-> lbs
    if ((kw.includes(' g ') || kw.startsWith('1g ') || kw.includes('gram')) && (kw.includes('lb') || kw.includes('pound'))) {
      const lbs = val * 0.00220462;
      const lbsStr = lbs < 0.01 ? lbs.toPrecision(2) : lbs.toFixed(4).replace(/0+$/, '');
      return {
        val: rawNumStr,
        from: 'g',
        fromName: 'grams',
        fromNameEs: 'gramos',
        fromNameDe: 'Gramm',
        fromNamePt: 'gramas',
        to: 'lbs',
        toName: 'pounds',
        ans: `${lbsStr} lbs`,
        cat: 'weight'
      };
    }

    // Temperature: celsius <-> fahrenheit
    if (kw.includes('celsius') && kw.includes('fahrenheit')) {
      if (kw.indexOf('celsius') < kw.indexOf('fahrenheit')) {
        const f = (val * 9/5) + 32;
        const fStr = f.toFixed(1).replace(/\.0$/, '');
        return {
          val: rawNumStr,
          from: '°C',
          fromName: 'Celsius',
          fromNameEs: 'grados Celsius',
          fromNameDe: 'Grad Celsius',
          fromNamePt: 'graus Celsius',
          to: '°F',
          toName: 'Fahrenheit',
          ans: `${fStr}°F`,
          cat: 'temperature'
        };
      } else {
        const c = (val - 32) * 5/9;
        const cStr = c.toFixed(1).replace(/\.0$/, '');
        return {
          val: rawNumStr,
          from: '°F',
          fromName: 'Fahrenheit',
          fromNameEs: 'grados Fahrenheit',
          fromNameDe: 'Grad Fahrenheit',
          fromNamePt: 'graus Fahrenheit',
          to: '°C',
          toName: 'Celsius',
          ans: `${cStr}°C`,
          cat: 'temperature'
        };
      }
    }

    // Volume: gallon <-> liters
    if (kw.includes('gallon') && (kw.includes('liter') || kw.includes('litre'))) {
      const l = val * 3.785411784;
      const lStr = l.toFixed(2).replace(/\.00$/, '');
      return {
        val: rawNumStr,
        from: 'gallon',
        fromName: 'US gallons',
        fromNameEs: 'galones',
        fromNameDe: 'Gallonen',
        fromNamePt: 'galões',
        to: 'L',
        toName: 'liters',
        ans: `${lStr} L`,
        cat: 'volume'
      };
    }

    // Volume: cup <-> ml
    if (kw.includes('cup') && (kw.includes('ml') || kw.includes('milliliter'))) {
      const ml = val * 236.5882365;
      const mlStr = Math.round(ml);
      return {
        val: rawNumStr,
        from: 'cup',
        fromName: 'US cups',
        fromNameEs: 'tazas',
        fromNameDe: 'Tassen',
        fromNamePt: 'xícaras',
        to: 'mL',
        toName: 'milliliters',
        ans: `${mlStr} mL`,
        cat: 'volume'
      };
    }

    // Volume: quart <-> ml
    if (kw.includes('quart') && (kw.includes('ml') || kw.includes('milliliter'))) {
      const ml = val * 946.352946;
      const mlStr = Math.round(ml);
      return {
        val: rawNumStr,
        from: 'quart',
        fromName: 'US quarts',
        fromNameEs: 'cuartos',
        fromNameDe: 'Quarts',
        fromNamePt: 'quartos',
        to: 'mL',
        toName: 'milliliters',
        ans: `${mlStr} mL`,
        cat: 'volume'
      };
    }

    // Volume: oz <-> ml
    if ((kw.includes('ounce') || kw.includes('oz')) && (kw.includes('ml') || kw.includes('milliliter'))) {
      const ml = val * 29.5735296;
      const mlStr = ml.toFixed(1).replace(/\.0$/, '');
      return {
        val: rawNumStr,
        from: 'fl oz',
        fromName: 'fluid ounces',
        fromNameEs: 'onzas fluidas',
        fromNameDe: 'Flüssigunzen',
        fromNamePt: 'onças fluidas',
        to: 'mL',
        toName: 'milliliters',
        ans: `${mlStr} mL`,
        cat: 'volume'
      };
    }

    // Length: meter <-> cm
    if (kw.includes('meter') && kw.includes('cm')) {
      const cm = val * 100;
      return {
        val: rawNumStr,
        from: 'm',
        fromName: 'meters',
        fromNameEs: 'metros',
        fromNameDe: 'Meter',
        fromNamePt: 'metros',
        to: 'cm',
        toName: 'centimeters',
        ans: `${cm} cm`,
        cat: 'length'
      };
    }

    // Pressure: bar <-> psi
    if (kw.includes('bar') && kw.includes('psi')) {
      const psi = val * 14.50377377;
      const psiStr = psi.toFixed(2).replace(/\.00$/, '');
      return {
        val: rawNumStr,
        from: 'bar',
        fromName: 'bar',
        fromNameEs: 'bar',
        fromNameDe: 'Bar',
        fromNamePt: 'bar',
        to: 'PSI',
        toName: 'PSI',
        ans: `${psiStr} PSI`,
        cat: 'pressure'
      };
    }

    return null;
  }

  function buildLockedMeta(rawKw) {
    const enKw = normalizeKeyword(rawKw);
    const calc = calculateConversion(enKw);
    const cat = calc ? calc.cat : (enKw.includes('USD') || enKw.includes('GBP') || enKw.includes('EUR') || enKw.includes('AUD') || enKw.includes('KRW') ? 'currency' : 'general');

    const guideNames = {
      weight: { en: 'Weight Guide', es: 'Guía de Peso', de: 'Gewichtsratgeber', pt: 'Guia de Peso' },
      volume: { en: 'Kitchen Guide', es: 'Guía de Cocina', de: 'Volumenratgeber', pt: 'Guia de Volume' },
      temperature: { en: 'Temperature Guide', es: 'Guía de Temperatura', de: 'Temperaturratgeber', pt: 'Guia de Temperatura' },
      length: { en: 'Length Guide', es: 'Guía de Medidas', de: 'Längenratgeber', pt: 'Guia de Medidas' },
      pressure: { en: 'Pressure Guide', es: 'Guía de Presión', de: 'Druckratgeber', pt: 'Guia de Pressão' },
      currency: { en: 'Rate Guide', es: 'Guía de Cambio', de: 'Kurs-Ratgeber', pt: 'Guia de Câmbio' },
      general: { en: 'Conversion Guide', es: 'Guía de Conversión', de: 'Umrechnungsratgeber', pt: 'Guia de Conversão' }
    };

    const g = guideNames[cat] || guideNames.general;

    function selectBestTitle(candidates) {
      // 1. Strict sweet spot 50-60
      for (const c of candidates) {
        if (c.length >= 50 && c.length <= 60) return c;
      }
      // 2. Fallback closest to 55 without exceeding 60
      let best = '';
      let minDiff = Infinity;
      for (const c of candidates) {
        if (c.length <= 60) {
          const diff = Math.abs(c.length - 55);
          if (diff < minDiff) {
            minDiff = diff;
            best = c;
          }
        }
      }
      if (best) return best;
      // 3. Last resort: truncate first candidate to 57 chars
      return candidates[0].slice(0, 57).replace(/[\s,;:-]+$/, '') + '...';
    }

    function trimDesc(d) {
      if (d.length > 155) return d.slice(0, 152).replace(/[\s,;.-]+$/, '') + '...';
      if (d.length < 130) {
        return (d + ' Includes conversion formulas, calculation steps, and interactive converter.').slice(0, 152);
      }
      return d;
    }

    // 1. ENGLISH
    let enTitle = '';
    let enDesc = '';
    if (calc) {
      if (calc.cat === 'weight' && calc.stoneAns) {
        enTitle = selectBestTitle([
          `${enKw}: Exactly ${calc.ans} | Quick ${g.en}`,
          `${enKw}: Exactly ${calc.ans} | Complete ${g.en}`,
          `${enKw}: Exactly ${calc.ans} | OmniConverter Guide`,
          `${enKw}: Exactly ${calc.ans} | Quick Conversion Guide`
        ]);
        enDesc = trimDesc(`Convert ${enKw}: ${calc.val} ${calc.fromName} equals exactly ${calc.ans} (${calc.stoneAns}). Step-by-step conversion formulas, quick charts, and easy calculation.`);
      } else if (calc.cat === 'temperature') {
        enTitle = selectBestTitle([
          `${enKw}: ${calc.val}${calc.from} is ${calc.ans} | ${g.en}`,
          `${enKw}: Exactly ${calc.ans} | Complete ${g.en}`,
          `${enKw}: ${calc.val}${calc.from} is ${calc.ans} | Quick Guide`,
          `${enKw}: Exactly ${calc.ans} | Quick Temperature Guide`
        ]);
        enDesc = trimDesc(`Convert ${calc.val} degrees ${calc.fromName} to ${calc.toName}: ${calc.val}${calc.from} equals exactly ${calc.ans}. Step-by-step conversion formulas, benchmarks, and charts.`);
      } else {
        enTitle = selectBestTitle([
          `${enKw}: Exactly ${calc.ans} | Complete ${g.en}`,
          `${enKw}: Exactly ${calc.ans} | Quick ${g.en}`,
          `${enKw}: Exactly ${calc.ans} | OmniConverter Guide`,
          `${enKw}: Exactly ${calc.ans} | Quick Conversion Guide`
        ]);
        enDesc = trimDesc(`Convert ${enKw}: ${calc.val} ${calc.fromName} equals exactly ${calc.ans}. Step-by-step mathematical conversion formulas, reference tables, and interactive calculator.`);
      }
    } else {
      enTitle = selectBestTitle([
        `${enKw}: Rate Formula & Transfer Tips | OmniConverter`,
        `${enKw}: Real-World Value & Calculation Guide`,
        `${enKw}: Live Value, Calculation & ${g.en}`
      ]);
      enDesc = trimDesc(`Convert ${enKw} with accurate calculation formulas, practical conversion tables, bank transfer fee comparisons, and an instant interactive converter.`);
    }

    // 2. SPANISH
    const esKw = enKw.replace(/\bto\b/g, 'a').replace(/\bin\b/g, 'en').replace(/\blbs\b/g, 'libras').replace(/\bgallon\b/g, 'galón').replace(/\bliters?\b/g, 'litros').replace(/\bcup\b/g, 'taza').replace(/\bquart\b/g, 'cuarto');
    let esTitle = '';
    let esDesc = '';
    if (calc) {
      esTitle = selectBestTitle([
        `${esKw}: Exactamente ${calc.ans} | ${g.es}`,
        `${esKw}: Exactamente ${calc.ans} | Guía de Conversión`,
        `${esKw}: Exactamente ${calc.ans} | Conversión Rápida`,
        `${esKw}: Exactamente ${calc.ans} | OmniConverter Guía`,
        `${esKw}: Exactamente ${calc.ans} | OmniConverter`
      ]);
      esDesc = trimDesc(`Convierta ${esKw}: ${calc.val} ${calc.fromNameEs || 'unidades'} equivalen exactamente a ${calc.ans}. Fórmula matemática paso a paso, tabla rápida y calculadora interactiva.`);
    } else {
      esTitle = selectBestTitle([
        `${esKw}: Fórmula de Cambio y Guía | OmniConverter`,
        `${esKw}: Tasa de Cambio y Guía de Transferencia`,
        `${esKw}: Conversión y Cálculo en Línea`
      ]);
      esDesc = trimDesc(`Convierta ${esKw} con fórmulas de cambio exactas, tablas de referencia prácticas, comparación de tarifas bancarias y calculadora interactiva en línea.`);
    }

    // 3. GERMAN
    const deKw = enKw.replace(/\bto\b/g, 'in').replace(/\bin\b/g, 'in').replace(/\blbs\b/g, 'Pfund').replace(/\bgallon\b/g, 'Gallone').replace(/\bliters?\b/g, 'Liter').replace(/\bcup\b/g, 'Tasse').replace(/\bquart\b/g, 'Quart');
    let deTitle = '';
    let deDesc = '';
    if (calc) {
      deTitle = selectBestTitle([
        `${deKw}: Genau ${calc.ans} | Praktischer Ratgeber`,
        `${deKw}: Genau ${calc.ans} | Umrechnungsratgeber`,
        `${deKw}: Genau ${calc.ans} | Schneller Ratgeber`,
        `${deKw}: Genau ${calc.ans} | ${g.de}`,
        `${deKw}: Genau ${calc.ans} | Schnelle Umrechnung`
      ]);
      deDesc = trimDesc(`${deKw} umrechnen: ${calc.val} ${calc.fromNameDe || 'Einheiten'} entsprechen genau ${calc.ans}. Exakte mathematische Formeln, praktische Referenztabelle und schneller Rechner.`);
    } else {
      deTitle = selectBestTitle([
        `${deKw}: Umrechnung & Kurs-Ratgeber | OmniConverter`,
        `${deKw}: Wechselkurs & Banküberweisung Ratgeber`,
        `${deKw}: Exakte Formel & Berechnung im Web`
      ]);
      deDesc = trimDesc(`${deKw} umrechnen mit exakten Wechselkursformeln, praktischen Vergleichstabellen, Bankgebühren-Tipps und einem interaktiven Währungsrechner im Browser.`);
    }

    // 4. PORTUGUESE
    const ptKw = enKw.replace(/\bto\b/g, 'para').replace(/\bin\b/g, 'em').replace(/\blbs\b/g, 'libras').replace(/\bgallon\b/g, 'galão').replace(/\bliters?\b/g, 'litros').replace(/\bcup\b/g, 'xícara').replace(/\bquart\b/g, 'quarto');
    let ptTitle = '';
    let ptDesc = '';
    if (calc) {
      ptTitle = selectBestTitle([
        `${ptKw}: Exatamente ${calc.ans} | ${g.pt}`,
        `${ptKw}: Exatamente ${calc.ans} | Guia de Conversão`,
        `${ptKw}: Exatamente ${calc.ans} | Conversão Rápida`,
        `${ptKw}: Exatamente ${calc.ans} | OmniConverter Guia`,
        `${ptKw}: Exatamente ${calc.ans} | OmniConverter`
      ]);
      ptDesc = trimDesc(`Converta ${ptKw}: ${calc.val} ${calc.fromNamePt || 'unidades'} equivalem exactamente a ${calc.ans}. Fórmula matemática passo a passo, tabela rápida e calculadora interactiva.`);
    } else {
      ptTitle = selectBestTitle([
        `${ptKw}: Fórmula de Câmbio e Guia | OmniConverter`,
        `${ptKw}: Taxa de Câmbio e Guia de Transferência`,
        `${ptKw}: Conversão Exata e Cálculo Online`
      ]);
      ptDesc = trimDesc(`Converta ${ptKw} com fórmulas de conversão exatas, tabelas de referência práticas, taxas bancárias e calculadora interativa de câmbio online gratuita.`);
    }

    return {
      cleanKw: enKw,
      en: { title: enTitle, desc: enDesc },
      es: { title: esTitle, desc: esDesc },
      de: { title: deTitle, desc: deDesc },
      pt: { title: ptTitle, desc: ptDesc }
    };
  }

  const lockedMeta = buildLockedMeta(selectedTarget.rawKw);
  const rawTitle = lockedMeta.cleanKw;
  const title = lockedMeta.en.title;
  const metaDesc = lockedMeta.en.desc;

  // 5b. Localized Articles Translation via Gemini (ES, DE, PT) with Structured JSON + Resilient Recovery + Never-Null Fallback
  let esArticle = null, deArticle = null, ptArticle = null;
  const urlsToNotify = [`https://www.omniconverter.co.uk/blog/${selectedTarget.slug}`];

  function buildLocalizedFallbackSlug(enSlug, langCode) {
    let s = enSlug.toLowerCase();
    if (langCode === 'es') {
      s = s.replace(/\bpounds\b/g, 'libras').replace(/\bpound\b/g, 'libra').replace(/\bkilograms\b/g, 'kg').replace(/\bkilogram\b/g, 'kg').replace(/\bkilos\b/g, 'kilos').replace(/\bmeters\b/g, 'metros').replace(/\bfeet\b/g, 'pies').replace(/\bcups\b/g, 'tazas').replace(/\bcup\b/g, 'taza').replace(/\b-to-\b/g, '-a-').replace(/\b-in-\b/g, '-en-');
      if (s === enSlug) s = `${enSlug}-es`;
    } else if (langCode === 'de') {
      s = s.replace(/\bpounds\b/g, 'pfund').replace(/\bpound\b/g, 'pfund').replace(/\bkilograms\b/g, 'kg').replace(/\bkilogram\b/g, 'kg').replace(/\bkilos\b/g, 'kilo').replace(/\bmeters\b/g, 'meter').replace(/\bfeet\b/g, 'fuss').replace(/\bcups\b/g, 'tassen').replace(/\bcup\b/g, 'tasse').replace(/\b-to-\b/g, '-in-');
      if (s === enSlug) s = `${enSlug}-de`;
    } else if (langCode === 'pt') {
      s = s.replace(/\bpounds\b/g, 'libras').replace(/\bpound\b/g, 'libra').replace(/\bkilograms\b/g, 'kg').replace(/\bkilogram\b/g, 'kg').replace(/\bkilos\b/g, 'quilos').replace(/\bmeters\b/g, 'metros').replace(/\bfeet\b/g, 'pes').replace(/\bcups\b/g, 'xicaras').replace(/\bcup\b/g, 'xicara').replace(/\b-to-\b/g, '-para-').replace(/\b-in-\b/g, '-em-');
      if (s === enSlug) s = `${enSlug}-pt`;
    }
    return s.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function buildFallbackTranslation(langCode) {
    const fbSlug = buildLocalizedFallbackSlug(selectedTarget.slug, langCode);
    const m = lockedMeta[langCode] || lockedMeta.en;
    return {
      title: m.title,
      slug: fbSlug,
      description: m.desc,
      bodyHtml: articleBodyHtml
    };
  }

  function tryParseTranslationJson(rawText) {
    const clean = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    try {
      return JSON.parse(clean);
    } catch (_) {
      // Fallback: extract fields even if bodyHtml contains unescaped quotes or newlines
      const titleM = clean.match(/"title"\s*:\s*"((?:\\.|[^"\\])*)"/);
      const slugM = clean.match(/"slug"\s*:\s*"((?:\\.|[^"\\])*)"/);
      const descM = clean.match(/"description"\s*:\s*"((?:\\.|[^"\\])*)"/);
      const bodyStart = clean.search(/"bodyHtml"\s*:\s*"/);
      if (titleM && bodyStart !== -1) {
        const afterKey = clean.slice(bodyStart).replace(/^"bodyHtml"\s*:\s*"/, '');
        const bodyRaw = afterKey.replace(/"\s*\}\s*$/, '');
        const bodyUnescaped = bodyRaw.replace(/\\"/g, '"').replace(/\\n/g, '\n').replace(/\\t/g, '\t');
        return {
          title: titleM[1].replace(/\\"/g, '"'),
          slug: slugM ? slugM[1].replace(/\\"/g, '"') : '',
          description: descM ? descM[1].replace(/\\"/g, '"') : '',
          bodyHtml: bodyUnescaped
        };
      }
      return null;
    }
  }

  async function translateArticleForLang(langCode, langName) {
    if (pipelineCircuitBreaker.isOpen()) {
      console.warn(`[CIRCUIT BREAKER] Skipping translation for ${langName} (${langCode}): ${pipelineCircuitBreaker.tripReason}`);
      return null;
    }

    // Pause 1s before translation request to avoid burst RPM/TPM rate limits
    await new Promise(r => setTimeout(r, 1000));

    const translationCandidates = ['gemini-3.5-flash-lite'];
    if (successfulEnglishModel && successfulEnglishModel !== 'gemini-3.5-flash-lite') {
      translationCandidates.push(successfulEnglishModel);
    }
    if (!translationCandidates.includes('gemini-3.5-flash')) {
      translationCandidates.push('gemini-3.5-flash');
    }
    // Strict attempt limit: max 2 candidates per language
    const candidates = translationCandidates.slice(0, 2);

    const prompt = `You are a native technical translator and high-CTR SEO localization expert for OmniConverter.
Translate the following English conversion guide into ${langName} (${langCode}).

English Target Keyword: "${rawTitle}"
English Title: "${title}"
English Slug: "${selectedTarget.slug}"
English Description: "${metaDesc}"

English HTML Article Body:
${articleBodyHtml}

CRITICAL HIGH-CTR LOCALIZATION INSTRUCTIONS:
1. "title": Must be high-CTR, compelling, natural native phrasing (e.g. Spanish: "[Término]: Fórmula Exacta y Calculadora", German: "[Begriff]: Exakte Formel & Rechner", Portuguese: "[Termo]: Fórmula Exata e Calculadora"). Ensure title is between 30 and 43 characters so when " | OmniConverter" (17 chars) is appended, the total title is strictly between 50 and 60 characters. Do NOT make misleading "Live Rates" claims.
2. "slug": Must be a clean, natural, native URL slug for ${langName} in lowercase hyphenated format matching native search queries. For example:
   - Spanish: "5-libras-a-kg", "10-celsius-a-fahrenheit", "1-taza-de-leche-en-ml"
   - German: "5-pfund-in-kg", "10-celsius-in-fahrenheit", "1-tasse-milch-in-ml"
   - Portuguese: "5-libras-para-kg", "10-celsius-para-fahrenheit", "1-xicara-de-leite-em-ml"
   Use ONLY lowercase letters, numbers, and hyphens. Do NOT use special characters, accents, or umlauts.
3. "description": High-converting, clickable meta description strictly between 135 and 150 characters (target 140-145 chars) that triggers high search CTR.
4. "bodyHtml": Full, complete native ${langName} HTML translation keeping all <h2>, <h3>, <p>, <table>, <div>, internal links, and formula markup intact. CRITICAL LENGTH & UNSLOP REQUIREMENT: Translate 100% of every section, paragraph, example, table row, and FAQ without summarizing, shortening, or omitting any content so the ${langName} body maintains the full 1,500+ words EXCLUDING FAQs (matching the English depth). NEVER use em-dashes ("—") or en-dashes ("–"); use natural native ${langName} punctuation and human editorial phrasing with zero AI filler.

Return ONLY valid JSON matching this exact structure:
{
  "title": "${langName} High-CTR Title (30-43 chars, without brand)",
  "slug": "${langName} native clean URL slug",
  "description": "${langName} high-converting meta description (135-150 chars)",
  "bodyHtml": "Translated ${langName} HTML body"
}`;

    for (let idx = 0; idx < candidates.length; idx++) {
      const model = candidates[idx];
      if (pipelineCircuitBreaker.isOpen()) break;
      const attempt = idx + 1;
      const t0 = Date.now();
      try {
        console.log(`[Auto-Publisher] (Attempt ${attempt}/${candidates.length}) Translating ${langName} (${langCode}) with: ${model}...`);
        const resp = await callGeminiWithTimeout(async ({ abortSignal, httpOptions }) => {
          return await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              abortSignal,
              httpOptions,
              responseMimeType: 'application/json',
              responseSchema: {
                type: 'OBJECT',
                properties: {
                  title: { type: 'STRING' },
                  slug: { type: 'STRING' },
                  description: { type: 'STRING' },
                  bodyHtml: { type: 'STRING' }
                },
                required: ['title', 'slug', 'description', 'bodyHtml']
              }
            }
          });
        }, 65000, 120000);

        if (resp && resp.text) {
          const parsed = tryParseTranslationJson(resp.text);
          if (parsed && parsed.title && parsed.bodyHtml) {
            let localizedSlug = parsed.slug || buildLocalizedFallbackSlug(selectedTarget.slug, langCode);
            localizedSlug = localizedSlug.toLowerCase()
              .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '');
            if (!localizedSlug || localizedSlug.length < 3) {
              localizedSlug = buildLocalizedFallbackSlug(selectedTarget.slug, langCode);
            }
            parsed.slug = localizedSlug;
            parsed.bodyHtml = sanitizeLatexMath(parsed.bodyHtml);

            // Lock High-CTR title & description from deterministic mathematical engine across all locales
            const m = lockedMeta[langCode] || lockedMeta.en;
            parsed.title = m.title;
            parsed.description = m.desc;

            // Multilingual validation
            const validation = validateLocalizedHtml(parsed.bodyHtml, articleBodyHtml, langCode);
            if (!validation.isValid) {
              console.warn(`[WARN] Translation (${langCode}) with "${model}" failed validation: ${validation.issues.join('; ')}`);
              continue;
            }

            const elapsed = Date.now() - t0;
            console.log(JSON.stringify({ stage: `translation_${langCode}`, model, attempt, elapsedMs: elapsed, status: 200, outcome: 'SUCCESS' }));
            return parsed;
          }
        }
      } catch (e) {
        const elapsed = Date.now() - t0;
        const classification = classifyApiError(e);
        console.log(JSON.stringify({ stage: `translation_${langCode}`, model, attempt, elapsedMs: elapsed, status: classification.httpStatus, outcome: 'FAILED' }));
        console.warn(`[WARN] Translation (${langCode}) with "${model}" failed: ${classification.rawSummary}`);

        if (classification.isDailyQuotaExhausted) {
          pipelineCircuitBreaker.trip(classification.quotaMetric, classification.retryDelaySeconds);
          break;
        }
      }
    }

    console.warn(`[WARN] All models failed or rejected for ${langName} (${langCode}). Rejecting unverified fallback.`);
    return null;
  }

  let hasAllTranslations = false;
  try {
    console.log('[Auto-Publisher] Translating new article into ES, DE, and PT using Gemini...');
    esArticle = await translateArticleForLang('es', 'Spanish');
    deArticle = await translateArticleForLang('de', 'German');
    ptArticle = await translateArticleForLang('pt', 'Portuguese');

    if (esArticle && deArticle && ptArticle) {
      hasAllTranslations = true;
      console.log(`[OK] All 3 translations generated and validated.`);
      urlsToNotify.push(`https://www.omniconverter.co.uk/es/blog/${esArticle.slug}`);
      urlsToNotify.push(`https://www.omniconverter.co.uk/de/blog/${deArticle.slug}`);
      urlsToNotify.push(`https://www.omniconverter.co.uk/pt/blog/${ptArticle.slug}`);
    } else {
      console.error('[FATAL] One or more translations failed or were rejected by quality gates. Aborting cohort publication.');
      hasAllTranslations = false;
    }
  } catch (transErr) {
    console.error('[FATAL] Translation module error:', transErr.message);
    hasAllTranslations = false;
  }

  if (!hasAllTranslations) {
    throw new Error('[P0_TRANSLATION_INCOMPLETE] Cannot publish article cohort: missing or rejected localized translations.');
  }

  // Detect appropriate converter tool link based on keyword
  let toolLink = '/';
  let toolTitle = 'OmniConverter Universal Conversion Tools Suite';
  let toolDesc = 'Perform instant weight, volume, temperature, duration, speed, and unit conversions with full browser privacy.';
  let toolBtnText = 'Explore All Converters &rarr;';
  let category = 'General Guide';

  const kwLower = selectedTarget.rawKw.toLowerCase();
  if (kwLower.includes('usd') || kwLower.includes('aud') || kwLower.includes('vnd') || kwLower.includes('gbp') || kwLower.includes('won') || kwLower.includes('rupiah') || kwLower.includes('currency') || kwLower.includes('forex') || kwLower.includes('exchange rate') || kwLower.includes('lakh') || kwLower.includes('crore') || kwLower.includes('inr') || kwLower.includes('rupee') || kwLower.includes('pkr') || kwLower.includes('bdt')) {
    toolLink = '/currency';
    category = 'Currency & Forex';
    toolTitle = 'Interactive Real-Time Currency Converter';
    toolDesc = 'Convert USD, AUD, EUR, GBP, CAD, JPY, and 35+ world currencies with live mid-market exchange rates and dynamic conversion tables.';
    toolBtnText = 'Open Currency Converter &rarr;';
  } else if (kwLower.includes('fahrenheit') || kwLower.includes('celsius') || kwLower.includes('kelvin') || kwLower.includes('temperature')) {
    toolLink = '/temperature';
    category = 'Temperature';
    toolTitle = 'Interactive Temperature & Heat Unit Converter';
    toolDesc = 'Convert Fahrenheit, Celsius, Kelvin, and Rankine with instant thermodynamic formulas and live calculations.';
    toolBtnText = 'Open Temperature Converter &rarr;';
  } else if (kwLower.includes('kg') || kwLower.includes('pound') || kwLower.includes('lbs') || kwLower.includes('gram') || kwLower.includes('ounce') || kwLower.includes('stone') || kwLower.includes('weight') || kwLower.includes('mass')) {
    toolLink = '/weight-mass';
    category = 'Weight & Mass';
    toolTitle = 'Interactive Weight & Mass Converter Calculator';
    toolDesc = 'Convert kilograms, pounds, ounces, stones, and grams instantly with standard SI conversion ratios.';
    toolBtnText = 'Open Weight & Mass Converter &rarr;';
  } else if (kwLower.includes('cup') || kwLower.includes('liter') || kwLower.includes('litre') || kwLower.includes('ml') || kwLower.includes('gallon') || kwLower.includes('tsp') || kwLower.includes('tbsp') || kwLower.includes('volume')) {
    toolLink = '/volume-capacity';
    category = 'Volume & Capacity';
    toolTitle = 'Interactive Kitchen Volume & Mass Converter';
    toolDesc = 'Switch between cups, grams, milliliters, fluid ounces, and kilograms instantly with our live calculator.';
    toolBtnText = 'Open Volume Converter &rarr;';
  } else if (kwLower.includes('mph') || kwLower.includes('kmh') || kwLower.includes('speed') || kwLower.includes('knot') || kwLower.includes('velocity')) {
    toolLink = '/speed';
    category = 'Speed';
    toolTitle = 'Interactive Speed & Velocity Converter Calculator';
    toolDesc = 'Convert miles per hour, kilometers per hour, knots, and meters per second instantly with real-time speed formulas.';
    toolBtnText = 'Open Speed Converter &rarr;';
  } else if (kwLower.includes('hour') || kwLower.includes('minute') || kwLower.includes('second') || kwLower.includes('time') || kwLower.includes('day')) {
    toolLink = '/time-duration';
    category = 'Time & Duration';
    toolTitle = 'Interactive Time & Duration Converter Calculator';
    toolDesc = 'Convert hours, minutes, seconds, milliseconds, days, and weeks accurately.';
    toolBtnText = 'Open Time Converter &rarr;';
  } else if (kwLower.includes('area') || kwLower.includes('acre') || kwLower.includes('hectare') || kwLower.includes('sq ft') || kwLower.includes('square')) {
    toolLink = '/area';
    category = 'Area';
    toolTitle = 'Interactive Area & Land Measure Converter';
    toolDesc = 'Convert square feet, square meters, acres, hectares, and square kilometers with live precision.';
    toolBtnText = 'Open Area Converter &rarr;';
  } else if (kwLower.includes('meter') || kwLower.includes('feet') || kwLower.includes('foot') || kwLower.includes('inch') || kwLower.includes('yard') || kwLower.includes('mile') || kwLower.includes('mm') || kwLower.includes('cm') || kwLower.includes('length') || kwLower.includes('height') || kwLower.includes('distance')) {
    toolLink = '/length';
    category = 'Length & Distance';
    toolTitle = 'Interactive Length & Distance Converter';
    toolDesc = 'Convert meters, feet, inches, centimeters, millimeters, yards, and height measurements instantly with exact formulas.';
    toolBtnText = 'Open Length Converter &rarr;';
  } else if (kwLower.includes('time zone') || kwLower.includes('timezone') || kwLower.includes('gmt') || kwLower.includes('utc') || kwLower.includes('clock') || kwLower.includes('time is') || kwLower.includes('current time')) {
    toolLink = '/time-zone';
    category = 'Time Zone & World Clock';
    toolTitle = 'Interactive Worldwide Time Zone & Clock Converter';
    toolDesc = 'Convert time zones, compare country hours, plan international meetings, and view live world clocks.';
    toolBtnText = 'Open Time Zone Converter &rarr;';
  }

  // Use explicit toolLink and category from keyword plan if available
  if (selectedTarget.toolLink) {
    toolLink = selectedTarget.toolLink;
  }
  if (selectedTarget.category) {
    category = selectedTarget.category;
  }

  // Generate in-page live converter widget
  const { widgetHtml, widgetScript } = getInteractiveWidget(selectedTarget.rawKw, category, toolLink);

  const perahAdSnippet = `
<!-- Perah Ads -->
<div style="margin: 2rem 0; text-align: center; overflow: hidden; min-height: 90px;">
  <ins class="adsbygoogle"
       style="display:block"
       data-ad-client="ca-pub-4766868021895107"
       data-ad-slot="1078642244"
       data-ad-format="auto"
       data-full-width-responsive="true"></ins>
  <script>
       (adsbygoogle = window.adsbygoogle || []).push({});
  </script>
</div>`;

  const injectPerahAd = (html) => {
    const h2Matches = [...html.matchAll(/<h2[\s\S]*?<\/h2>/gi)];
    if (h2Matches.length >= 2) {
      const pos = h2Matches[1].index;
      return html.slice(0, pos) + perahAdSnippet + '\n' + html.slice(pos);
    } else if (h2Matches.length === 1) {
      const pos = h2Matches[0].index;
      return html.slice(0, pos) + perahAdSnippet + '\n' + html.slice(pos);
    }
    return html + '\n' + perahAdSnippet;
  };

  const toolCalloutHtml = `
      <!-- Relevant Interactive Converter Callout Box -->
      <div style="background: linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(6, 182, 212, 0.08)); border: 1px solid var(--card-border); border-radius: var(--radius-lg); padding: 1.25rem 1.5rem; margin: 1.75rem 0; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem;">
        <div style="max-width: 680px;">
          <h3 style="margin: 0 0 0.35rem 0; font-size: 1.15rem; color: var(--text-main); font-weight: 800;">${toolTitle}</h3>
          <p style="margin: 0; font-size: 0.95rem; color: var(--text-muted); line-height: 1.5;">${toolDesc}</p>
        </div>
        <a href="${toolLink}" class="tab-btn active" style="text-decoration: none; padding: 0.65rem 1.25rem; font-weight: 700; white-space: nowrap;">${toolBtnText}</a>
      </div>`;

  // Select 3-4 category-aware published articles for smart internal linking
  function getArticleCategory(slug) {
    const s = slug.toLowerCase();
    if (s.includes('stone') || s.includes('kg') || s.includes('lbs') || s.includes('kilo') || s.includes('quilo') || s.includes('gram') || s.includes('ounce') || s.includes('weight') || s.includes('peso') || s.includes('gewicht') || s.includes('massa')) return 'weight';
    if (s.includes('usd') || s.includes('eur') || s.includes('gbp') || s.includes('aud') || s.includes('vnd') || s.includes('cad') || s.includes('jpy') || s.includes('currency') || s.includes('forex') || s.includes('dolar') || s.includes('inr') || s.includes('crore') || s.includes('lakh') || s.includes('pounds-to') || s.includes('libras-a-gbp') || s.includes('libras-para-gbp') || s.includes('pfund-in-gbp')) return 'currency';
    if (s.includes('pound') || s.includes('libra') || s.includes('pfund')) return 'weight';
    if (s.includes('cup') || s.includes('liter') || s.includes('litre') || s.includes('ml') || s.includes('gallon') || s.includes('taza') || s.includes('xicara') || s.includes('tasse') || s.includes('volume') || s.includes('volumen') || s.includes('bar-to-psi') || s.includes('bar-a-psi') || s.includes('bar-em-psi') || s.includes('bar-in-psi')) return 'volume';
    if (s.includes('celsius') || s.includes('fahrenheit') || s.includes('kelvin') || s.includes('temperature') || s.includes('temperatura')) return 'temperature';
    return 'general';
  }

  const currentCat = getArticleCategory(selectedTarget.slug);
  const sameCatArticles = publishedFiles.filter(f => f !== selectedTarget.slug && getArticleCategory(f) === currentCat);
  const fallbackArticles = publishedFiles.filter(f => f !== selectedTarget.slug && getArticleCategory(f) !== currentCat);
  const otherArticles = [...sameCatArticles, ...fallbackArticles].slice(0, 4);

  const crossLinksHtmlEn = otherArticles.length > 0 ? `
    <!-- CROSS_LINKS_BLOCK -->
    <div style="margin:2rem 0; padding:1.25rem 1.5rem; background:var(--bg-elevated); border-radius:var(--radius-lg); border:1px solid var(--card-border);">
      <p style="color:var(--text-muted); font-size:0.95rem; margin:0;">
        <strong>Related Conversion Guides:</strong> 
        ${otherArticles.map(s => `<a href="/blog/${s}" style="color:var(--primary-600); font-weight:600; margin:0 0.5rem;">${formatDisplayKw(s.replace(/-/g, ' '))}</a>`).join(' &bull; ')}
      </p>
    </div>` : '';

  // Inject tool callout box and in-page live widget after the quick summary box or first heading
  if (articleBodyHtml.includes('</div>')) {
    const firstDivClose = articleBodyHtml.indexOf('</div>') + 6;
    articleBodyHtml = articleBodyHtml.slice(0, firstDivClose) + '\n' + toolCalloutHtml + '\n' + widgetHtml + '\n' + articleBodyHtml.slice(firstDivClose);
  } else {
    articleBodyHtml = toolCalloutHtml + '\n' + widgetHtml + '\n' + articleBodyHtml;
  }
  articleBodyHtml = injectPerahAd(articleBodyHtml);

  // Extract FAQs for Schema.org FAQPage
  const faqList = [];
  const faqRegex = /<h4[^>]*>([\s\S]*?)<\/h4>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
  let fMatch;
  while ((fMatch = faqRegex.exec(articleBodyHtml)) !== null) {
    const q = fMatch[1].replace(/<[^>]+>/g, '').trim();
    const a = fMatch[2].replace(/<[^>]+>/g, '').trim();
    if (q && a) {
      faqList.push({
        "@type": "Question",
        "name": q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": a
        }
      });
    }
  }

  // Generate bespoke 1200x630 PNG hero image for English article (fail-closed P0 requirement)
  const enHeroSrc = `/assets/blog/en/${selectedTarget.slug}.png`;
  const enHeroOutFile = path.join('assets', 'blog', 'en', `${selectedTarget.slug}.png`);
  const enOgImg = `https://www.omniconverter.co.uk${enHeroSrc}`;
  await generateArticleHeroImage({
    enSlug: selectedTarget.slug,
    localSlug: selectedTarget.slug,
    title,
    lang: 'en',
    outFile: enHeroOutFile
  });
  if (!fs.existsSync(enHeroOutFile) || fs.statSync(enHeroOutFile).size === 0) {
    throw new Error(`[P0_HERO_IMAGE_FAILURE] EN hero PNG was not created: ${enHeroOutFile}`);
  }
  console.log(`[OK] Generated bespoke EN hero image: ${enHeroSrc}`);

  const jsonLdSchemas = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": title,
      "description": `Comprehensive conversion guide for ${rawTitle} with formulas, tables, mental math shortcuts, and interactive calculator.`,
      "url": `https://www.omniconverter.co.uk/blog/${selectedTarget.slug}`,
      "datePublished": today,
      "dateModified": today,
      "image": [enOgImg],
      "author": { "@type": "Organization", "name": "OmniConverter Editorial Team" },
      "publisher": {
        "@type": "Organization",
        "name": "OmniConverter",
        "logo": {
          "@type": "ImageObject",
          "url": "https://www.omniconverter.co.uk/logo.png"
        }
      }
    }
  ];

  if (faqList.length > 0) {
    jsonLdSchemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqList
    });
  }

  jsonLdSchemas.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://www.omniconverter.co.uk/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blog",
        "item": "https://www.omniconverter.co.uk/blog"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": title,
        "item": `https://www.omniconverter.co.uk/blog/${selectedTarget.slug}`
      }
    ]
  });

  hasAllTranslations = Boolean(hasAllTranslations && esArticle?.slug && deArticle?.slug && ptArticle?.slug);

  const fullPageHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4766868021895107" crossorigin="anonymous"></script>
  <meta name="google-adsense-account" content="ca-pub-4766868021895107">
  <script src="/ahrefs-analytics.js" data-key="i4l/B5Lec0bODmBnYEF+kw" async></script>
  <meta name="msvalidate.01" content="25038A8801D42437BBC34723A41AC6C4" />
  <meta name="google-site-verification" content="Cpl786DxZO0l5hjxd_D5KE5RGWKFuJ9EVSh5n6Msm7M" />
  <meta name="google-site-verification" content="aoZ6vOmLyc0slj01NK1N91iwSnk2of6HUO_JjMskszE" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-0KPY6T7PFD"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0KPY6T7PFD');</script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${metaDesc}">
  <link rel="canonical" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  ${hasAllTranslations ? `  <link rel="alternate" hreflang="en" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  <link rel="alternate" hreflang="es" href="https://www.omniconverter.co.uk/es/blog/${esArticle.slug}">
  <link rel="alternate" hreflang="de" href="https://www.omniconverter.co.uk/de/blog/${deArticle.slug}">
  <link rel="alternate" hreflang="pt" href="https://www.omniconverter.co.uk/pt/blog/${ptArticle.slug}">
  <link rel="alternate" hreflang="x-default" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">` : `  <link rel="alternate" hreflang="en" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  <link rel="alternate" hreflang="x-default" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">`}
  <link rel="alternate" type="application/rss+xml" title="OmniConverter Blog RSS Feed" href="https://www.omniconverter.co.uk/feed.xml">
  <meta name="article:published_time" content="${today}">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="stylesheet" href="/styles.css">

  <!-- OpenGraph & Social Cards -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${metaDesc}">
  <meta property="og:site_name" content="OmniConverter">
  <meta property="og:image" content="${enOgImg}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${metaDesc}">
  <meta name="twitter:image" content="${enOgImg}">

  <script type="application/ld+json">
  ${JSON.stringify(jsonLdSchemas, null, 2)}
  </script>
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <header>
    <div class="header-container">
      <a href="/" class="logo" aria-label="OmniConverter Home">
        <img src="/logo.png" alt="OmniConverter Logo" style="width:32px;height:32px;border-radius:6px;object-fit:cover;" width="1024" height="1024">
        <span>OmniConverter</span>
      </a>
      <button type="button" class="mobile-menu-btn" onclick="const n=this.nextElementSibling||document.querySelector('.nav-tabs');if(n)n.classList.toggle('is-open');" aria-label="Toggle navigation menu">
        <span>Menu</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <nav class="nav-tabs" aria-label="Converter category navigation">
        <a href="/" class="tab-btn">Home</a>
        <a href="/indian-units" class="tab-btn">Indian Units</a>
        <a href="/time-zone" class="tab-btn">Time Zone</a>
        <a href="/currency" class="tab-btn">Currency</a>
        <a href="/length" class="tab-btn">Length</a>
        <a href="/temperature" class="tab-btn">Temperature</a>
        <a href="/weight-mass" class="tab-btn">Weight</a>
        <a href="/volume-capacity" class="tab-btn">Volume</a>
        <a href="/time-duration" class="tab-btn">Time</a>
        <a href="/area" class="tab-btn">Area</a>
        <a href="/speed" class="tab-btn">Speed</a>
        <a href="/pressure" class="tab-btn">Pressure</a>
        <a href="/file-media" class="tab-btn">Files</a>
        <a href="/blog" class="tab-btn active">Blog</a>
      </nav>
      ${hasAllTranslations ? `<div class="lang-switcher" aria-label="Language Selector">
        <span class="active" title="English">EN</span>
        <span class="lang-sep">|</span>
        <a href="/es/blog/${esArticle.slug}" title="Español">ES</a>
        <span class="lang-sep">|</span>
        <a href="/de/blog/${deArticle.slug}" title="Deutsch">DE</a>
        <span class="lang-sep">|</span>
        <a href="/pt/blog/${ptArticle.slug}" title="Português">PT</a>
      </div>` : ''}
    </div>
  </header>
  <main class="main-container" id="main-content">
    <nav class="breadcrumb-nav" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="breadcrumb-separator">&rsaquo;</span>
      <a href="/blog">Blog</a>
      <span class="breadcrumb-separator">&rsaquo;</span>
      <span class="breadcrumb-current" aria-current="page">${title}</span>
    </nav>
    <article class="content-section" style="margin-top:0.75rem;">
      <span class="formula-badge">${title}</span>
      <h1 style="font-size:2.1rem;font-weight:800;margin:0.75rem 0 1rem 0;">${title}</h1>

<!-- Title ads -->
<div style="margin: 1.25rem 0; text-align: center; overflow: hidden; min-height: 90px;">
  <ins class="adsbygoogle"
       style="display:block"
       data-ad-client="ca-pub-4766868021895107"
       data-ad-slot="8769430001"
       data-ad-format="auto"
       data-full-width-responsive="true"></ins>
  <script>
       (adsbygoogle = window.adsbygoogle || []).push({});
  </script>
</div>

      <img src="${enHeroSrc}" alt="Conversion chart and visual reference guide for ${title}" style="width:100%;max-height:360px;object-fit:cover;border-radius:var(--radius-xl);margin:0.5rem 0 1.5rem 0;border:1px solid var(--card-border);" loading="eager" width="1200" height="630">
      ${articleBodyHtml}
    </article>
    ${crossLinksHtmlEn}
  </main>
  <footer class="footer">
    <div class="footer-container">
      <p>&copy; ${year} OmniConverter Suite. All rights reserved. | <a href="/sitemap">Sitemap</a> | <a href="/about">About</a> | <a href="/privacy-policy">Privacy Policy</a> | <a href="/terms">Terms</a> | <a href="/contact">Contact</a></p>
    </div>
  </footer>
  ${widgetScript}
  <script src="/pwa-installer.js" defer></script>
</body>
</html>`;

  const outPath = path.join('blog', `${selectedTarget.slug}.html`);
  const stagedHtmlByLang = {};

  // 5c. Stage Localized Articles (ES, DE, PT) in memory
  if (hasAllTranslations) {
    const localizedToolMeta = {
      es: {
        currency: { link: '/es/currency', title: 'Convertidor de Divisas en Vivo', desc: 'Convierte USD, EUR, GBP, AUD y más de 35 divisas con tipos de cambio interbancarios en tiempo real.', btn: 'Abrir Convertidor de Divisas &rarr;' },
        weight: { link: '/es/weight-mass', title: 'Calculadora de Masa y Peso en Vivo', desc: 'Convierte libras, kilogramos, gramos, onzas y stones al instante con fórmulas oficiales.', btn: 'Abrir Convertidor de Peso &rarr;' },
        volume: { link: '/es/volume-capacity', title: 'Convertidor de Volumen y Capacidad', desc: 'Calcula conversiones entre tazas, mililitros, litros, cucharadas y galones en vivo.', btn: 'Abrir Convertidor de Volumen &rarr;' },
        temperature: { link: '/es/temperature', title: 'Convertidor de Temperatura Termodinámica', desc: 'Convierte grados Celsius, Fahrenheit, Kelvin y Rankine con fórmulas de alta precisión.', btn: 'Abrir Convertidor de Temperatura &rarr;' },
        speed: { link: '/es/speed', title: 'Convertidor de Velocidad en Tiempo Real', desc: 'Convierte km/h, mph, nudos y metros por segundo de forma instantánea.', btn: 'Abrir Convertidor de Velocidad &rarr;' },
        time: { link: '/es/time-duration', title: 'Calculadora de Tiempo y Duración', desc: 'Convierte horas, minutos, segundos y días con exactitud absoluta.', btn: 'Abrir Convertidor de Tiempo &rarr;' },
        length: { link: '/es/length', title: 'Convertidor de Longitud y Distancia', desc: 'Convierte metros, pies, pulgadas, centímetros y kilómetros al instante.', btn: 'Abrir Convertidor de Longitud &rarr;' },
        general: { link: '/es/', title: 'Suite Universal de Conversión OmniConverter', desc: 'Accede a todas las herramientas interactivas de medición y conversión con total privacidad.', btn: 'Explorar Herramientas &rarr;' }
      },
      de: {
        currency: { link: '/de/currency', title: 'Interaktiver Live-Währungsrechner', desc: 'Konvertieren Sie USD, EUR, GBP, AUD und über 35 Weltwährungen mit echten Devisenkursen.', btn: 'Währungsrechner Öffnen &rarr;' },
        weight: { link: '/de/weight-mass', title: 'Präziser Gewichts- & Massenrechner', desc: 'Rechnen Sie Kilogramm, Pfund, Gramm, Unzen und Stones sekundenschnell um.', btn: 'Gewichtsrechner Öffnen &rarr;' },
        volume: { link: '/de/volume-capacity', title: 'Volumen- & Küchenmaße-Umrechner', desc: 'Rechnen Sie Tassen, Milliliter, Liter und Gallonen mit exakten Tabellen um.', btn: 'Volumenrechner Öffnen &rarr;' },
        temperature: { link: '/de/temperature', title: 'Thermodynamischer Temperaturrechner', desc: 'Rechnen Sie Celsius, Fahrenheit, Kelvin und Rankine mit wissenschaftlichen Formeln um.', btn: 'Temperaturrechner Öffnen &rarr;' },
        speed: { link: '/de/speed', title: 'Live Geschwindigkeitsumrechner', desc: 'Rechnen Sie km/h, mph, Knoten und m/s sofort mit Live-Formeln um.', btn: 'Geschwindigkeitsrechner Öffnen &rarr;' },
        time: { link: '/de/time-duration', title: 'Zeit- & Dauereinheiten-Umrechner', desc: 'Rechnen Sie Stunden, Minuten, Sekunden und Tage hochpräzise um.', btn: 'Zeitrechner Öffnen &rarr;' },
        length: { link: '/de/length', title: 'Längen- & Distanzumrechner', desc: 'Rechnen Sie Meter, Fuß, Zoll, Zentimeter und Kilometer direkt um.', btn: 'Längenrechner Öffnen &rarr;' },
        general: { link: '/de/', title: 'OmniConverter Suite für Universalumrechnung', desc: 'Alle praktischen Umrechner für Maße, Finanzen und Einheiten lokal im Browser.', btn: 'Alle Rechner Entdecken &rarr;' }
      },
      pt: {
        currency: { link: '/pt/currency', title: 'Conversor de Moedas em Tempo Real', desc: 'Converta USD, EUR, GBP, BRL, AUD e mais de 35 moedas com cotações comerciais ao vivo.', btn: 'Abrir Conversor de Moedas &rarr;' },
        weight: { link: '/pt/weight-mass', title: 'Calculadora de Peso e Massa Exata', desc: 'Converta libras, quilos, gramas, onças e stones instantaneamente.', btn: 'Abrir Conversor de Peso &rarr;' },
        volume: { link: '/pt/volume-capacity', title: 'Conversor de Volume e Culinária', desc: 'Calcule equivalências entre xícaras, mililitros, litros e galões em tempo real.', btn: 'Abrir Conversor de Volume &rarr;' },
        temperature: { link: '/pt/temperature', title: 'Conversor de Temperatura Termodinâmica', desc: 'Converta Celsius, Fahrenheit, Kelvin e Rankine com fórmulas precisas.', btn: 'Abrir Conversor de Temperatura &rarr;' },
        speed: { link: '/pt/speed', title: 'Conversor de Velocidade Instantâneo', desc: 'Converta km/h, mph, nós e metros por segundo com fórmulas ao vivo.', btn: 'Abrir Conversor de Velocidade &rarr;' },
        time: { link: '/pt/time-duration', title: 'Calculadora de Tempo e Duração', desc: 'Converta horas, minutos, segundos e dias com exatidão matemática.', btn: 'Abrir Conversor de Tempo &rarr;' },
        length: { link: '/pt/length', title: 'Conversor de Comprimento e Distância', desc: 'Converta metros, pés, polegadas, centímetros e quilômetros na hora.', btn: 'Abrir Conversor de Comprimento &rarr;' },
        general: { link: '/pt/', title: 'Suíte Universal de Ferramentas OmniConverter', desc: 'Acesse calculadoras científicas e conversores práticos de unidades 100% gratuitos.', btn: 'Explorar Ferramentas &rarr;' }
      }
    };

    const localizedCrossTitle = {
      es: 'Guías de Conversión Relacionadas:',
      de: 'Verwandte Umrechnungsratgeber:',
      pt: 'Guias de Conversão Relacionados:'
    };

    const localizedConfigs = [
      {
        lang: 'es',
        name: 'Spanish',
        data: esArticle,
        homeText: 'Inicio',
        blogText: 'Blog',
        indianText: 'Unidades Indias (EN)',
        badgePrefix: 'Guía de Conversión:',
        footerRights: `&copy; ${year} OmniConverter Suite. Todos los derechos reservados. | <a href="/es/sitemap">Mapa del Sitio</a> | <a href="/es/about">Nosotros</a> | <a href="/es/privacy-policy">Privacidad</a> | <a href="/es/terms">Términos</a> | <a href="/es/contact">Contacto</a>`
      },
      {
        lang: 'de',
        name: 'German',
        data: deArticle,
        homeText: 'Startseite',
        blogText: 'Blog',
        indianText: 'Indische Einheiten (EN)',
        badgePrefix: 'Umrechnungsratgeber:',
        footerRights: `&copy; ${year} OmniConverter Suite. Alle Rechte vorbehalten. | <a href="/de/sitemap">Sitemap</a> | <a href="/de/about">Über uns</a> | <a href="/de/privacy-policy">Datenschutz</a> | <a href="/de/terms">AGB</a> | <a href="/de/contact">Kontakt</a>`
      },
      {
        lang: 'pt',
        name: 'Portuguese',
        data: ptArticle,
        homeText: 'Início',
        blogText: 'Blog',
        indianText: 'Unidades Indianas (EN)',
        badgePrefix: 'Guia de Conversão:',
        footerRights: `&copy; ${year} OmniConverter Suite. Todos os direitos reservados. | <a href="/pt/sitemap">Mapa do Site</a> | <a href="/pt/about">Sobre</a> | <a href="/pt/privacy-policy">Privacidade</a> | <a href="/pt/terms">Termos</a> | <a href="/pt/contact">Contato</a>`
      }
    ];

    for (const cfg of localizedConfigs) {
      const langDir = path.join(cfg.lang, 'blog');
      if (!fs.existsSync(langDir)) {
        fs.mkdirSync(langDir, { recursive: true });
      }

      // Read existing articles in this language to build category-aware internal links
      const existingLangFiles = fs.existsSync(langDir)
        ? fs.readdirSync(langDir).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => f.replace('.html', ''))
        : [];
      
      const langSameCat = existingLangFiles.filter(f => f !== cfg.data.slug && getArticleCategory(f) === currentCat);
      const langFallback = existingLangFiles.filter(f => f !== cfg.data.slug && getArticleCategory(f) !== currentCat);
      const langRelatedSlugs = [...langSameCat, ...langFallback].slice(0, 4);

      const crossLinksHtmlLocalized = langRelatedSlugs.length > 0 ? `
    <!-- CROSS_LINKS_BLOCK -->
    <div style="margin:2rem 0; padding:1.25rem 1.5rem; background:var(--bg-elevated); border-radius:var(--radius-lg); border:1px solid var(--card-border);">
      <p style="color:var(--text-muted); font-size:0.95rem; margin:0;">
        <strong>${localizedCrossTitle[cfg.lang]}</strong> 
        ${langRelatedSlugs.map(s => `<a href="/${cfg.lang}/blog/${s}" style="color:var(--primary-600); font-weight:600; margin:0 0.5rem;">${formatDisplayKw(s.replace(/-/g, ' '))}</a>`).join(' &bull; ')}
      </p>
    </div>` : '';

      // Localized interactive tool callout box
      const toolInfo = (localizedToolMeta[cfg.lang] && localizedToolMeta[cfg.lang][currentCat]) || (localizedToolMeta[cfg.lang] && localizedToolMeta[cfg.lang].general);
      const localizedToolCalloutHtml = toolInfo ? `
      <!-- Relevant Interactive Converter Callout Box -->
      <div style="background: linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(6, 182, 212, 0.08)); border: 1px solid var(--card-border); border-radius: var(--radius-lg); padding: 1.25rem 1.5rem; margin: 1.75rem 0; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem;">
        <div style="max-width: 680px;">
          <h3 style="margin: 0 0 0.35rem 0; font-size: 1.15rem; color: var(--text-main); font-weight: 800;">${toolInfo.title}</h3>
          <p style="margin: 0; font-size: 0.95rem; color: var(--text-muted); line-height: 1.5;">${toolInfo.desc}</p>
        </div>
        <a href="${toolInfo.link}" class="tab-btn active" style="text-decoration: none; padding: 0.65rem 1.25rem; font-weight: 700; white-space: nowrap;">${toolInfo.btn}</a>
      </div>` : '';

      let localizedBody = cfg.data.bodyHtml || '';
      if (localizedToolCalloutHtml) {
        if (localizedBody.includes('</div>')) {
          const firstClose = localizedBody.indexOf('</div>') + 6;
          localizedBody = localizedBody.slice(0, firstClose) + '\n' + localizedToolCalloutHtml + '\n' + widgetHtml + '\n' + localizedBody.slice(firstClose);
        } else {
          localizedBody = localizedToolCalloutHtml + '\n' + widgetHtml + '\n' + localizedBody;
        }
      }
      localizedBody = injectPerahAd(localizedBody);

      const locHeroSrc = `/assets/blog/${cfg.lang}/${cfg.data.slug}.png`;
      const locHeroOutFile = path.join('assets', 'blog', cfg.lang, `${cfg.data.slug}.png`);
      const locOgImg = `https://www.omniconverter.co.uk${locHeroSrc}`;
      await generateArticleHeroImage({
        enSlug: selectedTarget.slug,
        localSlug: cfg.data.slug,
        title: cfg.data.title,
        lang: cfg.lang,
        outFile: locHeroOutFile
      });
      if (!fs.existsSync(locHeroOutFile) || fs.statSync(locHeroOutFile).size === 0) {
        throw new Error(`[P0_HERO_IMAGE_FAILURE] ${cfg.lang.toUpperCase()} hero PNG was not created: ${locHeroOutFile}`);
      }
      console.log(`[OK] Generated bespoke ${cfg.lang.toUpperCase()} hero image: ${locHeroSrc}`);

      const langSchemas = [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": cfg.data.title,
          "description": cfg.data.description,
          "url": `https://www.omniconverter.co.uk/${cfg.lang}/blog/${cfg.data.slug}`,
          "datePublished": today,
          "dateModified": today,
          "image": [locOgImg],
          "author": { "@type": "Organization", "name": "OmniConverter Editorial Team" },
          "publisher": {
            "@type": "Organization",
            "name": "OmniConverter",
            "logo": {
              "@type": "ImageObject",
              "url": "https://www.omniconverter.co.uk/logo.png"
            }
          }
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": cfg.homeText,
              "item": `https://www.omniconverter.co.uk/${cfg.lang}/`
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": cfg.blogText,
              "item": `https://www.omniconverter.co.uk/${cfg.lang}/blog`
            },
            {
              "@type": "ListItem",
              "position": 3,
              "name": cfg.data.title,
              "item": `https://www.omniconverter.co.uk/${cfg.lang}/blog/${cfg.data.slug}`
            }
          ]
        }
      ];

      const localizedHtml = `<!DOCTYPE html>
<html lang="${cfg.lang}">
<head>
  <meta charset="UTF-8">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4766868021895107" crossorigin="anonymous"></script>
  <meta name="google-adsense-account" content="ca-pub-4766868021895107">
  <script src="/ahrefs-analytics.js" data-key="i4l/B5Lec0bODmBnYEF+kw" async></script>
  <meta name="msvalidate.01" content="25038A8801D42437BBC34723A41AC6C4" />
  <meta name="google-site-verification" content="Cpl786DxZO0l5hjxd_D5KE5RGWKFuJ9EVSh5n6Msm7M" />
  <meta name="google-site-verification" content="aoZ6vOmLyc0slj01NK1N91iwSnk2of6HUO_JjMskszE" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-0KPY6T7PFD"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0KPY6T7PFD');</script>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${cfg.data.title}</title>
  <meta name="description" content="${cfg.data.description}">
  <link rel="canonical" href="https://www.omniconverter.co.uk/${cfg.lang}/blog/${cfg.data.slug}">
  <link rel="alternate" hreflang="en" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  <link rel="alternate" hreflang="es" href="https://www.omniconverter.co.uk/es/blog/${esArticle.slug}">
  <link rel="alternate" hreflang="de" href="https://www.omniconverter.co.uk/de/blog/${deArticle.slug}">
  <link rel="alternate" hreflang="pt" href="https://www.omniconverter.co.uk/pt/blog/${ptArticle.slug}">
  <link rel="alternate" hreflang="x-default" href="https://www.omniconverter.co.uk/blog/${selectedTarget.slug}">
  <link rel="alternate" type="application/rss+xml" title="OmniConverter Blog RSS Feed" href="https://www.omniconverter.co.uk/feed.xml">
  <meta name="article:published_time" content="${today}">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="stylesheet" href="/styles.css">

  <!-- OpenGraph & Social Cards -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="https://www.omniconverter.co.uk/${cfg.lang}/blog/${cfg.data.slug}">
  <meta property="og:title" content="${cfg.data.title}">
  <meta property="og:description" content="${cfg.data.description}">
  <meta property="og:site_name" content="OmniConverter">
  <meta property="og:image" content="${locOgImg}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${cfg.data.title}">
  <meta name="twitter:description" content="${cfg.data.description}">
  <meta name="twitter:image" content="${locOgImg}">

  <script type="application/ld+json">
  ${JSON.stringify(langSchemas, null, 2)}
  </script>
</head>
<body>
  <a href="#main-content" class="skip-link">${cfg.lang === 'es' ? 'Saltar al contenido principal' : cfg.lang === 'de' ? 'Zum Hauptinhalt springen' : 'Ir para o conteúdo principal'}</a>
  <header>
    <div class="header-container">
      <a href="/${cfg.lang}/" class="logo" aria-label="OmniConverter Home">
        <img src="/logo.png" alt="OmniConverter Logo" style="width:32px;height:32px;border-radius:6px;object-fit:cover;" width="1024" height="1024">
        <span>OmniConverter</span>
      </a>
      <button type="button" class="mobile-menu-btn" onclick="const n=this.nextElementSibling||document.querySelector('.nav-tabs');if(n)n.classList.toggle('is-open');" aria-label="Toggle navigation menu">
        <span>Menu</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <nav class="nav-tabs" aria-label="Converter category navigation">
        <a href="/${cfg.lang}/" class="tab-btn">${cfg.homeText}</a>
        <a href="/indian-units" class="tab-btn">${cfg.indianText}</a>
        <a href="/${cfg.lang}/time-zone" class="tab-btn">Time Zone</a>
        <a href="/${cfg.lang}/currency" class="tab-btn">Currency</a>
        <a href="/${cfg.lang}/length" class="tab-btn">Length</a>
        <a href="/${cfg.lang}/temperature" class="tab-btn">Temperature</a>
        <a href="/${cfg.lang}/weight-mass" class="tab-btn">Weight</a>
        <a href="/${cfg.lang}/volume-capacity" class="tab-btn">Volume</a>
        <a href="/${cfg.lang}/time-duration" class="tab-btn">Time</a>
        <a href="/${cfg.lang}/area" class="tab-btn">Area</a>
        <a href="/${cfg.lang}/speed" class="tab-btn">Speed</a>
        <a href="/${cfg.lang}/pressure" class="tab-btn">Pressure</a>
        <a href="/${cfg.lang}/file-media" class="tab-btn">Files</a>
        <a href="/${cfg.lang}/blog" class="tab-btn active">Blog</a>
      </nav>
      <div class="lang-switcher" aria-label="Language Selector">
        <a href="/blog/${selectedTarget.slug}" title="English">EN</a>
        <span class="lang-sep">|</span>
        ${cfg.lang === 'es' ? '<span class="active" title="Español">ES</span>' : `<a href="/es/blog/${esArticle.slug}" title="Español">ES</a>`}
        <span class="lang-sep">|</span>
        ${cfg.lang === 'de' ? '<span class="active" title="Deutsch">DE</span>' : `<a href="/de/blog/${deArticle.slug}" title="Deutsch">DE</a>`}
        <span class="lang-sep">|</span>
        ${cfg.lang === 'pt' ? '<span class="active" title="Português">PT</span>' : `<a href="/pt/blog/${ptArticle.slug}" title="Português">PT</a>`}
      </div>
    </div>
  </header>
  <main class="main-container" id="main-content">
    <nav class="breadcrumb-nav" aria-label="Breadcrumb">
      <a href="/${cfg.lang}/">${cfg.homeText}</a>
      <span class="breadcrumb-separator">&rsaquo;</span>
      <a href="/${cfg.lang}/blog">${cfg.blogText}</a>
      <span class="breadcrumb-separator">&rsaquo;</span>
      <span class="breadcrumb-current" aria-current="page">${cfg.data.title}</span>
    </nav>
    <article class="content-section" style="margin-top:0.75rem;">
      <span class="formula-badge">${cfg.badgePrefix} ${cfg.data.title}</span>
      <h1 style="font-size:2.1rem;font-weight:800;margin:0.75rem 0 1rem 0;">${cfg.data.title}</h1>

<!-- Title ads -->
<div style="margin: 1.25rem 0; text-align: center; overflow: hidden; min-height: 90px;">
  <ins class="adsbygoogle"
       style="display:block"
       data-ad-client="ca-pub-4766868021895107"
       data-ad-slot="8769430001"
       data-ad-format="auto"
       data-full-width-responsive="true"></ins>
  <script>
       (adsbygoogle = window.adsbygoogle || []).push({});
  </script>
</div>
      <img src="${locHeroSrc}" alt="Conversion chart and visual reference guide for ${cfg.data.title}" style="width:100%;max-height:360px;object-fit:cover;border-radius:var(--radius-xl);margin:0.5rem 0 1.5rem 0;border:1px solid var(--card-border);" loading="eager" width="1200" height="630">
      ${localizedBody}
    </article>
    ${crossLinksHtmlLocalized}
  </main>
  <footer class="footer">
    <div class="footer-container">
      <p>${cfg.footerRights}</p>
    </div>
  </footer>
  ${widgetScript}
  <script src="/pwa-installer.js" defer></script>
</body>
</html>`;

      const langOutPath = path.join(langDir, `${cfg.data.slug}.html`);
      stagedHtmlByLang[cfg.lang] = localizedHtml;
      console.log(`[STAGE] ${cfg.name} article staged in memory: ${langOutPath}`);
    }

    const cohortStaging = {
      en: { relPath: outPath, html: fullPageHtml, slug: selectedTarget.slug, lang: 'en' },
      es: { relPath: path.join('es', 'blog', `${esArticle.slug}.html`), html: stagedHtmlByLang.es, slug: esArticle.slug, lang: 'es' },
      de: { relPath: path.join('de', 'blog', `${deArticle.slug}.html`), html: stagedHtmlByLang.de, slug: deArticle.slug, lang: 'de' },
      pt: { relPath: path.join('pt', 'blog', `${ptArticle.slug}.html`), html: stagedHtmlByLang.pt, slug: ptArticle.slug, lang: 'pt' }
    };

    console.log('[Auto-Publisher] Executing recoverable 2-phase publication transaction...');
    commitArticleTransaction(cohortStaging, process.cwd());
  }

  // 6. Verify POST_ARTICLE_GENERATION quality gates BEFORE mutating any shared blog hub, blog-data.js, or sitemap
  verifyProtectedFilesIntact(protectedHashesBefore, process.cwd(), 'POST_ARTICLE_GENERATION');

  const generatedArticlesForGate = [
    { filePath: outPath, slug: selectedTarget.slug, lang: 'en', expectedCanonical: `https://www.omniconverter.co.uk/blog/${selectedTarget.slug}` }
  ];
  if (hasAllTranslations) {
    generatedArticlesForGate.push(
      { filePath: path.join('es', 'blog', `${esArticle.slug}.html`), slug: esArticle.slug, lang: 'es', expectedCanonical: `https://www.omniconverter.co.uk/es/blog/${esArticle.slug}` },
      { filePath: path.join('de', 'blog', `${deArticle.slug}.html`), slug: deArticle.slug, lang: 'de', expectedCanonical: `https://www.omniconverter.co.uk/de/blog/${deArticle.slug}` },
      { filePath: path.join('pt', 'blog', `${ptArticle.slug}.html`), slug: ptArticle.slug, lang: 'pt', expectedCanonical: `https://www.omniconverter.co.uk/pt/blog/${ptArticle.slug}` }
    );
  }
  await runPrePublishQualityGates({
    articles: generatedArticlesForGate,
    protectedHashesBefore,
    existingSlugsBefore: existingSlugsByLocale,
    rootDir: process.cwd(),
    checkHubs: false,
    stageName: 'POST_ARTICLE_GENERATION'
  });

  // Rebuild blog-data.js, blog hubs, and journaled sitemaps (verifies POST_HUB_GENERATION and POST_SITEMAP_GENERATION)
  rebuildBlogData(protectedHashesBefore);

  // Verify PRE_GIT_STAGING and PRE_COMMIT_PUSH_AUTH quality gates across articles and hubs
  verifyProtectedFilesIntact(protectedHashesBefore, process.cwd(), 'PRE_GIT_STAGING');
  await runPrePublishQualityGates({
    articles: generatedArticlesForGate,
    protectedHashesBefore,
    existingSlugsBefore: existingSlugsByLocale,
    rootDir: process.cwd(),
    checkHubs: true,
    stageName: 'PRE_COMMIT_PUSH_AUTH'
  });
  verifyProtectedFilesIntact(protectedHashesBefore, process.cwd(), 'PRE_COMMIT_PUSH_AUTH');
  console.log('[OK] All P0 pre-publish content quality gates and 6-checkpoint protected-file assertions passed.');

  // 7. Auto-Notify Google Indexing API for Instant Crawling
  try {
    const keyPath = path.join(__dirname, '..', 'service-account.json');
    if (fs.existsSync(keyPath)) {
      const auth = new google.auth.GoogleAuth({
        keyFile: keyPath,
        scopes: ['https://www.googleapis.com/auth/indexing']
      });
      const indexing = google.indexing({ version: 'v3', auth: await auth.getClient() });
      for (const u of urlsToNotify) {
        try {
          await indexing.urlNotifications.publish({
            requestBody: { url: u, type: 'URL_UPDATED' }
          });
          console.log(`[OK] Instant Indexing Request sent to Google: ${u}`);
        } catch (singleErr) {
          console.warn(`[WARN] Google Indexing API error for ${u}:`, singleErr.message);
        }
      }
    } else {
      console.log('[INFO] service-account.json not found, skipped Google Indexing API notify.');
    }
  } catch (indexErr) {
    console.warn(`[WARN] Google Indexing API notify error:`, indexErr.message || indexErr);
  }

  // 8. Auto-Notify IndexNow API (Bing, Yandex, Naver, Seznam) for Instant Crawling
  try {
    const indexNowPayload = JSON.stringify({
      host: 'www.omniconverter.co.uk',
      key: '25038A8801D42437BBC34723A41AC6C4',
      keyLocation: 'https://www.omniconverter.co.uk/25038A8801D42437BBC34723A41AC6C4.txt',
      urlList: urlsToNotify
    });

    const indexNowReq = https.request({
      hostname: 'api.indexnow.org',
      port: 443,
      path: '/IndexNow',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(indexNowPayload)
      }
    }, (res) => {
      console.log(`[OK] Instant IndexNow Request sent to Bing/IndexNow for ${urlsToNotify.length} URLs: HTTP ${res.statusCode}`);
    });
    indexNowReq.on('error', (e) => console.warn('[WARN] IndexNow notification error:', e.message));
    indexNowReq.write(indexNowPayload);
    indexNowReq.end();
  } catch (inErr) {
    console.warn(`[WARN] IndexNow notification error:`, inErr.message || inErr);
  }
  } finally {
    releasePublisherLock('.publisher.lock', publisherLockFd);
  }

  console.log('=== Auto-Publisher complete! ===');
}

module.exports = {
  rebuildBlogData,
  generateSitemapsAtomically,
  recoverSitemapTransaction,
  verifySitemapTransactionBackups,
  runPrePublishQualityGates,
  snapshotProtectedFiles,
  verifyProtectedFilesIntact,
  computeCanonicalSha256,
  parseHtmlTagAttributes,
  extractLinkTagsFromHead,
  collectExistingSlugsByLocale,
  PROTECTED_67_FILES,
  PROTECTED_61_FILES,
  TRUSTED_PROTECTED_BASELINE_HASHES,
  UNSUPPORTED_CLAIM_PATTERNS,
  classifyApiError,
  callGeminiWithTimeout,
  validateLocalizedHtml,
  pipelineCircuitBreaker,
  acquirePublisherLock,
  releasePublisherLock,
  commitArticleTransaction,
  rollbackArticleTransaction,
  checkAndRecoverArticleTransaction,
  writeDurableFile,
  PRIMARY_EN_MODELS,
  PRIMARY_TRANS_MODELS,
  formatDisplayKw: _formatDisplayKw,
  main
};

if (require.main === module) {
  main().catch(err => {
    console.error('Execution Error:', err.message || String(err));
    process.exit(1);
  });
}
