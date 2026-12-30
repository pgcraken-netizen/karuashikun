// かる足くん 静的サイト生成（依存パッケージなし）: node build.mjs → public/
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), R = (...p) => path.join(root, ...p);
const S = JSON.parse(fs.readFileSync(R('content/site.json'), 'utf8'));
const HV = JSON.parse(fs.readFileSync(R('content/hero.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(R('content/events.json'), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yen = n => n.toLocaleString('ja-JP') + '円', tel = 'tel:' + S.phone.replace(/\D/g, '');
const svc = id => S.services.find(s => s.id === id), M = svc('measurement');
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

// 画像（元サイズと用意済みの幅）
const IMG = { hero: [1600, 1096, [640, 1000, 1600]], tabi: [1200, 789, [400, 800, 1200]], lunch: [1200, 791, [400, 800, 1200]], flower: [1200, 791, [400, 800, 1200]], nature: [1200, 789, [400, 800, 1200]], care: [1200, 652, [640, 1200]], measure: [1200, 594, [640, 1200]], community: [2000, 834, [640, 1200, 2000]], lunchp: [720, 960, [360, 720]], naturep: [720, 960, [360, 720]], shoes: [1000, 341, [480, 1000]] };
const pic = (k, alt, sizes, label = 'イメージ', eager) => { const [w, h, ws] = IMG[k];
  return `<figure class="pic pic-${k}"><img src="/assets/${k}-${ws.at(-1)}.webp" srcset="${ws.map(x => `/assets/${k}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>${label ? `<figcaption>${label}</figcaption>` : ''}</figure>`; };
const icon = k => `<img class="ic" src="/assets/ic-${k}.webp" width="120" height="118" alt="" loading="lazy">`;
const ext = '<span class="vh">（外部サイト・新しいタブで開きます）</span>';
const a = (href, text, cls = '') => { const x = /^http/.test(href); return `<a${cls ? ` class="${cls}"` : ''} href="${href}"${x ? ' target="_blank" rel="noopener"' : ''}>${text}${x ? ext : ''}</a>`; };

// 記事
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const md = t => t.trim().split(/\n{2,}/).map(b => {
  if (b.startsWith('## ')) { const m = b.slice(3).match(/^(.*?)(?:\s*\{#([\w-]+)\})?$/); return `<h2${m[2] ? ` id="${m[2]}"` : ''}>${inline(m[1])}</h2>`; }
  if (b.startsWith('- ')) return `<ul>${b.split('\n').map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
  return `<p>${inline(b)}</p>`; }).join('\n');
const posts = fs.readdirSync(R('content/journal')).filter(f => f.endsWith('.md')).map(f => {
  const [head, ...rest] = fs.readFileSync(R('content/journal', f), 'utf8').split('\n---\n'); const p = { slug: f.slice(0, -3), date: '2026-12-25' };
  head.split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) p[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  p.html = md(rest.join('\n---\n')); return p; }).sort((x, y) => x.order - y.order);
const post = s => posts.find(p => p.slug === s);
const tone = { 旅: 'sky', ランチ: 'peach', 季節: 'rose', 自然: 'sage', 地域活動: 'sage' };
const tag = c => `<span class="tag ${tone[c] || 'sky'}">${esc(c)}</span>`;
const jdate = d => { const [y, m, n] = d.split('-').map(Number); return `${y}年${m}月${n}日`; };
const ttl = t => esc(t).replace(/([、。]|少し|友達と|交わす)(?=.)/g, '$1<wbr>');
const card = p => `<a class="card post" href="/journal/${p.slug}/">${pic(p.image, p.alt, '(max-width:700px) 92vw, 390px', '')}<div>${tag(p.category)}<h3>${ttl(p.title)}</h3><p>${esc(p.description)}</p></div></a>`;

// 共通レイアウト
const nav = [['/about/', '私たちの想い'], ['/service/', '足裏測定・料金'], ['/events/', '地域活動'], ['/journal/', '暮らしと足元の読みもの'], ['/contact/', 'お問い合わせ']];
const logo = `<img src="/assets/logo.webp" width="280" height="315" alt=""><span><b>かる足くん</b><small>KARUASHI-KUN</small></span>`;
const AREA = ['栃木県河内郡上三川町', '栃木県下野市', '栃木県宇都宮市'].map(name => ({ '@type': 'City', name }));
const org = { '@type': 'Organization', '@id': S.siteUrl + '/#org', name: S.company, alternateName: [S.brand, 'かるあしくん'], address: { '@type': 'PostalAddress', addressCountry: 'JP', addressRegion: '栃木県', addressLocality: '河内郡上三川町', streetAddress: S.street }, areaServed: AREA, url: S.siteUrl + '/', logo: S.siteUrl + '/assets/icon-512.png', telephone: '+81-' + S.phone.slice(1), sameAs: [S.instagram, S.note].filter(Boolean) };
// 右脇のSNSリンク（note は site.json に URL を入れるとリンクになる）
const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icCam = svg('<path d="M3 8.5h4l1.6-2.5h6.8L17 8.5h4V19H3z"/><circle cx="12" cy="13.4" r="3.2"/>'), icNote = svg('<path d="M13 4H5v16h13v-8"/><path d="M8.5 15.5l.7-3L18 3.7l2.3 2.3-8.8 8.8z"/>');
const side = `<aside class="side" aria-label="SNS">${a(S.instagram, icCam + '<span>Instagram</span>', 'ig')}${S.note ? a(S.note, icNote + '<span>note</span>', 'nt') : `<span class="nt off">${icNote}<span>note</span><small>準備中</small></span>`}</aside>`;
const ver = crypto.createHash('sha1').update(fs.readFileSync(R('static/style.css'))).update(fs.readFileSync(R('static/site.js'))).digest('hex').slice(0, 8);
const pages = [];
function page({ url, title, desc, body, crumbs, ld = [], image = '/assets/ogp.jpg', type = 'website', cta = true, index = true }) {
  const full = S.siteUrl + url, C = crumbs ? [['/', 'トップ'], ...crumbs] : null;
  const graph = [...(url === '/' ? [org, { '@type': 'WebSite', name: S.brand, alternateName: 'かるあしくん', url: full, publisher: { '@id': org['@id'] } }] : []), ...ld];
  if (C) graph.push({ '@type': 'BreadcrumbList', itemListElement: C.map(([u, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: S.siteUrl + (u || url) })) });
  const html = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${S.noindex || !index ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${full}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${S.brand}"><meta property="og:locale" content="ja_JP"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${full}"><meta property="og:image" content="${S.siteUrl + image}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FFFCF5"><link rel="icon" type="image/png" sizes="192x192" href="/favicon.png"><link rel="icon" sizes="48x48" href="/favicon.ico"><link rel="apple-touch-icon" href="/assets/icon-180.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="/style.css?v=${ver}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap" media="print" onload="this.media='all'">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
</head><body>
<a class="skip" href="#main">本文へ移動</a>
<header class="head"><div class="wrap"><a class="logo" href="/" aria-label="かる足くん トップページ">${logo}</a>
<nav class="gnav" aria-label="メインメニュー">${nav.map(([u, t]) => `<a href="${u}"${url.startsWith(u) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="btn small" href="/reservation/">ご予約</a>
<details class="menu"><summary aria-label="メニュー"><i></i></summary><nav aria-label="スマートフォン用メニュー">${[...nav, ['/partner/', '地域・団体の皆さまへ'], ['/reservation/', 'ご予約']].map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}</nav></details></div></header>
<main id="main">
${C ? `<nav class="crumbs wrap" aria-label="パンくず">${C.map(([u, n], i) => i < C.length - 1 ? `<a href="${u}">${esc(n)}</a>` : `<span aria-current="page">${esc(n)}</span>`).join('<i>›</i>')}</nav>` : ''}
${body}
${cta ? `<section class="cta" id="cta"><figure class="feet"><picture><source media="(max-width:900px)" srcset="/assets/feetsp-480.webp 480w, /assets/feetsp-900.webp 900w" sizes="100vw"><img src="/assets/feet-2400.webp" srcset="/assets/feet-900.webp 900w, /assets/feet-1500.webp 1500w, /assets/feet-2400.webp 2400w" sizes="100vw" width="2400" height="958" alt="桜の小道を並んで歩く、四人のスニーカーの足元" loading="lazy"></picture><figcaption>暮らしのイメージ</figcaption></figure><div class="wrap split"><div><h2>次のお出かけの前に、<wbr>足元を知る。</h2><p>測定会場は日程により異なります。ご予約時にご確認ください。</p></div>
<div class="ctas"><a class="btn big" href="/reservation/">足裏測定を予約する（${yen(M.price)}）</a><a class="telbox" href="${tel}"><small>お電話での予約・相談</small><b>${S.phone}</b><small>${S.hours}</small></a></div></div></section>` : ''}
</main>
<footer class="foot"><div class="wrap"><div class="fgrid"><div><a class="logo" href="/" aria-label="かる足くん トップページ">${logo}</a><p>${S.company}<br>${S.area}<wbr>${S.street}<br><small>測定会場は日程により異なります。</small></p></div>
<nav aria-label="フッターメニュー">${[...nav.slice(0, 4), ['/partner/', '地域・団体の皆さまへ'], nav[4], ['/reservation/', 'ご予約'], ['/privacy/', '個人情報の取り扱い']].map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}${a(S.instagram, 'Instagram')}${S.note ? a(S.note, 'note') : ''}${a(S.aozora, '青空訪問看護ステーション')}</nav></div>
<p class="copy">© ${S.company}</p></div></footer>
${side}
<div class="bar"><a href="${tel}">電話で相談</a><a class="p" href="/reservation/">ご予約</a></div>
${S.ga ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${S.ga}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${S.ga}',{allow_google_signals:false,allow_ad_personalization_signals:false})</script>` : ''}
<script src="/site.js?v=${ver}" defer></script></body></html>`;
  pages.push({ url, index }); const out = url === '/404' ? '404.html' : path.join(url, 'index.html');
  fs.mkdirSync(path.dirname(R('public', out)), { recursive: true }); fs.writeFileSync(R('public', out), html);
}
const hero = (h1, lead, k) => `<section class="ptitle"><div class="wrap">${k ? `<p class="eyebrow">${k}</p>` : ''}<h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></section>`;

const prices = () => { const [m, ...o] = S.services, y = s => `<p class="yen"><b>${s.price.toLocaleString('ja-JP')}</b>円<small>税込${s.minutes ? `・約${s.minutes}分` : ''}</small></p>`;
  return `<div class="prices"><article class="pm" id="${m.id}"><p class="who">${m.lead}</p><h3>${m.label}</h3>${y(m)}<p>${m.text}</p><a class="btn big" href="/reservation/">測定を予約する</a></article><div class="po">${o.map(s => `<article id="${s.id}"><p class="who">${s.lead}</p><h3>${s.label}</h3>${y(s)}<p>${s.text}</p><a class="more" href="/contact/">${s.label}について相談する</a></article>`).join('')}</div></div><p class="note">商品・追加サービスの利用はご自身でお選びいただけます。</p>`; };
const flow = `<ol class="flow"><li><div><h3>ご予約</h3><p>WEBまたはお電話</p></div></li><li><div><h3>ご来場・測定</h3><p>当日の会場をご確認ください</p></div></li><li><div><h3>結果説明・アドバイス</h3><p>日々の足元ケアのヒント</p></div></li></ol>`;
const know = `<ul class="checks"><li>足裏の接地・重心</li><li>左右のバランス</li><li>立ち方・歩き方の確認</li><li>靴や中敷き選びの参考</li></ul>`;
const two = `<div class="two"><div class="card pad"><p class="kind g">日々の健康づくり</p><h3>かる足くん</h3><p>歩行・足元のケア。足裏測定、靴や中敷きの相談、地域の健康講座。</p><a class="more" href="/service/">サービスを見る</a></div><div class="card pad"><p class="kind">在宅療養を支える</p><h3>青空訪問看護ステーション</h3><p>在宅での看護・リハビリ。ご利用条件やお問い合わせ先は、かる足くんとは異なります。</p>${a(S.aozora, '公式サイトへ', 'more')}</div></div>`;
const W = '(max-width:900px) 92vw, 560px';
const picMeasure = () => pic('measure', '画面に映した足裏の測定結果を指し示しながら説明する様子', W, '測定・説明のイメージ');
const picCare = () => pic('care', '看護師が年配の女性と笑顔で話しているイラスト', W, '看護・ケアのイメージ');
const picCommunity = () => pic('community', '地域の仲間が集まり、談笑しながら歩く様子', W, '地域活動のイメージ');

// イベント（date を過ぎたものは「開催レポート」側へ）
const up = events.filter(e => e.date >= today).sort((x, y) => x.date.localeCompare(y.date)), past = events.filter(e => e.date < today).sort((x, y) => y.date.localeCompare(x.date));
const stat = e => e.status === 'cancelled' ? '中止' : e.date < today ? '終了' : e.status === 'full' ? '満席' : '受付中';
const evcard = e => `<a class="card pad" href="/events/${e.slug}/"><p class="kind">${jdate(e.date)} ${esc(e.time)}｜${stat(e)}</p><h3>${esc(e.title)}</h3><p>${esc(e.venue)}</p></a>`;

fs.rmSync(R('public'), { recursive: true, force: true }); fs.cpSync(R('static'), R('public'), { recursive: true });

// トップ（id は現行サイトのアンカーと互換）
const feat = (s, k, cls, t, sizes) => { const p = post(s); return `<a class="ft ${cls}" href="/journal/${s}/">${pic(k, p.alt, sizes, '')}<div class="ft-t"><h3>${t.map(x => `<span>${x}</span>`).join('')}</h3><p>${esc(p.description)}</p></div></a>`; };
// HERO（content/hero.json）。2枚目以降の写真は site.js が後から読み込む
const heroSlider = () => { const n = HV.slides.length, ss = (k, ws) => ws.map(w => `/assets/${k}-${w}.webp ${w}w`).join(', ');
  return `<section class="hv" data-hero data-seconds="${HV.seconds}" aria-roledescription="スライドショー" aria-label="かる足くんのご案内">
<div class="hv-pics">${HV.slides.map((h, i) => { const d = i ? 'data-' : ''; return `<figure class="hv-pic hv-${h.id}${i ? '' : ' on'}" data-i="${i}"${i ? ' aria-hidden="true"' : ''}><picture><source media="(max-width:1180px)" ${d}srcset="${ss(h.imageSp, [480, 900])}" sizes="100vw"><img ${d}src="/assets/${h.image}-1600.webp" ${d}srcset="${ss(h.image, [1000, 1600, 2200])}" sizes="96vw" width="1600" height="900" alt="${esc(h.alt)}"${i ? '' : ' fetchpriority="high"'}></picture></figure>`; }).join('')}<p class="hv-cap">イメージ写真</p></div>
<div class="hv-body"><p class="hv-area">上三川町・下野市と近隣の<b>足裏測定</b></p>
<div class="hv-heads" aria-live="off">${HV.slides.map((h, i) => { const T = i ? 'h2' : 'h1'; return `<div class="hv-copy${i ? '' : ' on'}" data-i="${i}" data-id="${h.id}" role="group" aria-roledescription="スライド" aria-label="${i + 1}枚目（全${n}枚） ${h.theme}"${i ? ' aria-hidden="true" inert' : ''}><${T}>${h.title.map(t => `<span>${t}</span>`).join('')}</${T}><p>${h.text.map(t => `<span>${esc(t).replace(/([、。])(?=.)/g, '$1<wbr>')}</span>`).join('')}</p>${h.article ? `<a class="more" href="/journal/${h.article}" data-theme="${h.id}">この話の読みもの</a>` : ''}</div>`; }).join('')}</div>
<div class="hv-act"><p class="tl">${S.tagline.replace('楽に、', '楽に、<br class="pc">')}</p><p class="sub">理学療法士・看護師が、<wbr>日々の足元をサポート</p><a class="btn big" href="/service/" data-cta="hero">足裏測定について　${yen(M.price)}</a><p class="note">税込・測定のみのご利用も歓迎</p></div>
<div class="hv-ctl" role="group" aria-label="スライドの操作" hidden><button type="button" data-go="-1" aria-label="前のスライド"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>${HV.slides.map((h, i) => `<button type="button" class="dot" data-to="${i}" aria-label="${i + 1}枚目：${h.theme}"${i ? '' : ' aria-current="true"'}><i></i></button>`).join('')}<button type="button" data-go="1" aria-label="次のスライド"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="pp" data-play><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg><span>停止</span></button></div></div></section>`; };
const empathy = () => `<section class="emp" id="trouble"><div class="wrap"><h2>こんなこと、<br>いつの間にか<wbr>当たり前になって<wbr>いませんか？</h2>
<ul class="emps">${HV.cards.map(c => { const body = `<img src="/assets/${c.image}-760.webp" srcset="/assets/${c.image}-400.webp 400w, /assets/${c.image}-760.webp 760w" sizes="(max-width:900px) 46vw, 400px" width="760" height="570" alt="${esc(c.alt)}" loading="lazy" decoding="async"><p>${esc(c.text).replace(/、/g, '、<wbr>')}</p>`; return `<li>${c.article ? `<a href="/journal/${c.article}" data-theme="${c.theme}">${body}<span class="more">読みものへ</span></a>` : body}</li>`; }).join('')}</ul>
<div class="emp-e"><div><h3>身体のケアに、<wbr>足元という新しい視点を。</h3><p>毎日使っている自分の足。専門職と一緒に、その特徴を知ることから始めてみませんか。</p></div><a class="btn big" href="/service/" data-cta="empathy">足裏測定について　${yen(M.price)}</a></div>
<p class="note">写真は人物設定を用いたイメージです。足裏測定は、診断や治療、いま受けているケアに代わるものではありません。症状が続く場合は、医療機関にご相談ください。</p></div></section>`;
const jr = ['check-your-shoes', 'small-promise', 'walking-day-prep'].map(post);
page({ url: '/', title: 'かる足くん（かるあしくん）｜上三川町・下野市の足裏測定と靴選び', desc: `栃木県上三川町・下野市・宇都宮市など近隣で、50代からの足元を見直す足裏測定。理学療法士・看護師が、靴選びや歩き方の相談をお受けします。足裏測定カウンセリングは${yen(M.price)}（税込）、測定だけでも歓迎です。`, body: `
${heroSlider()}
${empathy()}
<section class="motto"><div class="wrap"><p class="mt-v"><span>働くために。</span><span>楽しむために。</span><span>自分らしく<wbr>暮らすために。</span></p><p class="mt-t">かる足くん（かるあしくん）は、看護師・理学療法士の知識と経験を生かし、日々の足元と歩行を支える、地域のサービスです。上三川町や下野市・宇都宮市など近隣で、50代からの「これからも歩きたい」を応援しています。</p></div></section>
<section class="spread"><div class="wrap sp-h"><h2>次は、みんなで<wbr>どこへ行こう？</h2><a class="more" href="/journal/">読みものをすべて見る</a></div>
<div class="sp sp1">${feat('next-trip', 'tabi', 'lg', ['次の女子旅、', 'どこに行こう？'], '(max-width:900px) 90vw, 60vw')}${feat('lunch-after-walk', 'lunchp', 'sm', ['歩いた先には、', 'ご褒美ランチ。'], '(max-width:900px) 60vw, 24vw')}</div>
<div class="sp sp2">${feat('flowers-this-year', 'flower', 'lg', ['今年も一緒に、', 'あの花を見に。'], '(max-width:900px) 90vw, 60vw')}${feat('views-to-see', 'naturep', 'sm', ['まだまだ、', '見たい景色がある。'], '(max-width:900px) 60vw, 24vw')}</div><p class="wrap note">写真は暮らしのイメージです。</p></section>
<section class="essay" id="about"><span id="staff"></span>${pic('care', '看護師が年配の女性と笑顔で話しているイラスト', '(max-width:900px) 100vw, 52vw', '看護・ケアのイメージ')}<div class="es-t"><h2><span>医療の現場から、</span><span>地域の日常へ。</span></h2><p class="es-b">看護の現場で、多くの方の「住み慣れた場所で、自分らしく暮らしたい」という想いに向き合ってきました。歩ける今を大切に。専門職として培った知識を、地域の皆さまの暮らしに役立てたいと考えています。</p><div class="es-s"><p>${S.company} 代表取締役<br><b>${S.representative}</b></p><a class="more" href="/about/">私たちの想いを読む</a></div></div></section>
<section class="ink" id="why"><div class="ink-t"><h2>データで知る、<wbr>あなたの足の特徴。</h2><p>Foot Checkerの測定結果を見ながら、専門職があなたの足元と日々の生活について一緒に考えます。</p>${know}<p class="note">診断や治療を行うものではなく、効果を保証するものではありません。</p><a class="more" href="/service/">測定について詳しく</a></div>${pic('measure', '画面に映した足裏の測定結果を指し示しながら説明する様子', '(max-width:900px) 100vw, 55vw', '測定・説明のイメージ')}</section>
<section id="menu"><div class="wrap"><div class="hd"><h2>まずは、足のことを<wbr>知るところから。</h2><p>ご自身の希望に合わせて、必要なサポートをお選びいただけます。</p></div>${prices()}<div id="flow" class="flow-w"><span id="access"></span><h2 class="h2s">ご利用の流れ</h2>${flow}<p class="note">会場は上三川町内・近隣エリアで、日程により異なります。</p></div></div></section>
<section class="health-s"><div class="wrap"><div class="hd"><h2>足元から、<wbr>毎日の健康づくり。</h2><p>身体の状態に合わせて、日々の足元に気を配りましょう。</p></div><div class="health">${[['flow', '循環・むくみ', '日々の動き', 'circulation'], ['joint', '筋力・関節', '身体に合った活動', 'joint'], ['shoe', '疲労・快適さ', '足や靴の負担', 'comfort'], ['skin', '皮膚の保護', '靴擦れや圧迫', 'skin'], ['sole', '転倒への備え', '足元の安定', 'safety'], ['walk', '外出・自立', '趣味や交流', 'outing']].map(([i, t, s, h]) => `<a href="/journal/foot-health/#${h}">${icon(i)}<h3>${t}</h3><p>${s}</p></a>`).join('')}</div><p class="note">一般的な健康情報です。感じ方や変化には個人差があります。痛み、腫れ、しびれが続く場合は医療機関にご相談ください。</p></div></section>
<section class="local">${pic('community', '地域の仲間が集まり、談笑しながら歩く様子', '100vw', '地域活動のイメージ')}<div class="lc-t"><h2>地域で、もっと<wbr>楽しく歩こう。</h2><p>老人会、地域サロン、ウォーキング活動など、地域の皆さまと一緒に日々の健康づくりを考えます。</p>${up.length ? up.slice(0, 2).map(evcard).join('') : '<p class="info"><b>開催予定</b>開催情報は決まり次第お知らせします。</p>'}<div class="btns"><a class="btn" href="/partner/">地域・団体の皆さまへ</a><a class="btn line" href="/events/">開催予定を見る</a></div></div></section>
<section class="read"><div class="wrap"><div class="hd"><h2>暮らしと足元の<wbr>読みもの。</h2></div><div class="rd"><a class="rd-l" href="/journal/${jr[0].slug}/">${pic(jr[0].image, jr[0].alt, '(max-width:900px) 92vw, 700px', '')}<h3>${ttl(jr[0].title)}</h3><p>${esc(jr[0].description)}</p></a><div class="rd-r">${jr.slice(1).map(p => `<a href="/journal/${p.slug}/">${pic(p.image, p.alt, '(max-width:900px) 40vw, 220px', '')}<div><h3>${ttl(p.title)}</h3><p>${esc(p.description)}</p></div></a>`).join('')}<div class="btns"><a class="btn line" href="/journal/">読みものをもっと見る</a>${a(S.instagram, 'Instagramで活動を見る', 'btn line')}${S.note ? a(S.note, 'noteで想いを読む', 'btn line') : ''}</div></div></div></div></section>
<section class="pair"><div class="wrap split"><div><h2>歩ける今も、<br>その先の暮らしも。</h2><p>${S.company}は、自分らしく暮らせる地域を目指しています。</p></div>${two}</div></section><span id="contact"></span>` });

// 私たちの想い
page({ url: '/about/', title: '私たちの想い・専門職の紹介｜かる足くん（上三川町）', desc: '医療と看護の経験を、日常の健康づくりへ。栃木県上三川町でかる足くん（かるあしくん）を運営するINfinity株式会社の考え方と、理学療法士・看護師のご紹介。', crumbs: [['', '私たちの想い']], body: hero('医療と看護の経験を、<wbr>日常の健康づくりへ。', 'かる足くんは、看護師と理学療法士が関わる、地域の足元ケアの取り組みです。', '私たちの想い') + `
<section class="white"><div class="wrap split top">${picCare()}<div class="prose"><h2>歩ける今を、大切に</h2><p>私たちは、看護やリハビリの現場で、さまざまな方の暮らしと向き合ってきました。</p><p>歩くことは、どこかへ移動するだけではありません。買い物に行くこと、家族に会うこと、好きな景色を見に行くこと。その一つひとつが、その人らしい生活につながっています。</p><p>足の状態や履いている靴を知ることが、自分の身体に向き合うきっかけになるかもしれません。かる足くんでは、足裏測定で得られる情報を一緒に見ながら、日々の歩行や靴選びのヒントをお伝えします。</p><p>地域の皆さまが、好きなことを長く楽しめるように。足元から、できることを一緒に考えていきます。</p></div></div></section>
<section><div class="wrap"><div class="hd"><h2>かる足くんの方法</h2></div><ol class="steps"><li><h3>足の特徴を確認する</h3><p>Foot Checkerで、足裏の接地や重心のかかり方を見ます。</p></li><li><h3>暮らしの話を聞く</h3><p>よく行く場所、履いている靴、これから出かけたいところを伺います。</p></li><li><h3>一人ひとりに合わせて伝える</h3><p>結果と暮らしの両方から、靴や歩行のヒントをお話しします。</p></li><li><h3>希望に応じて続ける</h3><p>個別指導やアフターケアは、ご希望の方だけにご案内します。</p></li></ol></div></section>
<section class="sage" id="staff"><div class="wrap"><div class="hd"><h2>関わる専門職</h2></div><div class="staff"><div class="card pad"><p class="kind">${S.company} 代表取締役</p><h3>${S.representative}<small>（${S.representativeKana}）</small></h3><p>${S.representativeQualifications.join('・')}</p></div><div class="card pad"><p class="kind">足裏測定・歩行の相談</p><h3>理学療法士</h3><p>測定結果の説明と、靴や歩行についてのアドバイスを担当します。</p></div><div class="card pad"><p class="kind">日々のケアの相談</p><h3>看護師</h3><p>看護の経験を生かし、足元と暮らしの相談をお受けします。</p></div></div></div></section>
<section class="sky"><div class="wrap"><div class="hd"><h2>ひとつの想い、<wbr>二つの役割</h2><p>かる足くんは日々の健康づくり、青空訪問看護ステーションは必要に応じた在宅療養の支援です。目的も利用条件も異なる、別々のサービスです。</p></div>${two}<div class="btns"><a class="btn" href="/service/">まずは測定について知る</a></div></div></section>` });

// サービス
page({ url: '/service/', title: `足裏測定${yen(M.price)}｜上三川町・下野市で理学療法士に相談｜かる足くん`, desc: `上三川町・下野市・宇都宮市など近隣で受けられる足裏測定カウンセリング${yen(M.price)}（税込）。理学療法士が結果を説明し、靴やインソール選びの参考をお伝えします。料金、ご利用の流れ、よくある質問。`, crumbs: [['', '足裏測定・料金']], ld: [...S.services.map(s => ({ '@type': 'Service', name: s.label, description: s.text, provider: { '@type': 'Organization', name: S.company }, areaServed: AREA, offers: { '@type': 'Offer', price: s.price, priceCurrency: 'JPY' } })), { '@type': 'FAQPage', mainEntity: S.faq.map(([q, t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })) }], body: hero('データで知る、<wbr>あなたの足の特徴。', `足裏測定カウンセリングは${yen(M.price)}（税込）。測定だけのご利用も歓迎です。`, '足裏測定・料金') + `
<section class="sky"><div class="wrap split">${picMeasure()}<div><h2>測って、見て、<wbr>一緒に考える</h2><p>Foot Checkerで足裏の状態を確認し、理学療法士が結果を説明します。足裏の接地や重心のかかり方を手がかりに、靴や歩き方について一緒に考えます。</p>${know}<p class="note">歩き方は観察などと組み合わせて確認する場合があります。機器だけで不調の原因を断定することはありません。</p></div></div></section>
<section><div class="wrap"><div class="hd"><h2>料金</h2></div>${prices()}</div></section>
<section class="peach"><div class="wrap"><div class="hd"><h2>ご利用の流れ</h2></div>${flow}</div></section>
<section class="white"><div class="wrap narrow"><div class="hd"><h2>よくある質問</h2></div>${S.faq.map(([q, t]) => `<details class="faq"><summary>${q}</summary><p>${t}</p></details>`).join('')}<div class="info2"><h3>ご利用の前に</h3><ul><li>感じ方や変化には個人差があり、効果を保証するものではありません。</li><li>医療機関での診断・治療の代わりになるものではありません。痛み、腫れ、しびれが続く場合は医療機関にご相談ください。</li><li>継続のご利用や商品の購入は任意です。</li></ul></div></div></section>` });

// 地域活動
page({ url: '/events/', title: '上三川町・下野市の健康講座・足裏測定会｜かる足くん', desc: '上三川町・下野市・宇都宮市など近隣の老人会、地域サロン、歩こう会などでの健康講座・足裏測定会の開催予定と開催レポート。', crumbs: [['', '地域活動']], body: hero('地域で、もっと<wbr>楽しく歩こう。', '老人会、地域サロン、ウォーキング活動など、地域の皆さまと一緒に日々の健康づくりを考えます。', '地域活動・健康講座') + `
<section class="sage"><div class="wrap split top"><div><h2>開催予定</h2>${up.length ? up.map(evcard).join('') : '<p class="info">現在ご案内できる開催予定はありません。決まり次第、このページでお知らせします。</p>'}<h2 class="mt">開催レポート</h2>${past.length ? past.map(evcard).join('') : '<p class="info">レポートは、活動の実施後に掲載します。</p>'}</div>${picCommunity()}</div></section>
<section><div class="wrap"><div class="hd"><h2>たとえば、こんな講座</h2><p>ご相談いただける企画の例です。開催予定ではありません。</p></div><ul class="ideas"><li>いつまでも自分の足で歩くためのミニ講座</li><li>健康づくりを始める前の足元チェック</li><li>ウォーキングを楽しむための靴選び講座</li><li>地域サロンでの足裏測定会</li></ul><div class="btns"><a class="btn" href="/partner/">団体の方のご相談</a><a class="btn line" href="/journal/walking-day-prep/">みんなで歩く日の準備を読む</a></div></div></section>` });
for (const e of events) page({ url: `/events/${e.slug}/`, title: `${e.title}｜かる足くん`, desc: `${jdate(e.date)} ${e.venue}`, crumbs: [['/events/', '地域活動'], ['', e.title]],
  ld: [{ '@type': 'Event', name: e.title, startDate: e.date, eventStatus: 'https://schema.org/' + (e.status === 'cancelled' ? 'EventCancelled' : 'EventScheduled'), location: { '@type': 'Place', name: e.venue, address: e.address }, organizer: { '@type': 'Organization', name: e.host || S.company } }],
  body: hero(esc(e.title), `${jdate(e.date)} ${esc(e.time)}｜${stat(e)}`, '地域活動') + `<section class="white"><div class="wrap narrow prose">${e.body ? md(e.body) : ''}<dl class="dl">${[['主催・協力', e.host], ['会場', e.venue], ['住所・アクセス', e.address], ['対象', e.target], ['定員', e.capacity], ['費用', e.fee], ['参加方法', e.apply], ['締切', e.deadline], ['中止時の連絡', e.cancel], ['注意事項', e.notes]].filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${stat(e) === '受付中' ? `<a class="btn" href="${tel}">電話で問い合わせる</a>` : `<p class="info">このイベントの受付は行っていません（${stat(e)}）。</p>`}</div></section>` });

// 団体
page({ url: '/partner/', title: '老人会・サロン向け 出張健康講座と足裏測定会｜上三川町・下野市', desc: '上三川町・下野市・宇都宮市など近隣の老人会、地域サロン、歩こう会、自治体、企業の皆さまへ。足元の健康講座・足裏測定会・紹介カードのご相談。', crumbs: [['', '地域・団体の皆さまへ']], cta: false, body: hero('地域の健康づくりに、<wbr>足元の専門知識を。', '健康講座、歩こう会、老人会、地域サロンなど、皆さまの活動に合わせた足元の健康づくりをご提案します。看護師・理学療法士の知識を生かし、参加者の暮らしに役立つ学びと体験を一緒に考えます。', '地域・団体の皆さまへ') + `
<section class="white"><div class="wrap"><div class="hd"><h2>ご相談いただける内容</h2></div><div class="tbl" role="region" aria-label="連携内容の表" tabindex="0"><table><thead><tr><th>団体・場所</th><th>内容の例</th><th>めざすこと</th></tr></thead><tbody>${[['老人会・地域サロン', '足元の健康講座、体験会', '会員の健康意識と交流'], ['健診・保健指導', '運動を始める方への足元情報、相談のご案内', '安心して活動を始めるきっかけ'], ['ウォーキング・姿勢教室', '靴・歩行のミニ講座', '活動の楽しみと継続'], ['自治体・健康イベント', '講座、啓発ブース', '地域の健康づくり'], ['公園・ハイキング案内所', '体験会、紹介カードの設置', '外出を楽しむ方への情報'], ['薬局・医療関連施設・企業', '勉強会、紹介カード、出張相談', '日常生活に役立つ情報']].map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div></div></section>
<section class="sage"><div class="wrap split top"><div><h2>ご相談の際に<wbr>伺うこと</h2><ul class="plain"><li>団体名とご担当者名、ご連絡先</li><li>ご希望の内容（講座・測定会・紹介カード・その他）</li><li>希望時期と場所（決まっていれば）</li><li>参加予定人数（決まっていれば）</li></ul><p class="note">費用や派遣の可否は、内容に応じて個別にご相談します。健診結果や参加者の個人情報はお送りにならないでください。</p></div><div class="card pad"><h3>団体の方のお問い合わせ</h3><p>まずはお電話でご相談ください。</p><a class="btn" href="${tel}">${S.phone} に電話する</a><p class="note">受付：${S.hours}</p>${a(S.contactForm, 'お問い合わせフォームを使う', 'more')}</div></div></section>` });

// 読みもの
const cats = [...new Set(posts.map(p => p.category))];
page({ url: '/journal/', title: '50代からの靴選び・歩く暮らしの読みもの｜かる足くん', desc: '50代からのお出かけと足元の話。旅、ランチ、季節の花、靴の見直し。友人と楽しむお出かけと、足元にまつわる短い読みもの。', crumbs: [['', '暮らしと足元の読みもの']], body: hero('暮らしと足元の<wbr>読みもの。', '友人とのお出かけのこと、靴のこと、足元のこと。') + `<section><div class="wrap"><div class="filter" role="group" aria-label="カテゴリで絞り込む" hidden><button aria-pressed="true" data-c="">すべて</button>${cats.map(c => `<button aria-pressed="false" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div><h2 class="vh">記事一覧</h2><div class="posts">${posts.map(p => card(p).replace('<a ', `<a data-cat="${esc(p.category)}" `)).join('')}</div><p class="note">写真は暮らしのイメージです。</p></div></section>` });
posts.forEach((p, i) => { const img = `/assets/${p.image}-${IMG[p.image][2].at(-1)}.webp`;
  page({ url: `/journal/${p.slug}/`, title: `${p.seoTitle || p.title}｜かる足くん`, desc: p.seoDescription || p.description, index: p.noindex !== 'true', type: 'article', image: img, crumbs: [['/journal/', '読みもの'], ['', p.title]],
    ld: [{ '@type': 'Article', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date, image: S.siteUrl + img, author: { '@type': 'Organization', name: S.brand }, publisher: { '@type': 'Organization', name: S.company }, mainEntityOfPage: `${S.siteUrl}/journal/${p.slug}/` }],
    body: `<article class="art"><div class="wrap narrow">${tag(p.category)}<h1>${esc(p.title).replace(/([、。？])/g, '$1<wbr>')}</h1><p class="meta"><time datetime="${p.date}">${jdate(p.date)}</time>${p.supervisor ? `　監修：${esc(p.supervisor)}` : ''}</p>${pic(p.image, p.alt, '(max-width:800px) 92vw, 760px', 'イメージ', true)}<div class="prose">${p.html}</div><p class="share"><button class="btn line" data-share hidden>この記事を友人に知らせる</button><span role="status"></span></p><p class="info">かる足くんは栃木県上三川町・下野市・宇都宮市など近隣で、足裏測定や日々の足元の相談を行っています。<a href="/service/">足裏測定について</a></p></div></article><section class="sky"><div class="wrap"><div class="hd"><h2>ほかの読みもの</h2></div><div class="posts">${[1, 2, 3].map(n => card(posts[(i + n) % posts.length])).join('')}</div></div></section>` }); });

// 予約・問い合わせ・個人情報
page({ url: '/reservation/', title: '足裏測定のご予約（WEB・電話）｜上三川町・下野市｜かる足くん', desc: `上三川町・下野市・宇都宮市など近隣で受けられる足裏測定カウンセリング${yen(M.price)}（税込）のWEB予約・電話予約。`, crumbs: [['', 'ご予約']], cta: false, body: hero('ご予約', `足裏測定カウンセリング：<b>${yen(M.price)}</b>（税込）`) + `
<section class="white"><div class="wrap"><div class="two wide"><div class="card pad"><h2>WEBで予約</h2><p>空いている日時を選んでお申し込みいただけます。外部の予約サイト「TimeRex」に移動します。</p>${a(S.booking, 'WEB予約へ進む', 'btn big')}<p class="note">ご予約は、TimeRexの完了画面または通知が届いた時点で確定します。来場時刻など、予約画面の案内もあわせてご確認ください。</p></div><div class="card pad"><h2>電話で予約・相談</h2><p>WEBでの操作が難しい方、会場を確かめてから予約したい方もお気軽に。</p><a class="btn big line" href="${tel}">${S.phone}</a><p class="note">受付：${S.hours}</p></div></div>
<div class="info2"><h3>ご予約の前に</h3><ul><li>会場は上三川町内・近隣エリアで、日程により異なります。予約画面かお電話でご確認ください。</li><li>個別指導（${yen(svc('individual').price)}・約60分）とアフターケア（${yen(svc('aftercare').price)}・約40分）をご希望の方は、お電話でご相談ください。</li><li>痛みや腫れ、しびれが続く場合は、先に医療機関にご相談ください。</li></ul></div></div></section>` });
page({ url: '/contact/', title: 'お問い合わせ｜かる足くん（上三川町の足裏測定）', desc: 'ご自身の足のこと、ご家族のこと、団体・出張講座のご相談窓口。', crumbs: [['', 'お問い合わせ']], cta: false, body: hero('お問い合わせ', 'ご相談の内容に合わせてご案内します。') + `
<section class="white"><div class="wrap"><div class="staff"><div class="card pad"><h2 class="h3">自分の足・サービスのこと</h2><p>測定の内容、料金、個別指導やアフターケアのご相談。</p><a class="more" href="/service/">料金とよくある質問</a></div><div class="card pad"><h2 class="h3">ご家族・その他のこと</h2><p>「親に勧めてみたい」など、ご家族からのお問い合わせ。</p><a class="more" href="/about/">運営と専門職について</a></div><div class="card pad"><h2 class="h3">団体・イベント・出張講座</h2><p>老人会、サロン、企業、自治体などの企画のご相談。</p><a class="more" href="/partner/">地域・団体の皆さまへ</a></div></div>
<div class="two wide mt"><div class="card pad"><h2>電話で問い合わせる</h2><a class="btn big" href="${tel}">${S.phone}</a><p class="note">受付：${S.hours}</p></div><div class="card pad"><h2>フォームで問い合わせる</h2>${a(S.contactForm, 'お問い合わせフォームへ', 'btn big line')}<p class="note">かる足くんの既存サイト（karuashi.jp）のフォームに移動します。</p></div></div>
<div class="info2"><h3>お願い</h3><p>診断・緊急相談の窓口ではありません。詳しい健康情報や検査結果、保険情報などは入力しないでください。急な症状がある場合は、医療機関や救急の相談窓口をご利用ください。</p></div></div></section>` });
page({ url: '/privacy/', title: '個人情報の取り扱い｜かる足くん', desc: 'このサイトでの情報の取り扱いについて。', crumbs: [['', '個人情報の取り扱い']], cta: false, body: hero('個人情報の取り扱い') + `<section class="white"><div class="wrap narrow prose"><h2>このサイトで取得する情報</h2><p>このサイトには入力フォームがなく、お名前や連絡先などを直接お預かりすることはありません。${S.ga ? 'アクセス解析のためにGoogle アナリティクスを使用し、Cookieを通じて閲覧ページやボタンの利用状況などを取得します。お名前、連絡先、病歴、測定結果などの健康情報は送信しません。広告の配信には使用していません。' : 'アクセス解析や広告のためのCookieも使用していません。'}</p><h2>予約・お問い合わせ</h2><p>WEB予約は外部の予約サービス「TimeRex」で、お問い合わせフォームは${S.company}が運営する既存サイト（karuashi.jp）で受け付けています。入力された情報の取り扱いは、それぞれのサイトの案内をご確認ください。</p><p>${a(S.currentPrivacy, 'karuashi.jp のプライバシーポリシーを確認する')}</p><h2>外部サービスの利用</h2><p>サイトの配信にGoogleのFirebase Hosting、文字の表示にGoogle Fontsを利用しています。表示の際に、IPアドレスなどの通信情報がGoogleに送信されます。</p><h2>お問い合わせ先</h2><p>${S.company}（かる足くん）<br>電話：<a href="${tel}">${S.phone}</a>（${S.hours}）</p></div></section>` });
page({ url: '/404', title: 'ページが見つかりません｜かる足くん', desc: 'お探しのページは見つかりませんでした。', index: false, cta: false, body: hero('ページが見つかりません', 'ページが移動したか、URLが変わった可能性があります。') + `<section class="white"><div class="wrap btns"><a class="btn" href="/">トップページへ</a><a class="btn line" href="/service/">足裏測定・料金</a><a class="btn line" href="/journal/">読みもの</a></div></section>` });

fs.writeFileSync(R('public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter(p => p.index).map(p => `<url><loc>${S.siteUrl}${p.url}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(R('public/robots.txt'), `User-agent: *\nAllow: /\n${S.noindex ? '' : `Sitemap: ${S.siteUrl}/sitemap.xml\n`}`);
console.log(`${pages.length}ページを生成しました（noindex: ${S.noindex}）`);
