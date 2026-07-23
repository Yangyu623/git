"use strict";
/**
 * 小静 个人微信 Bot
 *
 * ⚠️ 警告：微信个人号自动化有封号风险！
 * 请使用不重要的微信号测试
 *
 * 使用步骤：
 * 1. 运行: node dist/wechat-bot.js
 * 2. 终端会显示二维码
 * 3. 用微信扫描二维码登录
 * 4. 任何人给你发消息，小静都会自动回复
 */
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const wechaty_1 = require("wechaty");
const companion_1 = require("./companion");
const companion = new companion_1.XiaoyueCompanion();
const bot = wechaty_1.WechatyBuilder.build({
    name: 'xiaojing',
    // puppet: 'wechaty-puppet-wechat4u',
});
bot.on('scan', (qrcode, status) => {
    // 在终端显示二维码链接
    console.log('\n📱 请用微信扫描下方二维码登录：');
    console.log('https://wechaty.js.org/qrcode/' + encodeURIComponent(qrcode));
    console.log(`状态: ${status}\n`);
});
bot.on('login', (user) => {
    console.log(`\n✅ 小静已登录微信: ${user.name()}\n`);
    console.log('现在任何人给你发消息，小静都会回复！');
    console.log('按 Ctrl+C 退出\n');
});
bot.on('logout', (user) => {
    console.log(`\n❌ ${user.name()} 已退出登录\n`);
});
bot.on('message', async (msg) => {
    // 忽略自己的消息
    if (msg.self())
        return;
    const text = msg.text();
    if (!text)
        return;
    const talker = msg.talker();
    const userId = talker.name() || talker.id;
    const room = msg.room();
    // 群聊里只回复 @自己的消息
    if (room) {
        const mentionSelf = text.includes('@小静') || text.includes('@小跃');
        if (!mentionSelf)
            return;
    }
    console.log(`[微信] ${userId}: ${text.substring(0, 50)}`);
    try {
        const result = await companion.respond({
            userId: `wx-${userId}`,
            message: text,
            hour: new Date().getHours()
        });
        // 模拟打字延迟
        const delay = 1000 + Math.random() * 2000;
        await new Promise(resolve => setTimeout(resolve, delay));
        await msg.say(result.reply);
        console.log(`[微信] 小静 → ${userId}: ${result.reply.substring(0, 50)}`);
    }
    catch (error) {
        console.error('[微信错误]', error.message);
    }
});
bot.start()
    .then(() => console.log('🤖 微信 Bot 启动中...'))
    .catch((e) => console.error('启动失败:', e.message));
