// 検索エンジンに渡す、全ページの一覧
import { promises as fs } from 'fs';
import path from 'path';

import { siteUrl, srcBase, distBase } from './_config.mjs';

export const createSitemap = (kf) => async () => {
    const added = new Set(kf.hero_add.map(item => item['@_id']));
    const heroes = kf.HeroSetting.map(item => item['@_id']).filter(id => parseInt(id) < 10000 && added.has(id));
    const pages = (await fs.readdir(path.join(srcBase, 'page'))).map(name => name.replace(/\.ejs$/, '.html'));
    const urls = ['', ...pages, ...heroes.map(id => `hero/${id}.html`)];
    const rows = urls.map(url => `  <url><loc>${siteUrl}/${url}</loc></url>`);
    await fs.mkdir(distBase, { recursive: true });
    await fs.writeFile(path.join(distBase, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`);
};
