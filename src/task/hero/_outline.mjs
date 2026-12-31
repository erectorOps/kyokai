// 寸評のランクと、ページの折りたたみ・索引

/** 項目ごとに分ける */
const sections = (review) => review.split(/(?=<h4 class="s-header--4">)/).filter(part => part.trim());
const titleOf = (part) => part.match(/^<h4 class="s-header--4">(.*?)<\/h4>/)?.[1];
const RANK_TABLE = /<table class="s-table rank-table">([\s\S]*?)<\/table>/;

/** ランクの表の中身。1つだけなら、名前は見出しと重なるので空にする */
const ranksOf = (table) => {
    const names = [...table.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map(m => m[1].replace('の評価', ''));
    const cells = [...table.matchAll(/<td class="(rank-[a-z])"><span class="rank">(.*?)<\/span>/g)];
    return cells.map(([, style, rank], i) => ({ name: cells.length > 1 ? names[i] : '', style, rank }));
};

/** 一覧の札に使う短い名前 */
const SHORT = {
    '競撃戦（SR限定）': '競撃SR', '無限討伐戦': '無限', '疾走討伐戦': '疾走', '深淵の地下神殿EX': '地下神殿', 'アタッカー': '救援・攻', 'サポート': '救援・援',
};
/** 一覧で選ぶ順 */
export const CONTENTS = ['同盟戦', '1vs1', '3vs3', '競撃戦', '競撃SR', '異策戦', '救援・攻', '救援・援', '無限', '疾走', '地下神殿'];

/** コンテンツごとのランク */
export const reviewRanks = (review) => sections(review).flatMap(part => ranksOf(part.match(RANK_TABLE)?.[1] ?? '').map(({ name, style, rank }) => {
    const content = name || titleOf(part);
    return { content: SHORT[content] ?? content, style, rank };
}));

/** 寸評(src/review/<id>.html)を、項目ごとに折りたたむ。閉じていても、ランクと一言は見える */
export const foldReview = (review) => sections(review).map(part => {
    const title = titleOf(part);
    if (!title) return part;
    let body = part.slice(part.indexOf('</h4>') + 5), ranks = '', lead = '';
    body = body.replace(RANK_TABLE, (_, table) => {
        ranks = ranksOf(table).map(({ name, style, rank }) => `<span class="review-rank ${style}">${name && `<small>${name}</small>`}${rank}</span>`).join('');
        return '';
    }).replace(/<p class="review-lead">(.*?)<\/p>/, (_, text) => {
        lead = `<span class="review-point">${text}</span>`;
        return '';
    });
    return `<details class="review"><summary><span class="review-title">${title}</span><span class="review-ranks">${ranks}</span>${lead}</summary>${body}</details>`;
}).join('');

/** 大見出しに印を付け、そこへ飛ぶ索引を最初の見出しの下に入れる */
export const addIndex = (html) => {
    const links = [];
    const marked = html.replace(/<h3 class="s-header--3">([\s\S]*?)<\/h3>/g, (_, title) => {
        const id = `sec${links.length + 1}`;
        links.push(`<a href="#${id}">${title.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').replace(/^.*の(?=強み・弱み$)/, '').trim()}</a>`);
        return `<h3 class="s-header--3" id="${id}">${title}</h3>`;
    });
    return marked.replace(/<\/h2>/, `</h2><nav class="page-index" aria-label="目次">${links.join('')}</nav>`);
};
