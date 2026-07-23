# 🌟 小跃 - 你的微信AI好友

把 AI 变成你的微信好友，24小时在线陪聊！

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置 API Key
copy .env.example .env
# 编辑 .env，填入智谱AI API Key
# 获取地址: https://open.bigmodel.cn/

# 3. 编译运行
npm run build
node dist/server.js

# 4. 打开浏览器
# http://localhost:3000
```

或者直接双击 `start.bat` 一键启动！

## 三种使用方式

### 方式1: 网页聊天 🌐
启动后打开 `http://localhost:3000`，像用微信一样聊天。

### 方式2: 命令行聊天 💻
```bash
npm run build
node dist/wechat-bridge.js
```

### 方式3: 接入微信 📱

#### 方案A: 企业微信群机器人 (推荐)

1. 创建企业微信机器人，获取 Webhook URL
2. 配置消息转发：

```javascript
// 在你的消息转发服务中
const axios = require('axios');
app.post('/wechat-webhook', async (req, res) => {
  const { userId, message } = req.body;
  const resp = await axios.post('http://localhost:3000/api/chat', {
    userId, message
  });
  // 发送回企业微信
  await axios.post(WECHAT_WEBHOOK_URL, {
    msgtype: 'text',
    text: { content: resp.data.reply }
  });
});
```

#### 方案B: 微信公众号

使用公众号的客服消息 API 对接 `/api/chat` 接口。

#### 方案C: 个人微信桥接

可使用 wechaty 等开源工具扫码登录个人微信，将消息转发到 `/api/chat`。

> ⚠️ 注意: 个人微信自动化有封号风险，建议使用企业微信或公众号。

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/chat` | POST | 发送消息，返回回复 |
| `/api/stats` | GET | 查看对话统计 |
| `/api/clear/:userId` | POST | 清除对话历史 |
| `/api/health` | GET | 健康检查 |

### 请求示例

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"userId":"user001","message":"今天好累啊"}'
```

响应:
```json
{
  "success": true,
  "reply": "辛苦了！我也刚写完代码呢 💻 休息一下喝杯水吧～",
  "scene": "mood_tired",
  "mood": "sad"
}
```

## 项目结构

```
wechat-companion/
├── src/
│   ├── server.ts          # Express 服务端 + WebSocket
│   ├── companion.ts       # 对话引擎
│   ├── personality.ts     # 小跃人设 + 场景模板
│   └── wechat-bridge.ts   # 微信桥接 + CLI 模式
├── public/
│   └── index.html         # 网页聊天界面
├── start.bat              # 一键启动
├── package.json
└── .env.example
```

## 技术栈

- **对话引擎**: 智谱AI GLM-4-Flash
- **服务框架**: Express + WebSocket
- **语言**: TypeScript
- **运行环境**: Node.js >= 18

## 无 API Key 也能用

不配置 API Key 也能聊天！小跃会用内置的规则引擎回复，覆盖问候、心情、日常等场景。

配置 API Key 后启用 AI 智能对话，体验更好。
