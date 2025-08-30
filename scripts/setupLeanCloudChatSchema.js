/**
 * 使用 REST API + MasterKey 自动创建聊天相关数据表
 * 注意：请在本地 Node.js 环境执行：node scripts/setupLeanCloudChatSchema.js
 * 表：
 *  - Friendship：好友关系
 *  - PrivateConversation：私聊会话
 *  - PrivateMessage：私聊消息
 */

const https = require('https');

// 请确保以下凭据与应用一致（来自 utils/config.js / app.js）
const APP_ID = 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz';
const MASTER_KEY = 'Gb90nk1jivZby9yxxl023fPN';
const SERVER = 'jgtt3gyc.lc-cn-n1-shared.com';

function request(method, path, data) {
  const options = {
    hostname: SERVER,
    port: 443,
    path,
    method,
    headers: {
      'X-LC-Id': APP_ID,
      'X-LC-Key': `${MASTER_KEY},master`,
      'Content-Type': 'application/json'
    }
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => raw += chunk);
      res.on('end', () => {
        try {
          const json = raw ? JSON.parse(raw) : {};
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(json);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${raw}`));
          }
        } catch (e) {
          reject(new Error(`Parse error: ${e.message}; raw=${raw}`));
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function createClassIfNotExists(name, fields) {
  try {
    // 尝试获取 schema
    await request('GET', `/1.1/schemas/${encodeURIComponent(name)}`);
    console.log(`✅ 已存在: ${name}`);
  } catch (e) {
    const msg = String(e.message || '');
    const notExists = msg.includes('404') || msg.includes('The class is not exists');
    if (!notExists) throw e;
    console.log(`➕ 创建表: ${name}`);
    await request('POST', '/1.1/schemas', {
      className: name,
      fields
    });
    console.log(`✅ 创建成功: ${name}`);
  }
}

// 在共享域名下 /1.1/schemas 可能不可用，CLP 请在控制台设置
async function setClassLevelPermissions() {
  console.log('ℹ️ 跳过 CLP API 设置，请在控制台手动配置该三张表的权限');
}

async function main() {
  // Friendship
  // 通过首次写入对象自动创建 Friendship
  console.log('➕ 准备创建 Friendship（首条记录）');
  await request('POST', '/1.1/classes/Friendship', {
    user: { __type: 'Pointer', className: '_User', objectId: '68ab1ff99d67ec3689097640' },
    friendProfile: { __type: 'Pointer', className: 'UserProfile', objectId: '68ab2040a2e7070c576e7dba' },
    remark: '示例好友',
    isBlocked: false
  });
  console.log('✅ Friendship 表已可用');
  await setClassLevelPermissions();

  // PrivateConversation
  // 通过首次写入对象自动创建 PrivateConversation
  console.log('➕ 准备创建 PrivateConversation（首条记录）');
  const conv = await request('POST', '/1.1/classes/PrivateConversation', {
    members: ['68ab1ff99d67ec3689097640', '68ad351b90ed2201c4743bf8'],
    lastMessageText: 'hi',
    lastMessageAt: { __type: 'Date', iso: new Date().toISOString() },
    unreadMap: { '68ab1ff99d67ec3689097640': 0, '68ad351b90ed2201c4743bf8': 1 }
  });
  console.log('✅ PrivateConversation 表已可用');
  await setClassLevelPermissions();

  // PrivateMessage
  // 通过首次写入对象自动创建 PrivateMessage
  console.log('➕ 准备创建 PrivateMessage（首条记录）');
  await request('POST', '/1.1/classes/PrivateMessage', {
    conversation: { __type: 'Pointer', className: 'PrivateConversation', objectId: conv.objectId },
    fromUser: { __type: 'Pointer', className: '_User', objectId: '68ab1ff99d67ec3689097640' },
    toUser: { __type: 'Pointer', className: '_User', objectId: '68ad351b90ed2201c4743bf8' },
    text: 'hello',
    status: 'sent'
  });
  console.log('✅ PrivateMessage 表已可用');
  await setClassLevelPermissions();

  console.log('🎉 聊天相关表结构完成（通过首条记录自动创建）');
}

main().catch((e) => {
  console.error('❌ 失败:', e.message);
  process.exit(1);
});


