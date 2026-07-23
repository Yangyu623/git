"use strict";
/**
 * 小静 Telegram Bot
 * 在 Telegram 里像微信好友一样聊天
 *
 * 使用方法:
 * 1. Telegram 搜索 @BotFather，发送 /newbot 创建机器人
 * 2. 拿到 Token，填入 .env: TELEGRAM_TOKEN=你的token
 * 3. 运行: node dist/telegram-bot.js
 * 4. 在 Telegram 搜索你的机器人名字，开始聊天！
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_telegram_bot_api_1 = __importDefault(require("node-telegram-bot-api"));
const companion_1 = require("./companion");
const TOKEN = process.env.TELEGRAM_TOKEN;
if (!TOKEN || TOKEN === 'your-telegram-token') {
    console.error('请先设置 TELEGRAM_TOKEN 环境变量');
    console.error('1. Telegram 搜索 @BotFather');
    console.error('2. 发送 /newbot 创建机器人');
    console.error('3. 将 Token 填入 .env 文件');
    process.exit(1);
}
const bot = new node_telegram_bot_api_1.default(TOKEN, { polling: true });
const companion = new companion_1.XiaoyueCompanion();
// 打字状态管理
const typingUsers = new Map();
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from?.username || msg.from?.first_name || String(chatId);
    const text = msg.text;
    // 忽略非文本消息
    if (!text)
        return;
    console.log(`[TG] ${userId}: ${text.substring(0, 50)}`);
    // 发送"正在输入..."状态
    try {
        await bot.sendChatAction(chatId, 'typing');
    }
    catch (e) { }
    // 模拟真人的打字延迟 (1-3秒)
    const delay = 1000 + Math.random() * 2000;
    await new Promise(resolve => setTimeout(resolve, delay));
    try {
        const result = await companion.respond({
            userId: `tg-${userId}`,
            message: text,
            hour: new Date().getHours()
        });
        await bot.sendMessage(chatId, result.reply);
        console.log(`[TG] 小静 → ${userId}: ${result.reply.substring(0, 50)}`);
    }
    catch (error) {
        console.error('[TG Error]', error.message);
        await bot.sendMessage(chatId, '...信号不太好，等下再说');
    }
});
console.log('');
console.log('========================================');
console.log('  🌟 小静 Telegram Bot 已上线！');
console.log('========================================');
console.log('  在 Telegram 搜索你的机器人开始聊天');
console.log('========================================');
console.log('');
// 优雅退出
process.on('SIGINT', () => {
    console.log('小静下线了...');
    bot.stopPolling();
    process.exit(0);
});
