/* GrowthLens: marketing analytics dashboard demo (sample data) */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n).toLocaleString();
const rs = n => 'Rs. ' + fmt(n);

/* Deterministic pseudo-random so each range always shows the same sample data */
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

function series(days) {
    const r = rng(days * 97 + 13), sessions = [], conv = [];
    let base = 3200;
    for (let i = 0; i < days; i++) {
        const weekday = new Date(Date.now() - (days - 1 - i) * 864e5).getDay();
        base *= 1 + (r() - 0.46) * 0.06;
        const s = base * (weekday === 0 || weekday === 6 ? 1.18 : 1) * (0.9 + r() * 0.2);
        sessions.push(Math.round(s));
        conv.push(Math.round(s * (0.021 + r() * 0.012)));
    }
    return { sessions, conv };
}

let range = 30;
const ICON = { 'Google Ads': ['fa-brands fa-google', '#4285F4'], Meta: ['fa-brands fa-meta', '#0866FF'], TikTok: ['fa-brands fa-tiktok', '#fff'], Email: ['fa-solid fa-envelope', '#F472B6'] };

function render() {
    const { sessions, conv } = series(range);
    const prev = series(range * 2 + 1).sessions.slice(0, range);
    const tS = sessions.reduce((a, b) => a + b, 0), tC = conv.reduce((a, b) => a + b, 0), pS = prev.reduce((a, b) => a + b, 0);
    const revenue = tC * 1450, spend = range * 35000;
    const kpis = [
        ['Sessions', fmt(tS), (tS / pS - 1) * 100, 'fa-solid fa-users', '#A78BFA', sessions],
        ['Conversions', fmt(tC), 8.4 + range / 30, 'fa-solid fa-bag-shopping', '#F472B6', conv],
        ['Revenue', rs(revenue), 12.6 + range / 15, 'fa-solid fa-sack-dollar', '#34D399', conv.map(c => c * 1450)],
        ['ROAS', (revenue / spend).toFixed(1) + 'x', 4.1, 'fa-solid fa-bullseye', '#22D3EE', sessions.map((s, i) => conv[i] / s)]
    ];
    $('#kpis').innerHTML = kpis.map(([label, val, d, icon, color, data]) => `
        <div class="kpi"><div class="kpi-top"><span>${label}</span><i class="${icon}" style="background:${color}22;color:${color}"></i></div>
        <strong>${val}</strong><span class="delta ${d >= 0 ? 'up' : 'down'}"><i class="fa-solid fa-arrow-${d >= 0 ? 'up' : 'down'}"></i> ${Math.abs(d).toFixed(1)}% <small>vs previous</small></span>
        ${spark(data, color)}</div>`).join('');

    $('#traffic-sub').textContent = `Last ${range} days`;
    area(sessions, conv);
    donut(tS);
    campaigns();
    funnel(tS, tC);
    pages(tS);
    socials();
    insights();
}

function spark(data, color) {
    const max = Math.max(...data), min = Math.min(...data), step = data.length > 30 ? Math.ceil(data.length / 30) : 1;
    const pts = data.filter((_, i) => i % step === 0);
    const d = pts.map((v, i) => `${i / (pts.length - 1) * 96},${34 - (v - min) / (max - min || 1) * 30}`).join(' ');
    return `<svg class="spark" viewBox="0 0 96 34"><polyline points="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

function area(s, c) {
    const W = 700, H = 230, n = s.length, max = Math.max(...s) * 1.1, cmax = Math.max(...c) * 3;
    const x = i => i / (n - 1) * W, y = v => H - v / max * H, yc = v => H - v / cmax * H;
    const line = (arr, fy) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${fy(v).toFixed(1)}`).join('');
    const labels = [0, Math.floor(n / 3), Math.floor(2 * n / 3), n - 1].map(i => {
        const d = new Date(Date.now() - (n - 1 - i) * 864e5);
        return `<text class="ax" x="${x(i)}" y="${H + 22}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</text>`;
    }).join('');
    $('#area').innerHTML = `
        <defs>
          <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A78BFA" stop-opacity=".45"/><stop offset="1" stop-color="#A78BFA" stop-opacity="0"/></linearGradient>
          <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F472B6" stop-opacity=".35"/><stop offset="1" stop-color="#F472B6" stop-opacity="0"/></linearGradient>
        </defs>
        ${[0.25, 0.5, 0.75, 1].map(f => `<line class="gl" x1="0" x2="${W}" y1="${H * f}" y2="${H * f}"/>`).join('')}
        <path d="${line(s, y)} L${W},${H} L0,${H}Z" fill="url(#gs)"/><path class="ln" d="${line(s, y)}" stroke="#A78BFA"/>
        <path d="${line(c, yc)} L${W},${H} L0,${H}Z" fill="url(#gc)"/><path class="ln" d="${line(c, yc)}" stroke="#F472B6"/>
        ${labels}
        <line class="hover-line" id="hl" x1="0" x2="0" y1="0" y2="${H}" opacity="0"/>
        <circle id="hs" r="5" fill="#A78BFA" stroke="#0B0B14" stroke-width="2" opacity="0"/><circle id="hc" r="5" fill="#F472B6" stroke="#0B0B14" stroke-width="2" opacity="0"/>
        <rect width="${W}" height="${H}" fill="transparent" id="hit"/>`;
    const svg = $('#area'), tip = $('#tip');
    $('#hit').onmousemove = e => {
        const r = svg.getBoundingClientRect();
        const i = Math.round((e.clientX - r.left) / r.width * (n - 1));
        const sx = x(i);
        $('#hl').setAttribute('x1', sx); $('#hl').setAttribute('x2', sx); $('#hl').setAttribute('opacity', 1);
        $('#hs').setAttribute('cx', sx); $('#hs').setAttribute('cy', y(s[i])); $('#hs').setAttribute('opacity', 1);
        $('#hc').setAttribute('cx', sx); $('#hc').setAttribute('cy', yc(c[i])); $('#hc').setAttribute('opacity', 1);
        const d = new Date(Date.now() - (n - 1 - i) * 864e5);
        tip.innerHTML = `<strong>${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</strong><i style="background:#A78BFA"></i>${s[i].toLocaleString()} sessions<br><i style="background:#F472B6"></i>${c[i].toLocaleString()} conversions`;
        tip.style.left = (sx / W * r.width) + 'px'; tip.style.top = (y(s[i]) / 260 * r.height) + 'px'; tip.style.opacity = 1;
    };
    $('#hit').onmouseleave = () => { tip.style.opacity = 0; ['#hl', '#hs', '#hc'].forEach(id => $(id).setAttribute('opacity', 0)); };
}

function donut(total) {
    const src = [['Organic search', 0.38, '#A78BFA'], ['Paid ads', 0.24, '#F472B6'], ['Social', 0.19, '#22D3EE'], ['Email', 0.11, '#FBBF24'], ['Referral', 0.08, '#34D399']];
    const R = 80, C = 2 * Math.PI * R;
    let off = 0;
    $('#donut').innerHTML = src.map(([n, p, c]) => {
        const seg = `<circle cx="100" cy="100" r="${R}" stroke="${c}" stroke-dasharray="${p * C - 3} ${C}" stroke-dashoffset="${-off}"><title>${n}: ${Math.round(p * 100)}%</title></circle>`;
        off += p * C; return seg;
    }).join('');
    $('#donut-total').textContent = fmt(total);
    $('#sources').innerHTML = src.map(([n, p, c]) => `<li><i style="background:${c}"></i>${n}<b>${fmt(total * p)}</b><small>${Math.round(p * 100)}%</small></li>`).join('');
}

function campaigns() {
    const f = range / 30;
    const rows = [
        ['Winter Collection Launch', 'Meta', 185000, 14200, 2.9, 612, 'live'], ['Brand Search', 'Google Ads', 96000, 9800, 8.4, 540, 'live'],
        ['Retargeting: Cart', 'Meta', 64000, 5100, 3.8, 388, 'live'], ['Shopping: Bestsellers', 'Google Ads', 142000, 11300, 2.1, 455, 'live'],
        ['Creator Collab Reels', 'TikTok', 78000, 16900, 1.6, 201, 'paused'], ['VIP Newsletter', 'Email', 12000, 3400, 6.2, 176, 'live']
    ];
    $('#campaigns').innerHTML = rows.map(([n, pl, sp, cl, ctr, cv, st]) => {
        const roas = cv * f * 1450 / (sp * f);
        const cls = roas >= 4 ? 'g' : roas >= 2.5 ? 'a' : 'r';
        return `<tr><td>${n}</td><td><span class="plat"><i class="${ICON[pl][0]}" style="color:${ICON[pl][1]}"></i>${pl}</span></td>
            <td class="n">${rs(sp * f)}</td><td class="n">${fmt(cl * f)}</td><td class="n">${ctr.toFixed(1)}%</td><td class="n">${fmt(cv * f)}</td>
            <td class="n"><span class="roas ${cls}">${roas.toFixed(1)}x</span></td><td><span class="st ${st}">${st === 'live' ? 'Live' : 'Paused'}</span></td></tr>`;
    }).join('');
}

function funnel(s, c) {
    const steps = [['Visitors', s, '#7C3AED'], ['Product views', s * 0.46, '#9333EA'], ['Add to cart', s * 0.12, '#C026D3'], ['Checkout', s * 0.055, '#DB2777'], ['Purchased', c, '#E11D48']];
    $('#funnel').innerHTML = steps.map(([n, v, col], i) => `
        <div class="f-step"><div class="f-bar" style="background:${col}" data-w="${100 - i * 15}"><span>${n}</span><strong>${fmt(v)}</strong></div>
        ${i ? `<div class="f-rate">${(v / steps[i - 1][1] * 100).toFixed(1)}% from previous step</div>` : ''}</div>`).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.f-bar').forEach(b => { b.style.width = b.dataset.w + '%'; })));
}

function pages(total) {
    const list = [['/collections/winter', 0.22], ['/', 0.18], ['/products/wool-shawl', 0.11], ['/sale', 0.09], ['/blog/styling-tips', 0.06]];
    $('#pages').innerHTML = list.map(([p, f]) => `<li><code>${p}</code><b>${fmt(total * f)}</b><div class="bar"><i data-w="${f / 0.22 * 100}"></i></div></li>`).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => $$('#pages .bar i').forEach(b => { b.style.width = b.dataset.w + '%'; })));
}

function socials() {
    const g = range / 30;
    const list = [['fa-instagram', 'linear-gradient(135deg,#F58529,#DD2A7B,#8134AF)', 'Instagram', 48200, 4.8 * g], ['fa-facebook-f', '#1877F2', 'Facebook', 31500, 2.1 * g], ['fa-tiktok', '#111', 'TikTok', 22800, 9.6 * g]];
    $('#socials').innerHTML = list.map(([ic, bg, n, f, d]) => `<div class="soc"><i class="fa-brands ${ic}" style="background:${bg}"></i><div><strong>${fmt(f * (1 + d / 100))}</strong><small>${n} followers</small></div><span class="delta up"><i class="fa-solid fa-arrow-up"></i> ${d.toFixed(1)}%</span></div>`).join('');
}

function insights() {
    const tips = {
        7: ['Weekend traffic is 18% higher. Schedule Instagram posts for Saturday mornings.', 'Brand Search ROAS is your strongest. Consider raising its daily budget.', 'Cart abandonment rose slightly. Test a free-shipping banner.'],
        30: ['Organic search is your #1 source. Keep publishing styling guides on the blog.', 'TikTok drives many clicks but few sales. Add product tags to Reels.', 'Retargeting converts 3x better than cold traffic. Expand the audience window to 14 days.'],
        90: ['Revenue is growing steadily month over month. Winter collection is the top earner.', 'Email has the lowest cost per sale. Grow the list with a 10% welcome offer.', 'Mobile users are 72% of traffic. Prioritise mobile checkout speed.']
    };
    $('#insights').innerHTML = tips[range].map(t => `<li>${t}</li>`).join('');
}

$('#range').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    range = +b.dataset.r; $$('#range button').forEach(x => x.classList.toggle('on', x === b)); render();
});
render();
