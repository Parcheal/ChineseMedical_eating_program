// scripts/createTablesBasedOnQuery.js
// 基于查询结果的数据表创建指南

console.log('=== 基于查询结果的LeanCloud数据表创建指南 ===\n');

console.log('根据查询结果，发现以下表需要创建：\n');

// 1. UserProfile表
console.log('1. UserProfile表（用户资料）');
console.log('字段结构：');
console.log('- nickname: String (昵称)');
console.log('- avatar: String (头像URL)');
console.log('- age: Number (年龄)');
console.log('- gender: String (性别: male/female)');
console.log('- user: Pointer<_User> (关联用户)');
console.log('权限：用户只能读写自己的资料\n');

// 2. MealRecord表
console.log('2. MealRecord表（饮食记录）');
console.log('字段结构：');
console.log('- mealType: String (餐次: breakfast/lunch/dinner/snack)');
console.log('- foodItems: Array (食物列表)');
console.log('- mood: String (心情: happy/sad/angry/sick/neutral)');
console.log('- timestamp: Date (记录时间)');
console.log('- user: Pointer<_User> (关联用户)');
console.log('- images: Array (食物图片)');
console.log('权限：用户只能读写自己的饮食记录\n');

// 3. ForumPost表
console.log('3. ForumPost表（论坛帖子）');
console.log('字段结构：');
console.log('- content: String (帖子内容)');
console.log('- category: String (分类: health/diet/emotion/other)');
console.log('- likeCount: Number (点赞数，默认0)');
console.log('- commentCount: Number (评论数，默认0)');
console.log('- author: Pointer<UserProfile> (作者)');
console.log('- images: Array (图片数组)');
console.log('- createdAt: Date (创建时间)');
console.log('- updatedAt: Date (更新时间)');
console.log('权限：所有用户可读，登录用户可创建，作者可修改\n');

// 4. Message表
console.log('4. Message表（消息通知）');
console.log('字段结构：');
console.log('- type: String (消息类型: comment/like/chat)');
console.log('- content: String (消息内容)');
console.log('- isRead: Boolean (是否已读，默认false)');
console.log('- count: Number (消息数量，默认1)');
console.log('- recipient: Pointer<_User> (接收者)');
console.log('- sender: Pointer<_User> (发送者，可选)');
console.log('- post: Pointer<ForumPost> (相关帖子，可选)');
console.log('- createdAt: Date (创建时间)');
console.log('权限：用户只能读写自己的消息\n');

// 5. PostFollow表
console.log('5. PostFollow表（帖子关注）');
console.log('字段结构：');
console.log('- user: Pointer<_User> (关注者)');
console.log('- post: Pointer<ForumPost> (被关注的帖子)');
console.log('- createdAt: Date (关注时间)');
console.log('权限：用户只能管理自己的关注记录\n');

console.log('=== 创建步骤 ===');
console.log('1. 登录LeanCloud控制台：https://console.leancloud.cn/');
console.log('2. 选择应用：jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz');
console.log('3. 进入"数据存储" -> "结构化数据"');
console.log('4. 点击"创建Class"按钮');
console.log('5. 按照上述结构创建各个表');
console.log('6. 设置相应的字段类型和权限');
console.log('7. 创建必要的索引');

console.log('\n=== 索引建议 ===');
console.log('UserProfile表：');
console.log('- user (唯一索引)');
console.log('\nMealRecord表：');
console.log('- user + timestamp (复合索引)');
console.log('- user + mealType (复合索引)');
console.log('\nForumPost表：');
console.log('- author + createdAt (复合索引)');
console.log('- category + createdAt (复合索引)');
console.log('- likeCount + createdAt (复合索引)');
console.log('\nMessage表：');
console.log('- recipient + type + createdAt (复合索引)');
console.log('- recipient + isRead (复合索引)');
console.log('\nPostFollow表：');
console.log('- user + post (唯一索引)');
console.log('- user + createdAt (复合索引)');

console.log('\n=== 测试数据生成 ===');
console.log('创建表后，可以运行以下命令生成测试数据：');
console.log('npm run test');

console.log('\n=== 完成后的验证 ===');
console.log('1. 在微信开发者工具中测试消息页面');
console.log('2. 检查数据连接是否正常');
console.log('3. 测试消息的创建、读取、更新功能');
