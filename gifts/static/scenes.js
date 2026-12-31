// Рисунки: часы, коробка, пейзаж и сцены открытия подарков
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const COLORS = [['#d6362a', '#fff'], ['#ffa02b', '#12284d'], ['#17805a', '#fff'], ['#f5bccb', '#12284d'], ['#fff3d1', '#12284d'], ['#17407f', '#fff']];

const fir = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path fill="#6b3a22" d="M-5-12h10v14h-10z"/><path fill="#17805a" d="M0-100 30-58H16l26 28H-42l26-28h-14zM-50-10h100L22-38h-44z"/><path fill="#fff" d="M0-100 14-80Q5-74 0-80-6-73-14-80zM16-58l12 13q-9 6-15 0-6 7-13 1l3-14z"/></g>`;
const LAND = `<svg class="land" viewBox="0 0 800 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#dcebfb" d="M0 96Q160 30 330 88T800 60V190H0z"/>${fir(90, 92, .7)}${fir(150, 82, .95)}${fir(700, 88, 1)}${fir(640, 90, .65)}
<g transform="translate(400 98)"><path fill="#d6362a" d="M-46-46h92V8h-92z"/><path fill="#fff" d="M-60-42 0-84l60 42-8 8L0-68l-52 34z"/><path fill="#ffa02b" d="M-30-28h22v20h-22zM8-28h22v20H8z"/></g><path fill="#fff" d="M0 128Q200 84 420 120T800 104V190H0z"/></svg>`;

function dialSvg(groups, angle = 0) {
  const n = groups.length, c = 200, R = 158, pt = (a, r) => [c + r * Math.sin(a * Math.PI / 180), c - r * Math.cos(a * Math.PI / 180)].map((v) => v.toFixed(1)).join(' ');
  const step = 360 / n;
  const sectors = groups.map((g, i) => {
    const [bg, fg] = g.done ? ['#c9d9ec', '#4c6389'] : COLORS[i % COLORS.length];
    const mid = (i + .5) * step, [px, y] = pt(mid, n > 4 ? 106 : 98).split(' ').map(Number), x = n > 4 ? 200 + (px - 200) * (Math.abs(y - 200) > 40 ? 1.2 : 1) : px;
    const words = g.name.split(/ и /.test(g.name) ? / (?=и )/ : ' '), longest = Math.max(...words.map((w) => w.length));
    const size = Math.min(n > 4 ? 23 : 28, (n > 4 ? 108 : 122) / longest / .58);
    return `<path d="M200 200L${pt(i * step, R)}A${R} ${R} 0 0 1 ${pt((i + 1) * step, R)}z" fill="${bg}"/>` +
      words.map((w, k) => `<text x="${x}" y="${y + 8 + (k - (words.length - 1) / 2) * size * 1.1 - (g.done ? 8 : 0)}" font-size="${size}" fill="${fg}">${esc(w)}</text>`).join('') +
      (g.done ? `<text x="${x}" y="${y + 24 + (words.length - 1) * size * .55}" font-size="16" fill="${fg}">вручено</text>` : '');
  }).join('');
  const hours = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map((h, i) =>
    `<text transform="translate(${pt(i * 30, 173)}) rotate(${i * 30})" y="6" font-size="17" fill="#12284d">${h}</text>`).join('');
  return `<svg class="dial" viewBox="0 -96 400 496" role="img" aria-label="Куранты с именами">
  <path fill="#d6362a" d="M200-58 322 52H78z"/><path fill="#96190f" d="M200-58 322 52H200z"/><path fill="#fff" d="M200-58l44 40q-14 13-24 1-10 16-22 2-12 12-20-2-10 11-22-1z"/>
  <path fill="#ffa02b" d="m200-94 6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z"/>
  <circle cx="200" cy="200" r="198" fill="#17407f"/><circle cx="200" cy="200" r="192" fill="#fff"/>${sectors}${hours}
  <path fill="#fff" d="M62.5 57.6A206 206 0 0 1 337.5 57.6Q315.7 62.1 313.4 43.9Q297.5 44.0 290.6 29.6Q272.8 36.5 266.0 18.6Q250.4 24.1 240.1 11.2Q224.8 23.7 213.5 7.5Q200.0 18.0 186.5 7.5Q174.9 21.8 159.9 11.2Q149.3 23.1 134.0 18.6Q127.2 36.5 109.4 29.6Q103.0 44.8 86.6 43.9Q83.7 61.3 63.8 59.0z"/>
  <g id="hand" transform="rotate(${angle} 200 200)"><path fill="#12284d" d="M194 226h12l4-112h-20z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="5" stroke-linejoin="round" d="m200 52 24 62h-48z"/></g>
  <circle cx="200" cy="200" r="17" fill="#ffa02b" stroke="#12284d" stroke-width="5"/></svg>`;
}

const BOX = `<svg viewBox="0 0 320 320" aria-hidden="true"><ellipse cx="160" cy="300" rx="140" ry="14" fill="#17407f"/><path id="glow" fill="#fff3a8" opacity="0" d="M50 130 14 6h292l-36 124z"/>
<path fill="#d6362a" d="M44 128h232v170H44z"/><path fill="#b52518" d="M44 128h232v22H44z"/><path fill="#ffa02b" d="M138 128h44v170h-44z"/>
<g fill="#fff"><circle cx="82" cy="184" r="9"/><circle cx="106" cy="250" r="9"/><circle cx="222" cy="200" r="9"/><circle cx="244" cy="262" r="9"/><circle cx="70" cy="272" r="6"/><circle cx="212" cy="268" r="5"/></g>
<g id="lid"><path fill="#e8483b" d="M30 88h260v44H30z"/><path fill="#ffb558" d="M138 88h44v44h-44z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="4" stroke-linejoin="round" d="M160 88Q74 78 84 36q16-30 76 52 60-82 76-52 10 42-76 52z"/><circle cx="160" cy="80" r="14" fill="#ffa02b" stroke="#12284d" stroke-width="4"/>
<path fill="#fff" d="M30 88h92q-4 14-16 9-9 15-21 2-12 13-24 1-14 11-31-2zM198 88h92v8q-14 14-26 2-14 12-26 0-20 12-40-10z"/></g></svg>`;

const banknote = (x, d, c) => `<g class="sc-bill" style="animation-delay:${d}s"><g transform="translate(${x} 0)"><path fill="${c}" stroke="#12284d" stroke-width="2.5" d="M0 0h66v36H0z"/><circle cx="33" cy="18" r="11" fill="#fff"/><text x="33" y="24" font-size="17" text-anchor="middle" fill="#12284d" font-weight="700">₽</text></g></g>`;
const coin = (x, cls) => `<g class="sc-lens ${cls}"><circle cx="${x}" cy="150" r="50" fill="#ffa02b" stroke="#12284d" stroke-width="7"/><circle cx="${x}" cy="150" r="37" fill="none" stroke="#c96f00" stroke-width="4"/><text x="${x}" y="170" font-size="56" text-anchor="middle" fill="#12284d" font-weight="700">₽</text></g>`;
const racket = (x, cls, flip) => `<g class="${cls}"><g transform="translate(${x} 176) rotate(${flip ? 24 : -24})"><path fill="#6b3a22" d="M-5 34H5v44H-5z"/><path fill="#d6362a" d="M-6 34-16 20h32L6 34z"/><ellipse rx="25" ry="33" cy="-8" fill="#fff" fill-opacity=".45" stroke="#d6362a" stroke-width="7"/><path stroke="#fff" stroke-width="1.6" d="M-22-18h44M-24-6h48M-22 6h44M-10-36v56M2-38v60M13-35v52"/></g></g>`;
const windows = (() => {
  let o = '', k = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) if (!(r === 2 && c === 4)) o += `<path class="sc-win" style="animation-delay:${(1.6 + ((k++ * 7) % 26) * .11).toFixed(2)}s" fill="#ffd36b" d="M${72 + c * 30} ${88 + r * 30}h15v20h-15z"/>`;
  return o;
})();

const SCENES = {
  coffee: `<path fill="#ffa02b" d="M0 0h400v300H0z"/><path fill="#2a6fc4" d="M26 34h92v112H26z"/><path fill="#fff" d="M26 120q24-16 46-2t46-6v34H26z"/><path fill="none" stroke="#fff" stroke-width="9" d="M26 34h92v112H26zM72 34v112"/>
  <path fill="#fff3d1" d="M0 236h400v64H0z"/><path fill="#e27c12" d="M0 236h400v8H0z"/>
  <g class="sc-buzz"><path fill="#d6362a" d="M160 56q0-16 16-16h156q16 0 16 16v50H160z"/><path fill="#b52518" d="M276 104h72v132h-72z"/><path fill="#12284d" d="M150 220h206v18H150z"/><path fill="#fff" d="M176 58h64v26h-64z"/><circle cx="272" cy="71" r="10" fill="#ffa02b"/><circle cx="302" cy="71" r="10" fill="#fff"/><circle cx="330" cy="71" r="6" fill="#ffd36b"/><path fill="#12284d" d="M192 106h52v14h-52zM210 120h16v12h-16zM150 106h44v9h-44z"/></g>
  <path class="sc-pour" fill="#5a2c12" d="M214 132h8v76h-8z"/><path fill="none" stroke="#fff" stroke-width="8" d="M246 178q24-3 20 14-3 14-24 14"/><path fill="#fff" d="M186 166h64v36q0 20-20 20h-24q-20 0-20-20z"/><g class="sc-fill"><path fill="#5a2c12" d="M193 174h50v27q0 14-15 14h-20q-15 0-15-14z"/></g>
  <g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><path class="sc-steam" d="M70 214q-9-11 0-22t0-22"/><path class="sc-steam b" d="M94 214q-9-11 0-22t0-22"/></g><path fill="#fff" d="M52 218h60v10q0 18-18 18H70q-18 0-18-18z"/><path fill="none" stroke="#fff" stroke-width="6" d="M110 222q18 0 14 10t-16 6"/>`,
  money: `<path fill="#f5bccb" d="M0 0h400v300H0z"/>${banknote(14, 1.9, '#8fd0a9')}${banknote(310, 2.5, '#8fd0a9')}${banknote(100, 3.3, '#ffd36b')}${banknote(236, 4, '#8fd0a9')}
  ${coin(132, '')}${coin(268, 'b')}<g class="sc-glass" fill="#dcebfb" stroke="#12284d" stroke-width="9"><circle cx="132" cy="150" r="50"/><circle cx="268" cy="150" r="50"/><path stroke="#fff" stroke-width="7" stroke-linecap="round" d="m106 146 24-24M242 146l24-24"/></g><path fill="none" stroke="#12284d" stroke-width="9" stroke-linecap="round" d="M182 144q18-18 36 0M82 140 40 124M318 140l42-16"/>
  ${banknote(168, 2.2, '#8fd0a9')}${banknote(50, 4.4, '#ffd36b')}`,
  hotel: `<path fill="#8f7bb8" d="M0 0h400v300H0z"/><path fill="#f5bccb" d="M0 118h400v80H0z"/><circle cx="342" cy="44" r="20" fill="#fff3d1"/>
  <path fill="#ffe3a3" d="M52 74h296v124H52z"/><path fill="#fff" d="M46 66h308v12H46zM190 70l10-34 10 34z"/><path fill="#17805a" d="M140 40h120v26H140z"/><text x="200" y="60" font-size="21" text-anchor="middle" fill="#fff" font-family="Yeseva,serif">Отель</text>${windows}<path fill="#d6362a" d="M188 152h24v46h-24z"/>
  <path fill="#2a6fc4" d="M0 198h400v102H0z"/><path stroke="#7fb0ea" stroke-width="4" stroke-linecap="round" d="M30 280h50M150 288h40M300 278h60M190 264h26"/>
  <g class="sc-ship"><path fill="#fff" d="M176 246h48l-8 16h-32z"/><path fill="#d6362a" d="M190 232h20v14h-20z"/></g>
  <path fill="#12284d" d="M0 232h96v12H0zM304 232h96v12h-96zM74 232h26v68H74zM300 232h26v68h-26z"/><g class="sc-l"><path fill="#12284d" d="M98 230h102v10H98z"/><path fill="#ffa02b" d="M98 226h102v4H98z"/></g><g class="sc-r"><path fill="#12284d" d="M200 230h102v10H200z"/><path fill="#ffa02b" d="M200 226h102v4H200z"/></g>`,
  tennis: `<path fill="#a9d3f5" d="M0 0h400v300H0z"/><path fill="#fff" d="M40 44q4-18 24-14 12-18 32-4 22-4 22 18zM250 34q4-14 20-10 12-14 28-2 18-2 18 12z"/>
  <path fill="#5f86b8" d="M0 110h40V86h34v24h28V70h26v40h150V90h40v20h30V78h28v32h24v60H0z"/>
  <path fill="#e2b45c" d="M176 40h36v130h-36z"/><path fill="#17805a" d="m170 40 24-36 24 36z"/><circle cx="194" cy="62" r="14" fill="#fff" stroke="#12284d" stroke-width="3"/><path stroke="#12284d" stroke-width="3" stroke-linecap="round" d="M194 62v-9M194 62l6 4"/>
  <path fill="#4c6389" d="M0 148h400v22H0z"/><g class="sc-bus"><path fill="#d6362a" d="M0 112h84v46H0z"/><path fill="#dcebfb" d="M7 118h70v11H7zM7 136h70v11H7z"/><circle cx="18" cy="159" r="7" fill="#12284d"/><circle cx="66" cy="159" r="7" fill="#12284d"/></g>
  <path fill="#17805a" d="M0 166h400v134H0z"/><path fill="#3aa57a" d="M70 184h260l56 100H14z"/><path fill="none" stroke="#fff" stroke-width="4" d="M70 184h260l56 100H14zM44 232h312"/>
  <path fill="#fff" fill-opacity=".55" d="M198 172h6v118h-6z"/><path stroke="#fff" stroke-width="5" d="M201 168v126"/><path stroke="#12284d" stroke-width="5" d="M201 164v10M201 288v10"/>
  ${racket(62, 'sc-rl')}${racket(338, 'sc-rr', 1)}<g class="sc-ball"><g><circle cx="102" cy="196" r="11" fill="#e6f24a" stroke="#12284d" stroke-width="2.5"/><path fill="none" stroke="#fff" stroke-width="2.5" d="M95 188q8 8 0 16M109 188q-8 8 0 16"/></g></g>`,
};
const drop = (x, y, d) => `<path class="sc-rain" style="animation-delay:${-d}s" stroke="#dcebfb" stroke-width="4" stroke-linecap="round" d="M${x} ${y}l-8 24"/>`;
SCENES.trench = `<path fill="#5f86b8" d="M0 0h400v300H0z"/>${Array.from({ length: 22 }, (_, i) => drop(12 + (i * 71) % 390, -30, (i * .37) % 1.3)).join('')}
  <path fill="#17407f" d="M0 262h400v38H0z"/><path fill="#7fb0ea" d="M40 276h70v6H40zM290 284h80v6h-80z"/>
  <g class="sc-coat"><path fill="none" stroke="#12284d" stroke-width="6" stroke-linecap="round" d="M200 44V32q0-12 11-12t9 11"/><path fill="#6b3a22" d="m200 40 62 28v8H138v-8z"/>
  <path fill="#c99a5b" d="m146 70-34 24-22 112 32 8 22-76zM254 70l34 24 22 112-32 8-22-76z"/><path fill="#a87a3f" d="m92 192 32 8-3 12-32-8zM308 192l-32 8 3 12 32-8z"/>
  <path fill="#deb377" d="M146 66h108l10 82-4 14 22 104H118l22-104-4-14z"/><path fill="#c99a5b" d="M196 104h6v162h-6z"/><path fill="#d6362a" d="m176 60 24 32 24-32z"/>
  <path fill="#c99a5b" stroke="#a87a3f" stroke-width="3" stroke-linejoin="round" d="m170 56 30 48-34 22-24-54zM230 56l-30 48 34 22 24-54z"/>
  <path fill="#a87a3f" d="m146 208 30 6-2 8-30-6zM254 208l-30 6 2 8 30-6z"/><g class="sc-belt"><path fill="#a87a3f" d="M135 146h130v18H135z"/><path fill="none" stroke="#12284d" stroke-width="5" d="M188 143h26v24h-26z"/><path fill="#a87a3f" d="m214 160 24 40-13 6-19-42z"/></g>
  ${[[180, 132], [222, 132], [180, 184], [222, 184]].map(([x, y], i) => `<circle class="sc-btn" style="animation-delay:${1.7 + i * .25}s" cx="${x}" cy="${y}" r="6" fill="#12284d"/>`).join('')}</g>`;

// Пазл: двенадцать деталей слетаются в зимнюю картинку
SCENES.puzzle = (() => {
  const X = 50, Y = 37.5, U = 75, R = 3, C = 4;
  const edge = (x, y, dx, dy, s) => { // ребро с замком: s = 1 | -1, 0 для края картинки
    const p = (a, b) => `${(x + dx * a - dy * b * s).toFixed(1)} ${(y + dy * a + dx * b * s).toFixed(1)}`;
    return s ? `L${p(.38, 0)}C${p(.46, .1)} ${p(.24, .24)} ${p(.5, .24)}C${p(.76, .24)} ${p(.54, .1)} ${p(.62, 0)}L${p(1, 0)}` : `L${p(1, 0)}`;
  };
  const sg = (a, b) => ((a * 3 + b * 5) % 2 ? 1 : -1);
  let defs = `<g id="pzl"><path fill="#2a6fc4" d="M0 0h400v300H0z"/><circle cx="300" cy="82" r="24" fill="#fff3d1"/><path fill="#dcebfb" d="M0 190q110-70 210-20t190-20v150H0z"/>${fir(110, 206, 1.15)}${fir(312, 212, 1)}<path fill="#d6362a" d="M166 160h84v70h-84z"/><path fill="#fff" d="m152 164 56-46 56 46-8 8-48-38-48 38z"/><path fill="#ffa02b" d="M180 178h22v22h-22zM214 178h22v22h-22z"/><path fill="#fff" d="M0 230q120-24 230-4t170-10v84H0z"/></g>`, body = '';
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const x = X + c * U, y = Y + r * U, k = r * C + c;
    const d = `M${x} ${y}` + edge(x, y, U, 0, r ? sg(r, c) : 0) + edge(x + U, y, 0, U, c < C - 1 ? sg(c + 1, r + 1) : 0) + edge(x + U, y + U, -U, 0, r < R - 1 ? -sg(r + 1, c) : 0) + edge(x, y + U, 0, -U, c ? -sg(c, r + 1) : 0) + 'z';
    defs += `<clipPath id="pz${k}"><path d="${d}"/></clipPath>`;
    body += `<g class="sc-piece" style="--x:${(c - 1.5) * 150 + (r - 1) * 60}px;--y:${(r - 1) * 210 + (c % 2 ? 150 : -150)}px;--r:${(k * 67) % 180 - 90}deg;animation-delay:${(.3 + ((k * 5) % 12) * .24).toFixed(2)}s"><g clip-path="url(#pz${k})"><use href="#pzl"/></g><path fill="none" stroke="#12284d" stroke-width="2" d="${d}"/></g>`;
  }
  return `<defs>${defs}</defs><path fill="#f5bccb" d="M0 0h400v300H0z"/><path fill="#e79bb0" d="M44 31h312v238H44z"/>${body}`;
})();
/*x*/SCENES.gem = (() => {
  const star = (x, y, r, d) => `<path class="sc-tw" style="animation-delay:${d}s" fill="#fff" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z"/>`;
  const rays = Array.from({ length: 12 }, (_, i) => { const p = (a) => `${(200 + 420 * Math.sin(a)).toFixed(1)} ${(196 - 420 * Math.cos(a)).toFixed(1)}`, a = i * Math.PI / 6; return `L${p(a - .11)}L${p(a + .11)}L200 196`; }).join('');
  return `<path fill="#a9241a" d="M0 0h400v300H0z"/><path class="sc-rays" fill="#c22f24" d="M200 196${rays}z"/>
  <path class="sc-chain" pathLength="100" fill="none" stroke="#ffd36b" stroke-width="5" stroke-linecap="round" d="M96-6Q116 132 200 142 284 132 304-6"/>
  <g class="sc-gem"><circle cx="200" cy="148" r="9" fill="none" stroke="#ffd36b" stroke-width="5"/>
  <g stroke="#12284d" stroke-width="3" stroke-linejoin="round"><path fill="#dcebfb" d="M164 162h72l24 28-60 66-60-66z"/><path fill="#fff" d="M164 162h36l-22 28h-38z"/><path fill="#fff" d="M200 162l22 28h-44z"/><path fill="#a9d3f5" d="M222 190h38l-60 66z"/><path fill="#c4e0f8" d="M178 190h44l-22 66z"/><path fill="#dcebfb" d="M236 162l24 28h-38l-22-28z"/></g></g>
  ${star(148, 158, 17, 2.4)}${star(262, 214, 22, 2.9)}${star(196, 178, 13, 3.4)}${star(90, 96, 10, 3.1)}${star(322, 120, 12, 3.7)}${star(112, 238, 11, 4)}${star(308, 262, 9, 2.7)}`;
})();/*y*/
const sceneSvg = (k) => `<svg class="scene" viewBox="0 0 400 300" aria-hidden="true">${SCENES[k] || `<path fill="#ffa02b" d="M0 0h400v300H0z"/><g transform="translate(75 25) scale(.78)">${BOX.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/ id="\w+"/g, '')}</g>`}</svg>`;
const ICONS = {};
ICONS.home = `<svg viewBox="0 0 120 110" aria-hidden="true"><path fill="#d6362a" d="M14 44h92v62H14z"/><path fill="#fff" d="M2 50 60 6l58 44-8 8-50-38L10 58z"/><path fill="#ffd36b" d="M28 58h64v38H28z"/><g fill="#12284d"><circle cx="43" cy="74" r="7"/><path d="M32 96q0-14 11-14t11 14z"/><circle cx="77" cy="74" r="7"/><path d="M66 96q0-14 11-14t11 14z"/><circle cx="60" cy="81" r="5.500"/><path d="M51 96q0-9 9-9t9 9z"/></g></svg>`;
ICONS.diary = `<svg viewBox="0 0 120 110" aria-hidden="true"><path fill="#fff" d="M28 12h68v90H28z"/><path fill="#17805a" d="M22 8h70q6 0 6 6v80H22z"/><path fill="#12613f" d="M22 8h14v86H22z"/><path fill="#fff" d="M46 24h40v20H46z"/><path stroke="#12284d" stroke-width="3" stroke-linecap="round" d="M52 31h28M52 38h18"/><path fill="#d6362a" d="M76 94h10v16l-5-5-5 5z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" stroke-linejoin="round" d="m104 34 8 4-18 48-9 6 1-10z"/></svg>`;
ICONS.blocks = `<svg viewBox="0 0 120 100" aria-hidden="true"><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M46 14h10v7h-10z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M64 14h10v7h-10z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M42 20h36v22h-36z"/><path fill="#d97f0f" d="M43.5 35h33v6h-33z"/><path fill="#fff" stroke="#12284d" stroke-width="2.5" d="M28 36h10v7h-10z"/><path fill="#fff" stroke="#12284d" stroke-width="2.5" d="M46 36h10v7h-10z"/><path fill="#fff" stroke="#12284d" stroke-width="2.5" d="M24 42h36v22h-36z"/><path fill="#dcebfb" d="M25.5 57h33v6h-33z"/><path fill="#d6362a" stroke="#12284d" stroke-width="2.5" d="M64 36h10v7h-10z"/><path fill="#d6362a" stroke="#12284d" stroke-width="2.5" d="M82 36h10v7h-10z"/><path fill="#d6362a" stroke="#12284d" stroke-width="2.5" d="M60 42h36v22h-36z"/><path fill="#a9241a" d="M61.5 57h33v6h-33z"/><path fill="#17805a" stroke="#12284d" stroke-width="2.5" d="M19 58h10v7h-10z"/><path fill="#17805a" stroke="#12284d" stroke-width="2.5" d="M37 58h10v7h-10z"/><path fill="#17805a" stroke="#12284d" stroke-width="2.5" d="M55 58h10v7h-10z"/><path fill="#17805a" stroke="#12284d" stroke-width="2.5" d="M15 64h54v22h-54z"/><path fill="#115f43" d="M16.5 79h51v6h-51z"/><path fill="#2a6fc4" stroke="#12284d" stroke-width="2.5" d="M73 58h10v7h-10z"/><path fill="#2a6fc4" stroke="#12284d" stroke-width="2.5" d="M91 58h10v7h-10z"/><path fill="#2a6fc4" stroke="#12284d" stroke-width="2.5" d="M69 64h36v22h-36z"/><path fill="#17407f" d="M70.5 79h33v6h-33z"/></svg>`;
ICONS.duo = `<svg viewBox="0 0 120 110" aria-hidden="true"><circle cx="42" cy="28" r="15" fill="#12284d"/><path fill="#12284d" d="M16 76q0-30 26-30t26 30z"/><circle cx="82" cy="42" r="12" fill="#d6362a"/><path fill="#d6362a" d="M62 78q0-22 20-22t20 22z"/><path fill="#fff" stroke="#12284d" stroke-width="4" stroke-linejoin="round" d="M34 64h54v32H34z"/><path fill="#12284d" d="M22 96h78v8H22z"/><path fill="none" stroke="#17805a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="m50 74-7 6 7 6M72 74l7 6-7 6"/></svg>`;

// Ноутбук печатает код, рядом на телефоне уже идет игра: бег по трем дорожкам, палец свайпает
SCENES.game = (() => {
  const rows = [['#ffa02b', 34], ['#a9d3f5', 76], ['#f5bccb', 54], ['#a9d3f5', 92], ['#8fd0a9', 46], ['#ffa02b', 26]];
  const code = rows.map(([c, w], i) => `<path class="sc-type" style="animation-delay:${(.4 + i * .3).toFixed(2)}s" fill="${c}" d="M${40 + (i % 3) * 11} ${116 + i * 16}h${w}v7h-${w}z"/>`).join('');
  // at: на какой секунде цикла (4,8 с) предмет доезжает до бегуна; lane: -1, 0, 1
  const obj = (cls, lane, at, body) => `<g class="sc-obj ${cls}" style="animation-delay:${(at - 2.28).toFixed(2)}s"><g transform="translate(${lane * 50} 150)">${body}</g></g>`;
  const box = '<path fill="#d6362a" stroke="#12284d" stroke-width="3" d="M-21-44h42V0h-42z"/><path fill="#ffa02b" d="M-5-43H5v42H-5zM-20-27h40v9h-40z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M0-45q-22-2-16-13 8-6 16 13 8-19 16-13 6 11-16 13z"/>';
  const bar = '<path fill="#12284d" d="M-20-10h5V0h-5zM15-10h5V0h-5z"/><path fill="#fff" stroke="#12284d" stroke-width="2.5" d="M-24-22h48v13h-48z"/><path fill="#d6362a" d="M-22-21h9l-7 11h-2zM-4-21H6l-7 11h-10zM15-21h8v4l-5 7H8z"/>';
  const coin = '<circle cy="-20" r="9" fill="#ffa02b" stroke="#12284d" stroke-width="2.5"/><path fill="#17805a" d="M0-29q8-8 12-2-6 5-12 2z"/>';
  const tree = (side, at) => `<g class="sc-obj" style="animation-delay:${(at - 2.28).toFixed(2)}s">${fir(side * 122, 150, .8)}</g>`;
  const leg = (x, cls) => `<g class="sc-leg ${cls}"><path fill="#12284d" d="M${x}-16h8V0h-8z"/><path fill="#6b3a22" d="M${x - 1}-4h10v5h-10z"/></g>`;
  return `<path fill="#f5bccb" d="M0 0h400v300H0z"/><path fill="#fff3d1" d="M0 246h400v54H0z"/><path fill="#e79bb0" d="M0 246h400v7H0z"/>
  <path fill="#12284d" d="M22 104q0-8 8-8h176q8 0 8 8v126H22z"/><path fill="#17407f" d="M31 105h174v116H31z"/>${code}<path fill="#4c6389" d="M4 230h228l10 20H-6z"/><path fill="#a9d3f5" d="M92 235h52l3 7H89z"/>
  <clipPath id="scr"><rect x="248" y="22" width="120" height="244" rx="12"/></clipPath><rect x="240" y="12" width="136" height="264" rx="20" fill="#12284d"/>
  <g clip-path="url(#scr)"><path fill="#2a6fc4" d="M240 12h136v264H240z"/><g class="sc-play"><circle cx="342" cy="52" r="11" fill="#fff3d1"/>
  <path fill="#17407f" d="M248 72h16v-14h14v22h10v-10h12v18h12V64h14v14h10V54h14v18h18v40H248z"/><path fill="#ffd36b" d="M269 64h5v5h-5zM318 72h5v5h-5zM341 62h5v5h-5zM254 80h5v5h-5z"/>
  <path fill="#fff" d="M240 98h136v178H240z"/><g transform="translate(308 98)"><path fill="#8aa9d0" d="M-5 0H5l100 185h-210z"/><path stroke="#fff" stroke-width="3" d="M-1.5 2-34 185M1.5 2 34 185"/>
  ${tree(-1, 1)}${tree(1, 1.8)}${tree(-1, 2.6)}${tree(1, 3.4)}${tree(-1, 4.2)}${tree(1, 5)}
  ${obj('', 0, 3.6, bar)}${obj('pick', 0, 3, coin)}${obj('pick', 0, 2.7, coin)}${obj('', -1, 2.45, box)}${obj('pick', -1, 1.75, coin)}${obj('pick', -1, 1.45, coin)}${obj('', 0, 1.2, box)}
  <g class="sc-lane"><ellipse cy="114" rx="16" ry="4" fill="#5f7fa8"/><g class="sc-jump"><g transform="translate(0 113)">${leg(-10, '')}${leg(2, 'b')}<g class="sc-bob"><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M-14-38q0-7 7-7H7q7 0 7 7v23h-28z"/><path fill="#ffa02b" stroke="#12284d" stroke-width="2.5" d="M-14-37h-6v15h6zM14-37h6v15h-6z"/><path fill="#17805a" stroke="#12284d" stroke-width="2.5" d="M-9-40H9v20H-9z"/><circle cy="-53" r="11" fill="#d6362a" stroke="#12284d" stroke-width="2.5"/><path fill="#fff" stroke="#12284d" stroke-width="2" d="M-12-50h24v6h-24z"/><circle cy="-66" r="4.5" fill="#fff" stroke="#12284d" stroke-width="2"/></g></g></g></g></g></g></g>
  <g class="sc-finger"><path fill="#ffd9b8" stroke="#12284d" stroke-width="3.5" stroke-linejoin="round" d="M327 236q-5-14 5-17 8-2 12 10l8 20 26-2q18 2 22 18v45h-52l-12-34z"/><path fill="#d6362a" stroke="#12284d" stroke-width="3.5" d="M340 288h90v70h-90z"/></g>`;
})();
const CUP = `<svg viewBox="0 0 200 170" style="width:min(52vw,230px);display:block;overflow:visible" aria-hidden="true"><path fill="none" stroke="#ffa02b" stroke-width="12" d="M52 34H22q0 46 44 48M148 34h30q0 46-44 48"/><path fill="#ffa02b" d="M48 14h104v34q0 58-52 58T48 48z"/><path fill="#ffc375" d="M60 14h18v40q0 26 14 44-32-10-32-50z"/><path fill="#ffa02b" d="M91 100h18v26H91z"/><path fill="#d6362a" d="M58 126h84v30H58z"/><path fill="#fff" d="m100 28 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/><path fill="#fff" d="M44 8h112v10q-10 10-18 1-10 12-20 0-10 10-20 1-10 11-20 0-10 10-18-1-8 8-16-2z"/></svg>`;
