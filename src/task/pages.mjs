// 一覧とキャラ以外の、1枚もののページ
import gulp from 'gulp';
import ejs from 'gulp-ejs';
import rename from 'gulp-rename';

import { siteUrl, srcPath, distBase } from './_config.mjs';

export const createPages = () => {
    return gulp.src(srcPath.page)
        .pipe(ejs({ siteUrl }))
        .pipe(rename({ extname: '.html' }))
        .pipe(gulp.dest(distBase));
}
