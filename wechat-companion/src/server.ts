/**
 * 小跃微信好友 - Express 服务端
 * 
 * 提供 HTTP API 让各种微信桥接方式接入：
 * 1. 企业微信机器人 webhook
 * 2. 个人微信桥接工具
 * 3. 微信公众号
 * 4. 测试网页聊天
 */

import 'dotenv/config';

// 全局错误处理，防止crash
process.on('unhandledRejection', (reason: any) => {
  console.error('[unhandledRejection]', reason?.message || reason);
});
process.on('uncaughtException', (err: Error) => {
  console.error('[uncaughtException]', err.message);
});
import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { XiaoyueCompanion } from './companion';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const companion = new XiaoyueCompanion();

app.use(cors());
app.use(express.json());

// 静态文件服务
app.use(express.static('public'));

// ============================================================
// HTTP API
// ============================================================

app.post('/api/chat', async (req: any, res: any) => {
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
  } catch (error: any) {
    console.error('[chat ERROR]', error.message || error);
    res.status(500).json({ success: false, error: error.message || 'unknown error', reply: '...服务器出错了，等我一会' });
  }
});

app.get('/api/stats', (req: any, res: any) => {
  res.json(companion.getStats());
});

app.post('/api/clear/:userId', (req: any, res: any) => {
  const { userId } = req.params;
  companion.clearHistory(userId);
  res.json({ success: true });
});

app.get('/api/health', (req: any, res: any) => {
  res.json({ status: 'ok', name: '小跃', time: new Date().toISOString() });
});

// ============================================================
// WebSocket
// ============================================================

const clients = new Set<WebSocket>();

wss.on('connection', (ws: WebSocket) => {
  clients.add(ws);
  console.log('[WebSocket] 客户端连接，在线:', clients.size);

  ws.send(JSON.stringify({
    type: 'system',
    message: '小跃上线啦！👋',
    timestamp: Date.now()
  }));

  ws.on('message', async (data: Buffer) => {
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
    } catch (error) {
      ws.send(JSON.stringify({ type: 'error', message: '消息解析失败' }));
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
  });
});

function broadcast(data: any) {
  const msg = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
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
  } else {
    console.log('✅ AI 对话引擎已就绪 (glm-4-flash)');
  }
  console.log('');
});

export { app, server, companion };
