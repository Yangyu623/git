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
import http from 'http';
import { XiaoyueCompanion } from './companion';
declare const app: import("express-serve-static-core").Express;
declare const server: http.Server<typeof http.IncomingMessage, typeof http.ServerResponse>;
declare const companion: XiaoyueCompanion;
export { app, server, companion };
