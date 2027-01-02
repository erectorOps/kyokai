// 寸評のランクと、ページの折りたたみ・索引

/** 項目ごとに分ける */
const sections = (review) => review.split(/(?=<h4 class="s-header--4">)/).filter(part => part.trim());
const titleOf = (part) => part.match(/^<h4 class="s-header--4">(.*?)<\/h4>/)?.[1];
const RANK_TABLE = /<table class="s-table rank-table">([\s\S]*?)<\/table>/;

/** ランクの表の中身。役割は、アタッカー、サブ(救援戦のサブアタッカー)、サポートのどれとしての評価か。名前は、1つだけなら見出しと、救援戦なら役割と重なるので空にする */
const ranksOf = (table) => {
    const names = [...table.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map(m => m[1].replace('の評価', ''));
    const cells = [...table.matchAll(/<td class="(rank-[a-z])" data-role="(.*?)"><span class="rank">(.*?)<\/span>/g)];
    return cells.map(([, style, role, rank], i) => ({ name: cells.length > 1 && names[i] !== role ? names[i] : '', style, role, rank }));
};

/** 一覧で選ぶ順。tagはカードの札に使う短い名前、kindは札の色分け */
export const CONTENTS = [
    { name: '同盟戦', tag: '同盟', kind: 'guild' },
    { name: '1vs1', label: '闘技場1vs1', tag: '闘技1', kind: 'arena' },
    { name: '3vs3', label: '闘技場3vs3', tag: '闘技3', kind: 'arena' },
    { name: '競撃戦', tag: '競撃', kind: 'limit' },
    { name: '競撃戦（SR限定）', tag: '競撃SR', kind: 'limit' },
    { name: '異策戦', tag: '異策', kind: 'limit' },
    { name: '救援戦', tag: '救援', kind: 'raid' },
    { name: '無限討伐戦', tag: '無限', kind: 'hunt' },
    { name: '疾走討伐戦', tag: '疾走', kind: 'hunt' },
    { name: '深淵の地下神殿EX', tag: '神殿', kind: 'dungeon' },
];
const ORDER = ['S+', 'S', 'A', 'B', 'C', 'D', 'E'];

/** コンテンツごとのランク。救援戦は、アタッカーとサポートの2つがあるキャラもいるので、低い方にsubを付ける。一覧では、サブアタッカーもアタッカーとして扱う */
export const reviewRanks = (review) => sections(review).flatMap(part => {
    const ranks = ranksOf(part.match(RANK_TABLE)?.[1] ?? '').map(({ name, role, ...rest }) => ({ ...CONTENTS.find(c => c.name === (name || titleOf(part))), ...rest, role: role === 'サブ' ? 'アタッカー' : role }));
    const best = (r) => ranks.filter(x => x.tag === r.tag).sort((x, y) => ORDER.indexOf(x.rank) - ORDER.indexOf(y.rank))[0];
    return ranks.map(r => ({ ...r, sub: best(r) !== r }));
});

/** 検索結果に出す説明のための、評価の高い順に3つ。C以下は載せない */
export const bestRanks = (review) => reviewRanks(review).filter(r => !r.sub && ORDER.indexOf(r.rank) < ORDER.indexOf('C'))
    .sort((x, y) => ORDER.indexOf(x.rank) - ORDER.indexOf(y.rank)).slice(0, 3).map(r => `${r.label ?? r.name}${r.rank}`).join('・');

const REVIEW_KINDS = new Map([
    ['同盟戦', 'guild'],
    ['闘技場', 'arena'],
    ['競撃戦・異策戦', 'limit'],
    ['救援戦', 'raid'],
    ['討伐戦', 'hunt'],
    ['深淵の地下神殿EX', 'dungeon'],
]);

/** 寸評(src/review/<id>.html)を、項目ごとに折りたたむ。閉じていても、ランクと一言は見える */
export const foldReview = (review) => sections(review).map(part => {
    const title = titleOf(part);
    if (!title) return part;
    let body = part.slice(part.indexOf('</h4>') + 5), ranks = '', lead = '';
    body = body.replace(RANK_TABLE, (_, table) => {
        ranks = ranksOf(table).map(({ name, style, role, rank }) => `<span class="review-rank ${style}">${name && `<b>${name}</b>`}<small>${role}</small>${rank}</span>`).join('');
        return '';
    }).replace(/<p class="review-lead">(.*?)<\/p>/, (_, text) => {
        lead = `<span class="review-point">${text}</span>`;
        return '';
    });
    const kind = REVIEW_KINDS.get(title);
    return `<details class="review${kind ? ` review--${kind}` : ''}"><summary><span class="review-title">${title}</span><span class="review-ranks">${ranks}</span>${lead}</summary><div class="review-body">${body}</div></details>`;
}).join('');

/** 大見出しに印を付け、そこへ飛ぶ索引を最初の見出しの下に入れる。data-indexは索引に出す名前で、空なら索引に載せない(前の見出しにまとめる) */
export const addIndex = (html) => {
    const links = [];
    const marked = html.replace(/<h3 class="s-header--3"(?: data-index="(.*?)")?>([\s\S]*?)<\/h3>/g, (_, name, title) => {
        if (name === '') return `<h3 class="s-header--3">${title}</h3>`;
        const id = `sec${links.length + 1}`;
        links.push(`<a href="#${id}">${(name ?? title).replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').replace(/^.*の(?=強み・弱み$)/, '').trim()}</a>`);
        return `<h3 class="s-header--3" id="${id}">${title}</h3>`;
    });
    return marked.replace(/<\/h2>/, `</h2><nav class="page-index" aria-label="目次">${links.join('')}</nav>`);
};
