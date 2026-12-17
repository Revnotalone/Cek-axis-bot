/**
 * XL-Ku Telegram Bot
 * Scraper by: IzzXd (https://xl-ku.my.id)
 * Bot wrapper: modern full-button UI
 */

const TelegramBot = require('node-telegram-bot-api');
const xlku = require('./xl-ku.js');

// ============ KONFIG ============
const BOT_TOKEN = '8273797655:AAGFjB7px-1XprLNR_6QNUWuqIjyjqm2owM';

const creator = 'Rev';
const channelUrl = 'https://t.me/chbotrev';
const channelTg  = 'https://t.me/botrev'; // ganti punyamu

// Force join — isi @username (public) atau -100xxxx (private, bot harus admin)
// Set [] kalau mau MATIKAN force join sementara
const REQUIRED_CHATS = [
  { id: '@chbotrev', label: 'Channel Info', url: 'https://t.me/chbotrev' },
  { id: '@botrev',    label: 'Grup Diskusi', url: 'https://t.me/botrev' }
];

const JOIN_CACHE_MS = 30 * 1000;

// ============ INIT ============
const bot = new TelegramBot(BOT_TOKEN, { polling: true });

const sessions = new Map();
const joinCache = new Map();

// ============ HELPERS ============
const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const DIV = '━━━━━━━━━━━━━━━━━━━━';
const SDIV = '┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄';
const badge = { ok: '✅', no: '❌', info: 'ℹ️', wait: '⏳', warn: '⚠️' };

function wibNow() {
  return new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
}

function bar(percent) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  const filled = Math.round(p / 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}

function normalizeNumber(input) {
  if (!input) return '';
  let v = String(input).replace(/\D/g, '');
  if (v.startsWith('62')) v = '0' + v.slice(2);
  if (!v.startsWith('0')) v = '0' + v;
  return v;
}
const isValidNumber = (n) => /^08[1-9][0-9]{7,10}$/.test(n);

// ============ SAFE EDIT ============
async function safeEdit(chatId, msgId, text, opts = {}) {
  if (!msgId) return bot.sendMessage(chatId, text, opts);
  try {
    await bot.editMessageText(text, { chat_id: chatId, message_id: msgId, ...opts });
  } catch (e) {
    const msg = e.message || '';
    if (/message is not modified/i.test(msg)) return; // sama persis → abaikan
    if (/message can't be edited|message to edit not found|there is no text/i.test(msg)) {
      return bot.sendMessage(chatId, text, opts);
    }
    console.error('[safeEdit]', msg);
    return bot.sendMessage(chatId, text, opts).catch(() => {});
  }
}

// ============ FORCE JOIN (ANTI-LOOP) ============
// Return: { ok: boolean, errors: [{chat, reason}] }
// Kalau chat tidak bisa dicek (bot bukan admin / salah username), TIDAK memblok user.
async function checkJoinDetailed(userId) {
  const cached = joinCache.get(userId);
  if (cached && cached.until > Date.now()) return cached;

  const errors = [];
  let mustJoin = false;

  for (const chat of REQUIRED_CHATS) {
    try {
      const m = await bot.getChatMember(chat.id, userId);
      if (!['creator', 'administrator', 'member'].includes(m.status)) {
        mustJoin = true; // user memang belum join
      }
    } catch (e) {
      // Bot tidak bisa cek (bukan admin / username salah / dsb.)
      // → JANGAN blok user, cukup catat warning di log
      console.error('[checkJoin]', chat.id, '→', e.message);
      errors.push({ chat: chat.id, reason: e.message });
    }
  }

  const result = { ok: !mustJoin, errors, until: Date.now() + JOIN_CACHE_MS };
  joinCache.set(userId, result);
  return result;
}

async function checkJoin(userId) {
  const r = await checkJoinDetailed(userId);
  return r.ok;
}

function forceJoinKeyboard() {
  const rows = REQUIRED_CHATS.map((c) => [{ text: `📢 Join ${c.label}`, url: c.url }]);
  rows.push([{ text: '✅ Saya Sudah Join', callback_data: 'verify_join' }]);
  return { reply_markup: { inline_keyboard: rows } };
}

async function sendForceJoin(chatId, editMsgId = null) {
  const text =
    `<b>🔒 AKSES TERKUNCI</b>\n` +
    `${DIV}\n` +
    `Sebelum menggunakan bot, kamu <b>wajib join</b> ke:\n\n` +
    REQUIRED_CHATS.map((c, i) => `<b>${i + 1}.</b> ${c.label}`).join('\n') +
    `\n\nSetelah join, tekan tombol <b>✅ Saya Sudah Join</b>.`;
  return safeEdit(chatId, editMsgId, text, {
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...forceJoinKeyboard()
  });
}

// ============ KEYBOARD ============
function mainMenuKeyboard() {
  return {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '📶 Cek Kuota', callback_data: 'menu_kuota' },
          { text: '🔵 Cek Circle', callback_data: 'menu_circle' }
        ],
        [{ text: '🗺️ Cek Area', callback_data: 'menu_area' }],
        [
          { text: 'ℹ️ Tentang Bot', callback_data: 'menu_about' },
          { text: '📢 Channel', url: channelTg }
        ],
        [{ text: '🔄 Refresh Menu', callback_data: 'menu_main' }]
      ]
    }
  };
}

function backKeyboard() {
  return {
    reply_markup: {
      inline_keyboard: [[{ text: '⬅️ Kembali ke Menu', callback_data: 'menu_main' }]]
    }
  };
}

function backWithRetry(cb) {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: '🔁 Coba Lagi', callback_data: cb }],
        [{ text: '⬅️ Kembali ke Menu', callback_data: 'menu_main' }]
      ]
    }
  };
}

// ============ MENU UTAMA ============
function mainMenuText(name = '') {
  return (
    `<b>✨ X L - K U  B O T ✨</b>\n` +
    `${DIV}\n` +
    `👋 Halo${name ? `, <b>${esc(name)}</b>` : ''}!\n` +
    `Selamat datang di <b>XL-Ku Bot</b>.\n\n` +
    `🎯 <b>Fitur tersedia:</b>\n` +
    `  • 📶 Cek kuota & paket aktif\n` +
    `  • 🔵 Cek status circle / akrab\n` +
    `  • 🗺️ Cek daftar area XL/Axis\n\n` +
    `👇 <i>Silakan pilih menu:</i>`
  );
}

async function sendMainMenu(chatId, editMsgId = null, name = '') {
  return safeEdit(chatId, editMsgId, mainMenuText(name), {
    parse_mode: 'HTML',
    ...mainMenuKeyboard()
  });
}

// ============ FORMAT HASIL ============
function formatKuota(data) {
  const L = [];
  L.push(`<b>📶 HASIL CEK PAKET</b>`);
  L.push(DIV);
  L.push(`╭─ 📱 <b>Identitas</b>`);
  L.push(`│ • Nomor      : <code>${esc(data.msisdn)}</code>`);
  L.push(`│ • Operator   : ${esc(data.operator || '-')}`);
  L.push(`│ • Verifikasi : ${esc(data.verified || '-')}`);
  L.push(`│ • Jaringan   : ${esc(data.network || '-')}`);
  L.push(`│ • Umur Kartu : ${esc(data.cardAge || '-')}`);
  L.push(`│ • Aktif s/d  : ${esc(data.activePeriod || '-')}`);
  L.push(`╰─ Masa Tenggang: ${esc(data.gracePeriod || '-')}`);

  const v = data.volte || {};
  L.push('');
  L.push(`╭─ 📞 <b>VoLTE</b>`);
  L.push(`│ • Area   : ${v.area ? badge.ok + ' Support' : badge.no + ' Tidak'}`);
  L.push(`│ • SIM    : ${v.simcard ? badge.ok + ' Support' : badge.no + ' Tidak'}`);
  L.push(`╰─ Device : ${v.device ? badge.ok + ' Support' : badge.no + ' Tidak'}`);

  L.push('');
  const pkgs = data.packages || [];
  L.push(`╭─ 📦 <b>Paket Aktif</b> <i>(${pkgs.length})</i>`);
  L.push(DIV);

  if (!pkgs.length) {
    L.push(`<i>Tidak ada paket aktif.</i>`);
  } else {
    pkgs.forEach((p, i) => {
      L.push(`<b>${i + 1}. ${esc(p.name)}</b>${p.expired ? `\n   ⏰ <i>${esc(p.expired)}</i>` : ''}`);
      (p.quotas || []).forEach((q) => {
        const pct = Number(q.percent) || 0;
        const mark = pct <= 10 ? ' 🔴' : pct <= 30 ? ' 🟡' : ' 🟢';
        L.push(`   ├ ${esc(q.name)}${mark}`);
        L.push(`   │  <code>${bar(pct)}</code> ${pct}%`);
        L.push(`   └ Sisa: <b>${esc(q.remaining)}</b> / ${esc(q.total)}`);
      });
      if (i < pkgs.length - 1) L.push(SDIV);
    });
  }

  L.push(DIV);
  L.push(`<i>${badge.wait} ${esc(data.time)} • 🕐 ${wibNow()}</i>`);
  L.push(`<i>✨ Powered by ${esc(creator)}</i>`);
  return L.join('\n');
}

function formatCircle(data) {
  const L = [];
  L.push(`<b>🔵 HASIL CEK CIRCLE / AKRAB</b>`);
  L.push(DIV);
  L.push(`📱 Nomor        : <code>${esc(data.msisdn)}</code>`);
  L.push(`${data.canSubscribe ? badge.ok : badge.no} Bisa Subscribe : <b>${data.canSubscribe ? 'YA' : 'TIDAK'}</b>`);
  L.push(`${badge.info} Informasi     : ${esc(data.information || '-')}`);
  if (data.noted) L.push(`📝 Catatan       : ${esc(JSON.stringify(data.noted))}`);
  L.push(DIV);
  L.push(`<i>${badge.wait} ${esc(data.time)} • 🕐 ${wibNow()}</i>`);
  L.push(`<i>✨ Powered by ${esc(creator)}</i>`);
  return L.join('\n');
}

function formatArea(data) {
  const L = [];
  L.push(`<b>🗺️ DAFTAR AREA</b>`);
  L.push(DIV);
  if (data.keyword) L.push(`🔎 Keyword : <code>${esc(data.keyword)}</code>`);
  L.push(`🟢 Akrab       : <b>${data.totalAkrab}</b>`);
  L.push(`🔵 Bebas Puas  : <b>${data.totalBebasPuas}</b>`);
  L.push(DIV);

  const show = (arr, title) => {
    if (!arr.length) return;
    L.push(`<b>${title}</b>`);
    arr.slice(0, 15).forEach((a, i) => {
      L.push(` ${i + 1}. ${esc(a.label)} <i>(${esc(a.value)})</i>`);
    });
    if (arr.length > 15) L.push(`<i> …dan ${arr.length - 15} lainnya</i>`);
    L.push('');
  };
  show(data.areaAkrab, '🟢 Akrab');
  show(data.areaBebasPuas, '🔵 Bebas Puas');
  L.push(DIV);
  L.push(`<i>${badge.wait} ${esc(data.time)} • 🕐 ${wibNow()}</i>`);
  L.push(`<i>✨ Powered by ${esc(creator)}</i>`);
  return L.join('\n');
}

// ============ RUNNERS ============
async function runKuota(chatId, nomor, editMsgId = null) {
  const loading = `⏳ <b>Memproses cek kuota…</b>\n<code>${esc(nomor)}</code>`;
  let msgId = editMsgId;
  if (msgId) {
    await safeEdit(chatId, msgId, loading, { parse_mode: 'HTML' });
  } else {
    const m = await bot.sendMessage(chatId, loading, { parse_mode: 'HTML' });
    msgId = m.message_id;
  }

  try {
    const data = await xlku.check(nomor);
    await safeEdit(chatId, msgId, formatKuota(data), { parse_mode: 'HTML', ...backKeyboard() });
  } catch (err) {
    await safeEdit(
      chatId,
      msgId,
      `❌ <b>Gagal</b>\n<code>${esc(err.message || 'Unknown error')}</code>`,
      { parse_mode: 'HTML', ...backWithRetry('retry_kuota') }
    );
  }
}

async function runCircle(chatId, nomor, editMsgId = null) {
  const loading = `⏳ <b>Memproses cek circle…</b>\n<code>${esc(nomor)}</code>`;
  let msgId = editMsgId;
  if (msgId) {
    await safeEdit(chatId, msgId, loading, { parse_mode: 'HTML' });
  } else {
    const m = await bot.sendMessage(chatId, loading, { parse_mode: 'HTML' });
    msgId = m.message_id;
  }

  try {
    const data = await xlku.circle(nomor);
    await safeEdit(chatId, msgId, formatCircle(data), { parse_mode: 'HTML', ...backKeyboard() });
  } catch (err) {
    await safeEdit(
      chatId,
      msgId,
      `❌ <b>Gagal</b>\n<code>${esc(err.message || 'Unknown error')}</code>`,
      { parse_mode: 'HTML', ...backWithRetry('retry_circle') }
    );
  }
}

async function runArea(chatId, keyword, editMsgId = null) {
  const loading = `⏳ <b>Mengambil daftar area…</b>`;
  let msgId = editMsgId;
  if (msgId) {
    await safeEdit(chatId, msgId, loading, { parse_mode: 'HTML' });
  } else {
    const m = await bot.sendMessage(chatId, loading, { parse_mode: 'HTML' });
    msgId = m.message_id;
  }

  try {
    const data = await xlku.area(keyword);
    await safeEdit(chatId, msgId, formatArea(data), { parse_mode: 'HTML', ...backKeyboard() });
  } catch (err) {
    await safeEdit(
      chatId,
      msgId,
      `❌ <b>Gagal</b>\n<code>${esc(err.message || 'Unknown error')}</code>`,
      { parse_mode: 'HTML', ...backWithRetry('retry_area') }
    );
  }
}

// ============ /start ============
bot.onText(/^\/start/, async (msg) => {
  const chatId = msg.chat.id;
  sessions.set(chatId, { state: 'idle' });

  const ok = await checkJoin(msg.from.id);
  if (!ok) return sendForceJoin(chatId);

  return sendMainMenu(chatId, null, msg.from.first_name || '');
});

// ============ /help ============
bot.onText(/^\/help/, async (msg) => {
  const chatId = msg.chat.id;
  if (!(await checkJoin(msg.from.id))) return sendForceJoin(chatId);

  bot.sendMessage(
    chatId,
    `<b>📖 BANTUAN</b>\n${DIV}\n` +
      `/start — Menu utama\n` +
      `/help — Bantuan ini\n` +
      `/cek &lt;nomor&gt; — Cek kuota\n` +
      `/circle &lt;nomor&gt; — Cek circle\n` +
      `/area [kota] — Cek area\n\n` +
      `Contoh: <code>/cek 083112345678</code>`,
    { parse_mode: 'HTML', ...backKeyboard() }
  );
});

// ============ COMMAND LANGSUNG ============
bot.onText(/^\/cek(?:@\w+)?\s*(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  if (!(await checkJoin(msg.from.id))) return sendForceJoin(chatId);
  const num = normalizeNumber(match[1]);
  if (!isValidNumber(num))
    return bot.sendMessage(chatId, '❌ Nomor tidak valid. Contoh: <code>/cek 083112345678</code>', {
      parse_mode: 'HTML',
      ...backKeyboard()
    });
  await runKuota(chatId, num);
});

bot.onText(/^\/circle(?:@\w+)?\s*(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  if (!(await checkJoin(msg.from.id))) return sendForceJoin(chatId);
  const num = normalizeNumber(match[1]);
  if (!isValidNumber(num))
    return bot.sendMessage(chatId, '❌ Nomor tidak valid. Contoh: <code>/circle 083112345678</code>', {
      parse_mode: 'HTML',
      ...backKeyboard()
    });
  await runCircle(chatId, num);
});

bot.onText(/^\/area(?:@\w+)?\s*(.*)/, async (msg, match) => {
  const chatId = msg.chat.id;
  if (!(await checkJoin(msg.from.id))) return sendForceJoin(chatId);
  await runArea(chatId, match[1] || '');
});

// ============ CALLBACK ============
bot.on('callback_query', async (q) => {
  console.log('[CB]', q.data, 'from', q.from.id);

  const chatId = q.message.chat.id;
  const msgId = q.message.message_id;
  const data = q.data;

  await bot.answerCallbackQuery(q.id).catch(() => {});

  // ---- VERIFY JOIN ----
  if (data === 'verify_join') {
    // Reset cache supaya cek ulang fresh
    joinCache.delete(q.from.id);
    const res = await checkJoinDetailed(q.from.id);

    if (res.ok) {
      // Kalau ada error cek (bot bukan admin), tetap izinkan user dengan warning
      if (res.errors.length) {
        await bot
          .answerCallbackQuery(q.id, {
            text: '⚠️ Verifikasi lolos, tapi bot belum bisa cek channel/grup (bot bukan admin).',
            show_alert: true
          })
          .catch(() => {});
      } else {
        await bot
          .answerCallbackQuery(q.id, { text: '✅ Verifikasi berhasil!', show_alert: false })
          .catch(() => {});
      }
      return sendMainMenu(chatId, msgId, q.from.first_name || '');
    }

    // Masih belum join → beri alert jelas
    await bot
      .answerCallbackQuery(q.id, {
        text: '❌ Kamu belum join semua channel/grup. Silakan join dulu lalu klik lagi.',
        show_alert: true
      })
      .catch(() => {});

    // Jangan kirim force join lagi kalau pesan sudah sama (biar ga error "not modified")
    // Cukup diam karena alert sudah muncul
    return;
  }

  // ---- GUARD ----
  if (!(await checkJoin(q.from.id))) return sendForceJoin(chatId, msgId);

  if (data === 'menu_main') {
    sessions.set(chatId, { state: 'idle' });
    return sendMainMenu(chatId, msgId, q.from.first_name || '');
  }

  if (data === 'menu_kuota') {
    sessions.set(chatId, { state: 'await_kuota' });
    return safeEdit(
      chatId,
      msgId,
      `<b>📶 CEK KUOTA</b>\n${DIV}\nKirim nomor XL / Axis.\nContoh: <code>083112345678</code>`,
      { parse_mode: 'HTML', ...backKeyboard() }
    );
  }

  if (data === 'menu_circle') {
    sessions.set(chatId, { state: 'await_circle' });
    return safeEdit(
      chatId,
      msgId,
      `<b>🔵 CEK CIRCLE / AKRAB</b>\n${DIV}\nKirim nomor XL / Axis.\nContoh: <code>083112345678</code>`,
      { parse_mode: 'HTML', ...backKeyboard() }
    );
  }

  if (data === 'menu_area') {
    sessions.set(chatId, { state: 'await_area' });
    return safeEdit(
      chatId,
      msgId,
      `<b>🗺️ CEK AREA</b>\n${DIV}\nKirim nama kota/kabupaten, atau ketik <code>-</code> untuk semua area.\nContoh: <code>jakarta</code>`,
      { parse_mode: 'HTML', ...backKeyboard() }
    );
  }

  if (data === 'menu_about') {
    const text =
      `<b>ℹ️ TENTANG BOT & PANDUAN</b>\n${DIV}\n` +
      `🤖 <b>XL-Ku Bot</b> adalah bot Telegram untuk mengecek informasi kartu XL / Axis secara praktis dan cepat.\n\n` +
      `<b>🎯 Fitur Utama</b>\n` +
      `  • <b>Cek Kuota</b> — paket aktif, sisa kuota, masa aktif, VoLTE\n` +
      `  • <b>Cek Circle</b> — status bisa subscribe paket akrab\n` +
      `  • <b>Cek Area</b> — daftar area Akrab & Bebas Puas per kota\n\n` +
      `${SDIV}\n` +
      `<b>📖 CARA PAKAI</b>\n` +
      `<b>1.</b> Tekan tombol menu <i>Cek Kuota / Circle / Area</i>\n` +
      `<b>2.</b> Kirim nomor XL/Axis (contoh: <code>083112345678</code>)\n` +
      `<b>3.</b> Tunggu hasil muncul (≈ 2–3 detik)\n` +
      `<b>4.</b> Tekan <i>⬅️ Kembali</i> untuk ke menu utama\n\n` +
      `<b>⌨️ Perintah Cepat</b>\n` +
      `<code>/start</code> — menu utama\n` +
      `<code>/cek 08xxxx</code> — cek kuota\n` +
      `<code>/circle 08xxxx</code> — cek circle\n` +
      `<code>/area jakarta</code> — cek area\n\n` +
      `${SDIV}\n` +
      `<b>⚠️ Catatan</b>\n` +
      `  • Nomor harus nomor XL / Axis\n` +
      `  • Bot hanya menampilkan info publik\n` +
      `  • Gunakan dengan bijak & bertanggung jawab\n\n` +
      `<b>🔒 Privasi</b>\n` +
      `Bot tidak menyimpan nomor yang kamu cek. Data hanya diproses sesaat.\n\n` +
      `${DIV}\n` +
      `<b>👨‍💻 Scraper</b> : ${esc(creator)}\n` +
      `<b>📢 Channel</b> : <a href="${channelUrl}">Klik disini</a>\n` +
      `<i>Terima kasih sudah menggunakan bot ini 🙏</i>`;
    return safeEdit(chatId, msgId, text, {
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...backKeyboard()
    });
  }

  if (data === 'retry_kuota' || data === 'retry_circle' || data === 'retry_area') {
    const s = sessions.get(chatId) || {};
    if (data === 'retry_area') return runArea(chatId, s.lastKeyword || '', msgId);
    if (!s.lastNumber)
      return safeEdit(chatId, msgId, '⚠️ Sesi habis, silakan mulai ulang.', {
        parse_mode: 'HTML',
        ...backKeyboard()
      });
    if (data === 'retry_kuota') return runKuota(chatId, s.lastNumber, msgId);
    return runCircle(chatId, s.lastNumber, msgId);
  }
});

// ============ TEXT HANDLER ============
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  if (!msg.text || msg.text.startsWith('/')) return;

  if (!(await checkJoin(msg.from.id))) return sendForceJoin(chatId);

  const s = sessions.get(chatId) || { state: 'idle' };

  if (s.state === 'await_kuota' || s.state === 'await_circle') {
    const num = normalizeNumber(msg.text);
    if (!isValidNumber(num))
      return bot.sendMessage(chatId, '❌ Nomor tidak valid. Coba lagi.', backKeyboard());
    s.lastNumber = num;
    sessions.set(chatId, s);
    if (s.state === 'await_kuota') return runKuota(chatId, num);
    return runCircle(chatId, num);
  }

  if (s.state === 'await_area') {
    const kw = msg.text.trim() === '-' ? '' : msg.text.trim();
    s.lastKeyword = kw;
    sessions.set(chatId, s);
    return runArea(chatId, kw);
  }

  sendMainMenu(chatId);
});

// ============ ERROR ============
bot.on('polling_error', (e) => console.error('[polling_error]', e.message));
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e));

console.log('🤖 XL-Ku Bot running…');
