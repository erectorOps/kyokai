// 手元で確かめるときに、模擬戦シミュレーター(../KyonyuSimWeb)も一緒に立てて、リンクをそちらに向ける
import { execFile, spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';
import log from 'fancy-log';

const PORT = 5678;
const HOME = path.resolve('../KyonyuSimWeb');
const NAME = `kyonyusim-local${process.platform === 'win32' ? '.exe' : ''}`;
const run = promisify(execFile);
let ready = false;

const listening = () => new Promise(resolve => {
    const socket = net.connect(PORT, '127.0.0.1', () => { socket.destroy(); resolve(true); });
    socket.on('error', () => resolve(false));
});

/** 立てられないとき(ビルドできない作業中など)は、公開しているシミュレーターへのリンクのままにする。wwwPortは、シミュレーターから戻るリンクの先 */
export const startSimulator = async (wwwPort) => {
    // 前に立てたものが残っていると、古いままになる
    await (process.platform === 'win32' ? run('taskkill', ['/F', '/IM', NAME]) : run('pkill', ['-x', NAME])).catch(() => {});
    try {
        if (await listening()) log.warn(`${PORT}番はほかで使っているので、そこで動いているものにリンクします`);
        else {
            const exe = path.join(HOME, 'bin', NAME);
            await run('go', ['build', '-o', exe, '.'], { cwd: HOME });
            const server = spawn(exe, ['-addr', `:${PORT}`, '-kyokai', `${wwwPort}`], { cwd: HOME, stdio: 'ignore' });
            server.on('exit', () => { ready = false; });
            process.on('exit', () => server.kill());
            for (let i = 0; i < 50 && !await listening(); i++) await new Promise(resolve => setTimeout(resolve, 200));
            if (!await listening()) throw new Error('起動しませんでした');
        }
        ready = true;
        log(`シミュレーター: http://localhost:${PORT}/`);
    } catch (error) {
        log.warn(`シミュレーターを立てられないので、リンクは公開しているものに向けます: ${error.stderr || error.message}`);
    }
};

/** 開いているページと同じホストの、手元のシミュレーターへのリンクに書き換える(browser-syncのrewriteRules) */
export const simulatorLinks = {
    match: /https:\/\/kyokai-sim\.erectorops\.workers\.dev\//g,
    fn: (req, res, url) => ready ? `http://${req.headers.host.replace(/:\d+$/, '')}:${PORT}/` : url,
};
