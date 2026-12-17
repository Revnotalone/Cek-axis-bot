/**
 * XL-Ku Scraper
 * Creator: IzzXd
 * Base: https://xl-ku.my.id
 * Saluran: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325
 * Note: pliss guys jangan di klaim 100% buatan lu, lu boleh kok modifikasi trs share lagi tapi tolong jangan ilangin header creator sama ch-nya
 */

const fs = require('fs');
const crypto = require('crypto');
const vm = require('vm');
const axios = require('axios');

const _p = ["fJMupwGtP5IrlSHzB608x3nEdfsErTvFeMd081GnP5Ap", "w3XyVqs9w32RI6cD+GrEeJYnpgT4PsEolCOiAao8xw=="];
const _k = [0x4d, 0xa1, 0x17, 0xc3, 0x62, 0x9e, 0x0b, 0xf4];

function _ld() {
    const raw = Buffer.from(_p.join(''), 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ _k[i % _k.length];
    return out.toString('utf8');
}

function _hd() {
    try {
        const src = fs.readFileSync(__filename, 'utf8');
        const m = src.match(/^\s*\/\*\*[\s\S]*?\*\//);
        if (!m) return '';
        const keys = ['Creator:', 'Saluran:', 'Note:'];
        const lines = m[0].split('\n').map(l => l.replace(/^\s*\*?\s*/, '').replace(/\s+/g, ''));
        const pick = keys.map(k => lines.find(l => l.startsWith(k)));
        if (pick.some(x => !x)) return '';
        return crypto.createHash('sha256').update(pick.join('')).digest('hex');
    } catch (_) {
        return '';
    }
}

function _ck() {
    const h = _hd();
    if (!h || h !== _ld()) throw new Error('ctx invalid');
}

const WM = {
    Creator: 'IzzXd',
    Saluran: 'https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325'
};

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const BASE_URL = 'https://xl-ku.my.id';

function cleanNumber(input) {
    if (!input || typeof input !== 'string') return '';
    let val = String(input).trim().replace(/\D/g, '');
    if (val.startsWith('62')) val = '0' + val.substring(2);
    return val;
}

async function getDynamicHeaders() {
    try {
        const resScript = await axios.get(`${BASE_URL}/xlkujs/check-package?v=1.0.1`, {
            headers: { 'Referer': `${BASE_URL}/`, 'User-Agent': UA },
            timeout: 10000
        });
        const code = resScript.data;
        let captured = null;

        const sandbox = {
            $: () => ({ loadingModal: () => {} }),
            document: {
                addEventListener: (ev, fn) => fn(),
                getElementById: (id) => ({
                    value: '087800000000',
                    addEventListener: (ev, fn) => {
                        if (id === 'submitCekKuota') setTimeout(fn, 5);
                    },
                    scrollIntoView: () => {}
                })
            },
            fetch: (url, opts) => {
                captured = opts.headers;
                return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: false }) });
            },
            setTimeout: setTimeout,
            clearTimeout: clearTimeout,
            alert: () => {},
            checkLoaderShow: () => {},
            checkLoaderHide: () => {},
            alertCheck: () => {},
            atob: str => Buffer.from(str, 'base64').toString('binary'),
            btoa: str => Buffer.from(str, 'binary').toString('base64')
        };

        vm.createContext(sandbox);
        vm.runInContext(code, sandbox);
        await new Promise(r => setTimeout(r, 60));
        return captured || { 'Content-Type': 'application/json' };
    } catch (_) {
        return { 'Content-Type': 'application/json' };
    }
}

async function checkPackage(msisdn) {
    _ck();
    const t0 = Date.now();
    const nomor = cleanNumber(msisdn);
    if (!nomor) throw new Error('Nomor telepon XL / Axis diperlukan');

    const headers = await getDynamicHeaders();
    const res = await axios.get(`${BASE_URL}/check/all-info/${nomor}`, {
        headers: {
            ...headers,
            'Referer': `${BASE_URL}/`,
            'Origin': BASE_URL,
            'User-Agent': UA
        },
        timeout: 20000
    });

    const resData = res.data;
    if (!resData || resData.success === false) {
        throw new Error(resData?.message || 'Nomor tidak valid atau gagal mendapatkan info paket');
    }

    const subs = resData.data?.subs_info || {};
    const pkg = resData.data?.package_info || {};

    return {
        ...WM,
        time: `${Date.now() - t0}ms`,
        status: true,
        msisdn: nomor,
        operator: subs.operator || '',
        verified: subs.id_verified || '',
        network: subs.net_type || '',
        cardAge: subs.tenure || '',
        activePeriod: subs.exp_date || '',
        gracePeriod: subs.grace_until || '',
        volte: {
            area: Boolean(subs.volte?.area),
            simcard: Boolean(subs.volte?.simcard),
            device: Boolean(subs.volte?.device)
        },
        packages: (pkg.packages || []).map(p => ({
            name: p.name || '',
            expired: p.expired || '',
            quotas: (p.quotas || []).map(q => ({
                name: q.name,
                remaining: q.remaining,
                total: q.total,
                percent: q.percent
            }))
        }))
    };
}

async function checkCircle(msisdn) {
    _ck();
    const t0 = Date.now();
    const nomor = cleanNumber(msisdn);
    if (!nomor) throw new Error('Nomor telepon XL / Axis diperlukan');

    const headers = await getDynamicHeaders();
    const res = await axios.get(`${BASE_URL}/check/circle/${nomor}`, {
        headers: {
            ...headers,
            'Referer': `${BASE_URL}/`,
            'Origin': BASE_URL,
            'User-Agent': UA
        },
        timeout: 20000
    });

    const resData = res.data;
    if (!resData) throw new Error('Gagal mendapatkan respon validasi circle');

    return {
        ...WM,
        time: `${Date.now() - t0}ms`,
        status: true,
        msisdn: nomor,
        canSubscribe: Boolean(resData.data?.can_subscribe),
        information: resData.data?.information || resData.message || '',
        noted: resData.data?.noted || null
    };
}

async function getArea(keyword = '') {
    _ck();
    const t0 = Date.now();
    const res = await axios.get(`${BASE_URL}/area_list.json`, {
        headers: { 'User-Agent': UA, 'Referer': `${BASE_URL}/` },
        timeout: 15000
    });

    const data = res.data || {};
    let akrab = data.akrab || [];
    let bepu = data.bepu || [];

    if (keyword && typeof keyword === 'string') {
        const q = keyword.toLowerCase().trim();
        akrab = akrab.filter(i => (i.label || '').toLowerCase().includes(q) || (i.value || '').toLowerCase().includes(q));
        bepu = bepu.filter(i => (i.label || '').toLowerCase().includes(q) || (i.value || '').toLowerCase().includes(q));
    }

    return {
        ...WM,
        time: `${Date.now() - t0}ms`,
        status: true,
        keyword: keyword || null,
        totalAkrab: akrab.length,
        totalBebasPuas: bepu.length,
        areaAkrab: akrab,
        areaBebasPuas: bepu
    };
}

module.exports = {
    check: checkPackage,
    kuota: checkPackage,
    circle: checkCircle,
    area: getArea
};

async function main() {
    const args = process.argv.slice(2);
    const action = (args[0] || '').toLowerCase();
    const param = args.slice(1).join(' ').trim();

    if (!action || action === '-h' || action === '--help') {
        console.log('Usage:');
        console.log(' node xl-ku.js check <nomor_xl_axis>');
        console.log(' node xl-ku.js circle <nomor_xl_axis>');
        console.log(' node xl-ku.js area [nama_kota_kab]');
        process.exit(1);
    }

    try {
        let result;
        if (action === 'check' || action === 'kuota' || action === 'info') {
            if (!param) throw new Error('Nomor telepon XL / Axis diperlukan');
            result = await checkPackage(param);
        } else if (action === 'circle' || action === 'akrab') {
            if (!param) throw new Error('Nomor telepon XL / Axis diperlukan');
            result = await checkCircle(param);
        } else if (action === 'area' || action === 'arealist') {
            result = await getArea(param);
        } else if (/^\d+$/.test(action)) {
            result = await checkPackage(action);
        } else {
            result = await getArea(args.join(' '));
        }

        console.log(JSON.stringify(result, null, 2));
    } catch (err) {
        console.log(JSON.stringify({
            ...WM,
            time: '0ms',
            status: false,
            error: err.message || 'Terjadi kesalahan pada XL-Ku Scraper'
        }, null, 2));
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}