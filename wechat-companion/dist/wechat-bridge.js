"use strict";
/**
 * 微信桥接 - 把小静接入微信
 *
 * 方案1: 企业微信群机器人 (推荐，免费，安全)
 * 方案2: 个人微信桥接 (需扫码，有封号风险)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const axios_1 = __importDefault(require("axios"));
const companion_1 = require("./companion");
const app = (0, express_1.default)();
exports.app = app;
app.use(express_1.default.json());
const companion = new companion_1.XiaoyueCompanion();
// ============================================================
// 企业微信群机器人 Webhook 接入
// ============================================================
// 步骤:
// 1. 注册企业微信 (work.weixin.qq.com)
// 2. 创建群聊，添加群机器人
// 3. 获取 Webhook URL，填入下方 WECHAT_WEBHOOK
// 4. 将此服务部署到公网 (或用 ngrok 穿透)
// 5. 在企业微信后台配置消息回调 URL
const WECHAT_WEBHOOK = process.env.WECHAT_WEBHOOK_URL || '';
// 接收企业微信消息
app.post('/wechat/callback', async (req, res) => {
    try {
        const { FromUserName, Content, MsgType } = req.body?.Msg || req.body || {};
        if (MsgType !== 'text' || !Content) {
            return res.send('success');
        }
        const userId = FromUserName || 'wechat-user';
        console.log('[微信]', userId, ':', Content);
        const result = await companion.respond({
            userId,
            message: Content,
            hour: new Date().getHours()
        });
        // 通过 Webhook 回复
        if (WECHAT_WEBHOOK) {
            await axios_1.default.post(WECHAT_WEBHOOK, {
                msgtype: 'text',
                text: { content: result.reply }
            });
        }
        res.send('success');
    }
    catch (error) {
        console.error('[微信回调错误]', error.message);
        res.send('success');
    }
});
// ============================================================
// 方案2: 个人微信扫码登录 (使用 wechaty)
// ============================================================
// npm install wechaty qrcode-terminal
// 然后取消下方注释:
/*
import { WechatyBuilder } from 'wechaty';
import QRCode from 'qrcode-terminal';

async function startWechatBot() {
  const bot = WechatyBuilder.build({ name: 'xiaojing' });

  bot.on('scan', (qrcode: string) => {
    QRCode.generate(qrcode, { small: true });
    console.log('请用微信扫描上方二维码登录');
  });

  bot.on('login', (user: any) => {
    console.log('小静已登录微信:', user.name());
  });

  bot.on('message', async (msg: any) => {
    if (msg.self() || msg.type() !== 7) return; // 忽略自己和非文本
    
    const text = msg.text();
    const userId = msg.talker().name();
    console.log('[微信]', userId, ':', text);

    const result = await companion.respond({
      userId,
      message: text,
      hour: new Date().getHours()
    });

    await msg.say(result.reply);
  });

  await bot.start();
}
*/
// 启动
if (require.main === module) {
    require('dotenv').config();
    const PORT = 3001;
    app.listen(PORT, () => {
        console.log('微信桥接服务启动: http://localhost:' + PORT);
        console.log('回调地址: http://localhost:' + PORT + '/wechat/callback');
    });
}
