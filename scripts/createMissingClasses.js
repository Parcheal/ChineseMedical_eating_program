// scripts/createMissingClasses.js
// 创建缺失的LeanCloud数据表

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

async function createMissingClasses() {
  console.log('开始创建缺失的数据表...\n');

  try {
    // 1. 创建 PostComment 表 - 帖子评论
    console.log('=== 创建 PostComment 表 ===');
    const comment = new AV.Object('PostComment');
    comment.set('content', '这是第一条测试评论');
    comment.set('author', AV.Object.createWithoutData('UserProfile', '68ab2040a2e7070c576e7dba'));
    comment.set('post', AV.Object.createWithoutData('ForumPost', '68ad41bcc29a3849f85757b0'));
    comment.set('likeCount', 0);
    await comment.save();
    console.log('PostComment 表创建成功，示例ID:', comment.id);

    // 2. 创建 PostLike 表 - 帖子点赞记录
    console.log('\n=== 创建 PostLike 表 ===');
    const like = new AV.Object('PostLike');
    like.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    like.set('post', AV.Object.createWithoutData('ForumPost', '68ad41bcc29a3849f85757b0'));
    await like.save();
    console.log('PostLike 表创建成功，示例ID:', like.id);

    // 3. 创建 PostFavorite 表 - 帖子收藏记录
    console.log('\n=== 创建 PostFavorite 表 ===');
    const favorite = new AV.Object('PostFavorite');
    favorite.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    favorite.set('post', AV.Object.createWithoutData('ForumPost', '68ad41bcc29a3849f85757b0'));
    await favorite.save();
    console.log('PostFavorite 表创建成功，示例ID:', favorite.id);

    // 4. 创建 Friendship 表 - 用户关注关系
    console.log('\n=== 创建 Friendship 表 ===');
    const friendship = new AV.Object('Friendship');
    friendship.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    friendship.set('friendProfile', AV.Object.createWithoutData('UserProfile', '68abafa29d67ec36890b0b18'));
    friendship.set('status', 'following'); // following, blocked
    await friendship.save();
    console.log('Friendship 表创建成功，示例ID:', friendship.id);

    // 5. 创建 PrivateConversation 表 - 私聊会话
    console.log('\n=== 创建 PrivateConversation 表 ===');
    const conversation = new AV.Object('PrivateConversation');
    conversation.set('members', [
      AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'),
      AV.Object.createWithoutData('_User', '68abaf6a49adb47c4139c97c')
    ]);
    conversation.set('lastMessage', '你好！');
    conversation.set('lastMessageTime', new Date());
    conversation.set('unreadCount', 0);
    await conversation.save();
    console.log('PrivateConversation 表创建成功，示例ID:', conversation.id);

    // 6. 创建 PrivateMessage 表 - 私聊消息
    console.log('\n=== 创建 PrivateMessage 表 ===');
    const message = new AV.Object('PrivateMessage');
    message.set('conversation', conversation);
    message.set('sender', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    message.set('receiver', AV.Object.createWithoutData('_User', '68abaf6a49adb47c4139c97c'));
    message.set('content', '你好！这是第一条私聊消息');
    message.set('messageType', 'text'); // text, image, voice
    message.set('isRead', false);
    await message.save();
    console.log('PrivateMessage 表创建成功，示例ID:', message.id);

    // 7. 创建 Message 表 - 系统消息/通知
    console.log('\n=== 创建 Message 表 ===');
    const systemMessage = new AV.Object('Message');
    systemMessage.set('recipient', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    systemMessage.set('type', 'comment'); // comment, like, follow, system
    systemMessage.set('title', '收到新评论');
    systemMessage.set('content', '有人评论了你的帖子');
    systemMessage.set('isRead', false);
    systemMessage.set('relatedPost', AV.Object.createWithoutData('ForumPost', '68ad41bcc29a3849f85757b0'));
    systemMessage.set('relatedUser', AV.Object.createWithoutData('_User', '68abaf6a49adb47c4139c97c'));
    await systemMessage.save();
    console.log('Message 表创建成功，示例ID:', systemMessage.id);

    // 8. 完善 ForumPost 表 - 添加缺失字段
    console.log('\n=== 完善 ForumPost 表结构 ===');
    const existingPost = AV.Object.createWithoutData('ForumPost', '68ad41bcc29a3849f85757b0');
    existingPost.set('title', '完善的帖子标题');
    existingPost.set('topics', ['#健康', '#饮食']);
    existingPost.set('mentions', ['@医生']);
    existingPost.set('location', '北京市');
    existingPost.set('viewCount', 10);
    await existingPost.save();
    console.log('ForumPost 表结构完善成功');

    // 9. 完善 MealRecord 表 - 添加更多字段
    console.log('\n=== 完善 MealRecord 表结构 ===');
    const mealRecord = new AV.Object('MealRecord');
    mealRecord.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    mealRecord.set('userProfile', AV.Object.createWithoutData('UserProfile', '68ab2040a2e7070c576e7dba'));
    mealRecord.set('mealType', 'breakfast'); // breakfast, lunch, dinner, snack
    mealRecord.set('foodItems', ['粥', '包子', '咸菜']);
    mealRecord.set('mood', 'happy'); // happy, sad, neutral, excited
    mealRecord.set('healthScore', 85); // 0-100
    mealRecord.set('calories', 450);
    mealRecord.set('notes', '早餐很丰盛');
    await mealRecord.save();
    console.log('MealRecord 表结构完善成功，示例ID:', mealRecord.id);

    // 10. 完善 EmotionRecord 表
    console.log('\n=== 完善 EmotionRecord 表结构 ===');
    const emotionRecord = new AV.Object('EmotionRecord');
    emotionRecord.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    emotionRecord.set('userProfile', AV.Object.createWithoutData('UserProfile', '68ab2040a2e7070c576e7dba'));
    emotionRecord.set('emotion', 'happy');
    emotionRecord.set('intensity', 8); // 1-10
    emotionRecord.set('triggers', ['美食', '天气好']);
    emotionRecord.set('notes', '今天心情很好');
    emotionRecord.set('relatedMeal', mealRecord);
    await emotionRecord.save();
    console.log('EmotionRecord 表结构完善成功，示例ID:', emotionRecord.id);

    // 11. 完善 WeeklyChallenge 表
    console.log('\n=== 完善 WeeklyChallenge 表结构 ===');
    const challenge = new AV.Object('WeeklyChallenge');
    challenge.set('title', '健康饮食挑战');
    challenge.set('description', '连续7天记录三餐');
    challenge.set('type', 'meal_tracking'); // meal_tracking, exercise, mood
    challenge.set('targetDays', 7);
    challenge.set('startDate', new Date());
    challenge.set('endDate', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    challenge.set('participants', []);
    challenge.set('rewards', ['健康徽章', '积分奖励']);
    await challenge.save();
    console.log('WeeklyChallenge 表结构完善成功，示例ID:', challenge.id);

    // 12. 创建 HealthCheckin 表
    console.log('\n=== 创建 HealthCheckin 表 ===');
    const healthCheckin = new AV.Object('HealthCheckin');
    healthCheckin.set('user', AV.Object.createWithoutData('_User', '68ab1ff99d67ec3689097640'));
    healthCheckin.set('userProfile', AV.Object.createWithoutData('UserProfile', '68ab2040a2e7070c576e7dba'));
    healthCheckin.set('date', new Date().toISOString().split('T')[0]); // YYYY-MM-DD
    healthCheckin.set('mealCount', 3); // 当天记录的餐数
    healthCheckin.set('emotionCount', 1); // 当天记录的情绪数
    healthCheckin.set('totalScore', 90); // 当天总分
    healthCheckin.set('isCompleted', true);
    healthCheckin.set('challenge', challenge);
    await healthCheckin.save();
    console.log('HealthCheckin 表创建成功，示例ID:', healthCheckin.id);

    console.log('\n=== 所有数据表创建完成 ===');
    console.log('现在你的LeanCloud数据库包含以下表：');
    console.log('✅ _User - 用户基础信息');
    console.log('✅ UserProfile - 用户详细资料');
    console.log('✅ ForumPost - 论坛帖子（已完善）');
    console.log('✅ PostComment - 帖子评论');
    console.log('✅ PostLike - 帖子点赞');
    console.log('✅ PostFavorite - 帖子收藏');
    console.log('✅ Friendship - 用户关注关系');
    console.log('✅ PrivateConversation - 私聊会话');
    console.log('✅ PrivateMessage - 私聊消息');
    console.log('✅ Message - 系统消息通知');
    console.log('✅ MealRecord - 饮食记录（已完善）');
    console.log('✅ EmotionRecord - 情绪记录（已完善）');
    console.log('✅ WeeklyChallenge - 周挑战（已完善）');
    console.log('✅ HealthCheckin - 健康打卡');

  } catch (error) {
    console.error('创建数据表失败:', error);
  }
}

// 运行脚本
createMissingClasses().then(() => {
  console.log('\n脚本执行完成');
}).catch(error => {
  console.error('脚本执行失败:', error);
});
