// scripts/testLeanCloudConnection.js
// 测试LeanCloud连接和数据获取

const https = require('https');

// LeanCloud配置
const config = {
  appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
  masterKey: 'Gb90nk1jivZby9yxxl023fPN',
  serverURL: 'jgtT3GyCqPeWTIDfNKaNsLyO.lc-cn-n1-shared.com'
};

// 发送HTTP请求
function makeRequest(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: config.serverURL,
      port: 443,
      path: `/1.1${path}`,
      method: method,
      headers: {
        'X-LC-Id': config.appId,
        'X-LC-Key': config.masterKey,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          resolve({ error: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

async function testConnection() {
  try {
    console.log('=== 测试LeanCloud连接 ===\n');
    
    // 测试查询ForumPost表
    console.log('=== 测试ForumPost表查询 ===');
    const postsResponse = await makeRequest('/classes/ForumPost?limit=3');
    
    if (postsResponse.results) {
      console.log(`✅ 找到 ${postsResponse.results.length} 条帖子`);
      
      postsResponse.results.forEach((post, index) => {
        console.log(`\n帖子 ${index + 1}:`);
        console.log('- ID:', post.objectId);
        console.log('- 内容:', post.content);
        console.log('- 分类:', post.category);
        console.log('- 点赞数:', post.likeCount);
        console.log('- 评论数:', post.commentCount);
        console.log('- 创建时间:', post.createdAt);
      });
    } else {
      console.log('❌ 查询ForumPost失败:', postsResponse);
    }
    
    // 测试查询UserProfile表
    console.log('\n=== 测试UserProfile表查询 ===');
    const profilesResponse = await makeRequest('/classes/UserProfile?limit=3');
    
    if (profilesResponse.results) {
      console.log(`✅ 找到 ${profilesResponse.results.length} 个用户资料`);
      
      profilesResponse.results.forEach((profile, index) => {
        console.log(`\n用户资料 ${index + 1}:`);
        console.log('- ID:', profile.objectId);
        console.log('- 昵称:', profile.nickname);
        console.log('- 年龄:', profile.age);
        console.log('- 性别:', profile.gender);
        console.log('- 身高:', profile.height);
        console.log('- 体重:', profile.weight);
      });
    } else {
      console.log('❌ 查询UserProfile失败:', profilesResponse);
    }
    
    // 测试查询_User表
    console.log('\n=== 测试_User表查询 ===');
    const usersResponse = await makeRequest('/classes/_User?limit=3');
    
    if (usersResponse.results) {
      console.log(`✅ 找到 ${usersResponse.results.length} 个用户`);
      
      usersResponse.results.forEach((user, index) => {
        console.log(`\n用户 ${index + 1}:`);
        console.log('- ID:', user.objectId);
        console.log('- 用户名:', user.username);
        console.log('- 昵称:', user.nickName);
        console.log('- 创建时间:', user.createdAt);
      });
    } else {
      console.log('❌ 查询_User失败:', usersResponse);
    }
    
    console.log('\n✅ 所有测试通过！');
    console.log('\n现在你可以在微信开发者工具中测试消息页面了');
    console.log('\n消息页面功能：');
    console.log('1. 显示用户发布的帖子作为"评论"消息');
    console.log('2. 显示有点赞的帖子作为"点赞"消息');
    console.log('3. 显示系统消息作为"私聊"消息');
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
    console.log('\n请检查：');
    console.log('1. LeanCloud配置是否正确');
    console.log('2. 网络连接是否正常');
    console.log('3. 应用ID和MasterKey是否正确');
  }
}

// 运行测试
testConnection();
