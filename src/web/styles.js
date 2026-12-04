// Styly stránky – beze změny z n8n (plus .search-js pro hledání bez serveru).
const css = [
  ':root{--ink:#2B3A55;--muted:#5E6B82;--blue:#D6E7FF;--blueD:#2F5DA8;--yel:#FFF0B3;--yel2:#FFD24D;--shadow:0 6px 20px rgba(70,105,170,.13)}',
  '*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:70px}',
  'body{margin:0;font-family:Nunito,system-ui,sans-serif;color:var(--ink);line-height:1.55;background:linear-gradient(180deg,#E6F0FF 0,#FFFBEA 360px,#FFFBEA 100%)}',
  '.demo{background:var(--blueD);color:#fff;text-align:center;font-size:.82rem;font-weight:700;padding:6px 10px}',
  'header.top{text-align:center;padding:18px 16px 14px}',
  '.brand{display:flex;align-items:center;justify-content:center;gap:12px}',
  'h1{font-family:Quicksand,Nunito,sans-serif;font-weight:700;font-size:2.3rem;margin:0;color:var(--blueD);letter-spacing:.5px}',
  '.tag{margin:0;color:#8A6D00;font-weight:700;font-size:.98rem}',
  '.edition{display:inline-block;margin-top:10px;background:var(--yel);padding:5px 16px;border-radius:999px;font-weight:800;font-size:.88rem;box-shadow:0 2px 8px rgba(242,184,37,.25)}',
  'nav.nav{position:sticky;top:0;z-index:20;display:flex;gap:8px;overflow-x:auto;white-space:nowrap;padding:10px 12px;background:rgba(255,255,255,.93);backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(70,105,170,.12);scrollbar-width:none}',
  'nav.nav::-webkit-scrollbar{display:none}',
  'nav.nav a{flex:0 0 auto;text-decoration:none;color:var(--ink);background:var(--blue);padding:7px 15px;border-radius:999px;font-weight:800;font-size:.9rem}',
  'nav.nav a.alt{background:var(--yel)}nav.nav a:hover{filter:brightness(.96)}',
  '@media(min-width:960px){nav.nav{justify-content:center}}',
  'main{max-width:1120px;margin:0 auto;padding:6px 14px 30px}',
  '.sec{margin-top:28px}',
  '.sec h2{font-family:Quicksand,Nunito,sans-serif;font-size:1.5rem;margin:0 0 12px;display:flex;align-items:center;gap:12px}',
  '.dot{width:14px;height:14px;border-radius:50%;background:var(--yel2);box-shadow:0 0 0 5px var(--yel)}',
  '.grid{display:grid;grid-template-columns:1fr;gap:14px}',
  '@media(min-width:640px){.grid{grid-template-columns:repeat(2,1fr)}}@media(min-width:1000px){.grid{grid-template-columns:repeat(3,1fr)}}',
  '.card{background:#fff;border-radius:22px;box-shadow:var(--shadow);overflow:hidden;display:flex;flex-direction:column;border:1px solid #EEF3FB}',
  '.thumb svg{display:block;width:100%;height:140px}',
  '.cb{padding:12px 16px 14px;display:flex;flex-direction:column;gap:7px;flex:1}',
  '.tags{display:flex;gap:6px;flex-wrap:wrap}.tags span{font-size:.72rem;font-weight:800;padding:2px 10px;border-radius:999px;letter-spacing:.3px}',
  '.lang{background:var(--blue);color:#24508F}.new{background:#FFE08A;color:#6E5100}.lvl{background:#DDF3E4;color:#2E6B45}.aiS{background:#EEE6FF;color:#5B3FA0}',
  '.card h3{font-size:1.08rem;line-height:1.35;margin:0}.card h3 a{color:var(--ink);text-decoration:none}.card h3 a:hover{color:var(--blueD);text-decoration:underline}',
  '.sum{margin:0;color:#3B4862;font-size:.96rem}',
  'details.tr{background:#FFF7D6;border-radius:14px;padding:6px 12px;font-size:.92rem}details.tr summary{cursor:pointer;font-weight:800;color:#6E5100}details.tr p{margin:6px 0 2px}',
  '.src{margin-top:auto;font-size:.8rem;color:var(--muted);font-weight:700}',
  '.comics{display:grid;grid-template-columns:1fr;gap:16px}@media(min-width:760px){.comics{grid-template-columns:repeat(3,1fr)}}',
  '.comic{background:#fff;border-radius:24px;box-shadow:var(--shadow);padding:12px 12px 16px;text-align:center}.comic svg{display:block;width:100%;height:auto}',
  '.comic h3{margin:10px 0 2px;font-size:1.05rem}.by{color:var(--muted);font-size:.86rem;font-weight:700}.comic .alt{font-style:italic;font-size:.86rem;color:var(--muted);margin:8px 6px 0}',
  '.divider{display:flex;justify-content:center;align-items:flex-end;gap:6px;margin:34px 0 4px}',
  '.stale{background:linear-gradient(135deg,#FFF5C9,#FFFBEA);border-radius:26px;padding:16px;box-shadow:var(--shadow)}.stale.blue{background:linear-gradient(135deg,#E3EEFF,#F4F8FF)}',
  '.lead{margin:-6px 0 12px;color:var(--muted);font-weight:700}',
  '.deals{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.deal{background:#fff;border-radius:16px;padding:10px 12px;font-weight:700}',
  '.price{color:var(--blueD);font-weight:900;font-size:1.12rem}.old{text-decoration:line-through;color:#8D97A8;font-size:.82rem;margin-left:6px}',
  '.btn{display:inline-block;margin-top:14px;background:var(--blueD);color:#fff;text-decoration:none;padding:9px 20px;border-radius:999px;font-weight:800}',
  '.creators{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:760px){.creators{grid-template-columns:repeat(3,1fr)}}',
  '.creator{background:#fff;border-radius:18px;padding:12px 14px}.creator h3{margin:0 0 6px;font-size:1rem;color:var(--blueD)}',
  '.creator ul{list-style:none;padding:0;margin:0}.creator li{padding:7px 0;border-top:1px dashed #E1E7F2;font-size:.93rem}.creator li:first-child{border-top:0}',
  '.creator li a{color:var(--ink);text-decoration:none;font-weight:700}.creator time{display:block;color:var(--muted);font-size:.78rem}',
  '.stats{margin-top:28px;background:#fff;border-radius:18px;padding:12px 16px;font-size:.86rem;color:var(--muted);box-shadow:var(--shadow)}',
  '.arch{margin-top:6px}.arch a{display:inline-block;margin:4px 6px 0 0;padding:2px 10px;border-radius:999px;background:var(--blue);color:#24508F;text-decoration:none;font-weight:700}',
  'footer{text-align:center;padding:22px 16px 40px;color:#8A6D00;font-weight:800}',
].join('');

export const CSS = css +
  '.thumb img{display:block;width:100%;height:160px;object-fit:cover;background:#EEF3FB}' +
  '.notice{margin-top:18px;background:#FFF5C9;border-radius:18px;padding:10px 16px;font-weight:700;box-shadow:var(--shadow)}.notice a{color:var(--blueD)}' +
  '.empty{text-align:center;background:#fff;border-radius:26px;padding:24px 16px;margin-top:24px;box-shadow:var(--shadow)}.empty h2{font-family:Quicksand,Nunito,sans-serif;color:var(--blueD);margin:8px 0 4px}' +
  '.soon{display:flex;align-items:center;gap:12px;background:#fff;border-radius:20px;padding:10px 16px;box-shadow:var(--shadow);color:var(--muted);font-weight:700}.soon p{margin:0}' +
  '.arch .day{margin-top:6px}.arch .dl{display:inline-block;min-width:110px;font-weight:800;color:var(--ink)}.arch a.cur{background:var(--yel2);color:var(--ink)}' +
  '.search{display:flex;gap:8px;margin:4px 0 14px}.search input{flex:1;min-width:0;font:inherit;font-weight:700;padding:10px 16px;border-radius:999px;border:2px solid #F2D77A;background:#fff;color:var(--ink)}' +
  '.search input:focus{outline:none;border-color:var(--blueD)}.search button{font:inherit;font-weight:800;border:0;border-radius:999px;padding:10px 18px;background:var(--blueD);color:#fff;cursor:pointer}' +
  '.result{background:#fff;border-radius:16px;padding:10px 14px;margin-bottom:12px;font-weight:700;box-shadow:var(--shadow)}.result a{color:var(--blueD)}.result.none{background:#FFF0F0}' +
  '.kat{font-family:Quicksand,Nunito,sans-serif;font-size:1.15rem;margin:18px 0 8px;color:var(--blueD)}.kat span{font-size:.8rem;background:var(--blue);border-radius:999px;padding:1px 9px;margin-left:4px;color:#24508F}' +
  '.deals{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}.deal{position:relative;display:flex;flex-direction:column;gap:3px;box-shadow:0 3px 10px rgba(70,105,170,.10)}' +
  '.dn{font-weight:800;line-height:1.3;padding-right:46px}.dq{color:var(--muted);font-size:.8rem;font-weight:600;margin:0}.app{font-size:.82rem;color:#2E6B45;font-weight:800}' +
  '.disc{position:absolute;top:8px;right:8px;background:#FFE08A;color:#6E5100;font-size:.72rem;font-weight:900;border-radius:999px;padding:2px 7px}' +
  '.pg{margin-top:auto;font-size:.76rem;color:var(--blueD);font-weight:700;text-decoration:none}.pg:hover{text-decoration:underline}' +
  'details.more{margin-top:10px}details.more summary{cursor:pointer;font-weight:800;color:var(--blueD);margin-bottom:8px}' +
  '.comic img{display:block;width:100%;height:auto;border-radius:14px;background:#EEF3FB}.comic .ctags{justify-content:center;margin-bottom:10px}' +
  '.creator h3 a{color:var(--blueD);text-decoration:none}.creator h3 a:hover{text-decoration:underline}.creator li a:hover{color:var(--blueD);text-decoration:underline}' +
  '.creator .px{margin:3px 0 0;color:#3B4862;font-size:.86rem;font-weight:400}.creator .nw{font-size:.68rem;font-weight:800;background:#FFE08A;color:#6E5100;border-radius:999px;padding:1px 7px}' +
  '.more-a{display:inline-block;margin-top:8px;background:var(--blue);color:#24508F;text-decoration:none;font-weight:800;font-size:.84rem;padding:4px 12px;border-radius:999px}' +
  '.quiet{margin-top:14px;background:#fff;border-radius:18px;padding:10px 14px;font-size:.9rem;color:var(--muted)}.quiet a{display:inline-block;margin:4px 6px 0 0;padding:2px 10px;border-radius:999px;background:var(--yel);color:var(--ink);text-decoration:none;font-weight:700}' +
  '.comic .older{display:inline-block;margin-top:10px;background:var(--blue);color:#24508F;text-decoration:none;font-weight:800;font-size:.86rem;padding:5px 14px;border-radius:999px}.comic .older:hover{filter:brightness(.96)}';
