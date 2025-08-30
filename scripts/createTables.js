// scripts/createTables.js
// 这个脚本需要在LeanCloud控制台中运行，用于创建数据表结构

// 注意：这个脚本需要在LeanCloud控制台的云引擎中运行
// 或者使用LeanCloud CLI工具执行

// 1. 创建Message表
const createMessageTable = () => {
  // 在LeanCloud控制台中创建Message类
  // 字段定义：
  // - recipient: Pointer -> _User (接收者)
  // - sender: Pointer -> _User (发送者，可选)
  // - type: String (消息类型：comment/like/chat)
  // - post: Pointer -> ForumPost (相关帖子，可选)
  // - content: String (消息内容，可选)
  // - isRead: Boolean (是否已读，默认false)
  // - count: Number (消息数量，默认1)
  
  console.log('Message表结构：');
  console.log('- recipient: Pointer<_User> (接收者)');
  console.log('- sender: Pointer<_User> (发送者，可选)');
  console.log('- type: String (消息类型)');
  console.log('- post: Pointer<ForumPost> (相关帖子，可选)');
  console.log('- content: String (消息内容，可选)');
  console.log('- isRead: Boolean (是否已读)');
  console.log('- count: Number (消息数量)');
};

// 2. 创建PostFollow表
const createPostFollowTable = () => {
  // 在LeanCloud控制台中创建PostFollow类
  // 字段定义：
  // - user: Pointer -> _User (关注者)
  // - post: Pointer -> ForumPost (被关注的帖子)
  
  console.log('PostFollow表结构：');
  console.log('- user: Pointer<_User> (关注者)');
  console.log('- post: Pointer<ForumPost> (被关注的帖子)');
};

// 3. 创建ForumPost表
const createForumPostTable = () => {
  // 在LeanCloud控制台中创建ForumPost类
  // 字段定义：
  // - author: Pointer -> UserProfile (作者)
  // - content: String (帖子内容)
  // - images: Array (图片数组)
  // - category: String (分类)
  // - likeCount: Number (点赞数，默认0)
  // - commentCount: Number (评论数，默认0)
  
  console.log('ForumPost表结构：');
  console.log('- author: Pointer<UserProfile> (作者)');
  console.log('- content: String (帖子内容)');
  console.log('- images: Array (图片数组)');
  console.log('- category: String (分类)');
  console.log('- likeCount: Number (点赞数)');
  console.log('- commentCount: Number (评论数)');
};

// 4. 设置权限
const setPermissions = () => {
  console.log('权限设置建议：');
  console.log('');
  console.log('Message表权限：');
  console.log('- 读取：用户只能读取自己收到的消息');
  console.log('- 写入：系统自动创建，用户不能手动创建');
  console.log('- 更新：用户只能更新自己消息的已读状态');
  console.log('- 删除：用户只能删除自己的消息');
  console.log('');
  console.log('PostFollow表权限：');
  console.log('- 读取：用户只能读取自己的关注记录');
  console.log('- 写入：用户只能创建自己的关注记录');
  console.log('- 更新：用户只能更新自己的关注记录');
  console.log('- 删除：用户只能删除自己的关注记录');
  console.log('');
  console.log('ForumPost表权限：');
  console.log('- 读取：所有用户都可以读取');
  console.log('- 写入：登录用户可以创建帖子');
  console.log('- 更新：只有作者可以更新自己的帖子');
  console.log('- 删除：只有作者可以删除自己的帖子');
};

// 5. 创建索引
const createIndexes = () => {
  console.log('索引设置建议：');
  console.log('');
  console.log('Message表索引：');
  console.log('- recipient + type + createdAt (复合索引)');
  console.log('- recipient + isRead (用于查询未读消息)');
  console.log('- post + createdAt (用于查询帖子相关消息)');
  console.log('');
  console.log('PostFollow表索引：');
  console.log('- user + post (唯一索引，防止重复关注)');
  console.log('- user + createdAt (用于查询用户关注的帖子)');
  console.log('');
  console.log('ForumPost表索引：');
  console.log('- author + createdAt (用于查询用户发布的帖子)');
  console.log('- category + createdAt (用于按分类查询帖子)');
  console.log('- likeCount + createdAt (用于热门帖子排序)');
};

// 主函数
const main = () => {
  console.log('=== LeanCloud数据表创建指南 ===');
  console.log('');
  
  createMessageTable();
  console.log('');
  
  createPostFollowTable();
  console.log('');
  
  createForumPostTable();
  console.log('');
  
  setPermissions();
  console.log('');
  
  createIndexes();
  console.log('');
  
  console.log('=== 操作步骤 ===');
  console.log('1. 登录LeanCloud控制台');
  console.log('2. 进入"数据存储" -> "结构化数据"');
  console.log('3. 点击"创建Class"按钮');
  console.log('4. 按照上述结构创建Message、PostFollow、ForumPost三个类');
  console.log('5. 设置相应的字段类型和权限');
  console.log('6. 创建必要的索引');
  console.log('7. 测试数据连接');
};

// 如果直接运行此脚本
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    createMessageTable,
    createPostFollowTable,
    createForumPostTable,
    setPermissions,
    createIndexes,
    main
  };
}

// 在Node.js环境中运行
if (typeof window === 'undefined') {
  main();
}
