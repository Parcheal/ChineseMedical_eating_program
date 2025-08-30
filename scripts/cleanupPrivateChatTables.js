// scripts/cleanupPrivateChatTables.js
// 清理LeanCloud中不需要的私聊相关数据表

const AV = require('../libs/av-core-min.js');

// 配置
const config = {
  appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
  appKey: 'uyZERsgcLRLRikQXbNXbIieo',
  serverURL: 'https://jgtt3gyc.lc-cn-n1-shared.com'
};

// 设置Node.js适配器
AV.setAdapters({
  request: require('https'),
  storage: {
    getItem: (key) => null,
    setItem: (key, value) => {},
    removeItem: (key) => {},
    getItemAsync: async (key) => null,
    setItemAsync: async (key, value) => {},
    removeItemAsync: async (key) => {}
  }
});

// 初始化
AV.init(config);

async function cleanupPrivateChatTables() {
  console.log('开始清理私聊相关数据表...\n');

  const tablesToCleanup = [
    'PrivateConversation',  // 私聊会话
    'PrivateMessage',       // 私聊消息
    'Friendship'            // 用户关注关系（因为没有私聊功能，关注功能也没用了）
  ];

  for (const tableName of tablesToCleanup) {
    try {
      console.log(`=== 清理 ${tableName} 表 ===`);
      
      // 查询表中的所有数据
      const query = new AV.Query(tableName);
      query.limit(1000); // 设置较大的限制
      
      const records = await query.find();
      
      if (records.length === 0) {
        console.log(`${tableName} 表中没有数据或表不存在`);
        continue;
      }
      
      console.log(`找到 ${records.length} 条记录，准备删除...`);
      
      // 批量删除记录
      await AV.Object.destroyAll(records);
      
      console.log(`${tableName} 表清理完成，已删除 ${records.length} 条记录`);
      
    } catch (error) {
      if (error.code === 101) {
        console.log(`${tableName} 表不存在，跳过清理`);
      } else {
        console.error(`清理 ${tableName} 表失败:`, error);
      }
    }
  }

  console.log('\n=== 清理完成 ===');
  console.log('已清理的数据表：');
  console.log('❌ PrivateConversation - 私聊会话（已删除）');
  console.log('❌ PrivateMessage - 私聊消息（已删除）');
  console.log('❌ Friendship - 用户关注关系（已删除）');
  
  console.log('\n保留的数据表：');
  console.log('✅ _User - 用户基础信息');
  console.log('✅ UserProfile - 用户详细资料');
  console.log('✅ ForumPost - 论坛帖子');
  console.log('✅ PostComment - 帖子评论');
  console.log('✅ PostLike - 帖子点赞');
  console.log('✅ PostFavorite - 帖子收藏');
  console.log('✅ Message - 系统消息通知');
  console.log('✅ MealRecord - 饮食记录');
  console.log('✅ EmotionRecord - 情绪记录');
  console.log('✅ WeeklyChallenge - 周挑战');
  console.log('✅ HealthCheckin - 健康打卡');
}

// 运行清理脚本
cleanupPrivateChatTables().then(() => {
  console.log('\n脚本执行完成');
}).catch(error => {
  console.error('脚本执行失败:', error);
});
