// Meldet geänderte Seiten per IndexNow an Bing (und weitere teilnehmende Suchmaschinen).
// ChatGPT-Websuche und Microsoft Copilot stützen sich stark auf den Bing-Index.
// Läuft nach jedem Deploy aus einem Push auf main (nicht beim 4-Stunden-Cron).
// Gemeldet werden nur URLs, deren lastmod in der Sitemap höchstens DAYS Tage alt ist.
const KEY = 'b945bf7fdf7e63b2362259c525a224f6'; // öffentlich, liegt als /b945bf7fdf7e63b2362259c525a224f6.txt im Root
const HOST = 'www.callidus-am.de';
const SITEMAP = 'https://www.callidus-am.de/sitemap-0.xml';
const DAYS = Number(process.env.INDEXNOW_DAYS || 3);

const xml = await (await fetch(SITEMAP, { cache: 'no-store' })).text();
const cutoff = Date.now() - DAYS * 86400000;
const urls = [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)]
  .filter(([, , lastmod]) => lastmod && Date.parse(lastmod) >= cutoff)
  .map(([, loc]) => loc);

if (urls.length === 0) {
  console.log('IndexNow: keine kürzlich geänderten URLs.');
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, 10000) }),
});
console.log(`IndexNow: ${urls.length} URLs gemeldet, Antwort ${res.status}`);
// 200/202 = angenommen. Fehler brechen den Deploy nicht ab.
