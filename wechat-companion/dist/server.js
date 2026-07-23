"use strict";
/**
 * 小跃微信好友 - Express 服务端
 *
 * 提供 HTTP API 让各种微信桥接方式接入：
 * 1. 企业微信机器人 webhook
 * 2. 个人微信桥接工具
 * 3. 微信公众号
 * 4. 测试网页聊天
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.companion = exports.server = exports.app = void 0;
require("dotenv/config");
// 全局错误处理，防止crash
process.on('unhandledRejection', (reason) => {
    console.error('[unhandledRejection]', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
    console.error('[uncaughtException]', err.message);
});
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = __importDefault(require("http"));
const ws_1 = require("ws");
const companion_1 = require("./companion");
const app = (0, express_1.default)();
exports.app = app;
const server = http_1.default.createServer(app);
exports.server = server;
const wss = new ws_1.WebSocketServer({ server });
const companion = new companion_1.XiaoyueCompanion();
exports.companion = companion;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// 静态文件服务
app.use(express_1.default.static('public'));
// ============================================================
// HTTP API
// ============================================================
app.post('/api/chat', async (req, res) => {
    try {
        const { userId, message } = req.body;
        if (!userId || !message) {
            return res.status(400).json({ error: 'userId and message are required' });
        }
        console.log('[chat] ' + userId + ': ' + message.substring(0, 50));
        const result = await companion.respond({ userId, message, hour: new Date().getHours() });
        console.log('[chat] scene=' + result.scene + ' reply=' + (result.reply || '').substring(0, 50));
        broadcast({ type: 'reply', userId, message: result.reply, scene: result.scene, mood: result.mood, timestamp: Date.now() });
        res.json({ success: true, reply: result.reply, scene: result.scene, mood: result.mood });
    }
    catch (error) {
        console.error('[chat ERROR]', error.message || error);
        res.status(500).json({ success: false, error: error.message || 'unknown error', reply: '...服务器出错了，等我一会' });
    }
});
app.get('/api/stats', (req, res) => {
    res.json(companion.getStats());
});
app.post('/api/clear/:userId', (req, res) => {
    const { userId } = req.params;
    companion.clearHistory(userId);
    res.json({ success: true });
});
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', name: '小跃', time: new Date().toISOString() });
});
// ============================================================
// WebSocket
// ============================================================
const clients = new Set();
wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('[WebSocket] 客户端连接，在线:', clients.size);
    ws.send(JSON.stringify({
        type: 'system',
        message: '小跃上线啦！👋',
        timestamp: Date.now()
    }));
    ws.on('message', async (data) => {
        try {
            const msg = JSON.parse(data.toString());
            if (msg.type === 'chat') {
                const result = await companion.respond({
                    userId: msg.userId || 'ws-user',
                    message: msg.message,
                    hour: new Date().getHours()
                });
                ws.send(JSON.stringify({
                    type: 'reply',
                    message: result.reply,
                    scene: result.scene,
                    mood: result.mood,
                    timestamp: Date.now()
                }));
            }
        }
        catch (error) {
            ws.send(JSON.stringify({ type: 'error', message: '消息解析失败' }));
        }
    });
    ws.on('close', () => {
        clients.delete(ws);
    });
});
function broadcast(data) {
    const msg = JSON.stringify(data);
    clients.forEach(client => {
        if (client.readyState === ws_1.WebSocket.OPEN) {
            client.send(msg);
        }
    });
}
// ============================================================
// 启动服务
// ============================================================
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log('');
    console.log('========================================');
    console.log('  🌟 小跃微信好友服务已启动！');
    console.log('========================================');
    console.log(`  HTTP API:  http://localhost:${PORT}/api`);
    console.log(`  WebSocket: ws://localhost:${PORT}`);
    console.log(`  聊天页面:  http://localhost:${PORT}`);
    console.log('========================================');
    console.log('');
    const apiKey = process.env.ZHIPU_API_KEY;
    if (!apiKey || apiKey === 'your-api-key-here') {
        console.log('⚠️  未配置智谱AI API Key，使用本地规则引擎');
        console.log('   编辑 .env 文件设置 ZHIPU_API_KEY 启用AI对话');
    }
    else {
        console.log('✅ AI 对话引擎已就绪 (glm-4-flash)');
    }
    console.log('');
});
