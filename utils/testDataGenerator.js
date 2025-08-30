// utils/testDataGenerator.js
const { AV, getCurrentUser } = require('./leancloud.js');
const config = require('./config.js');

class TestDataGenerator {
  constructor() {
    this.messageService = require('./messageService.js');
  }

  // 生成测试用户
  async createTestUser() {
    try {
      const username = `testuser_${Date.now()}`;
      const password = '123456';
      
      const user = new AV.User();
      user.setUsername(username);
      user.setPassword(password);
      user.set('nickname', '测试用户');
      user.set('avatar', 'https://via.placeholder.com/100x100');
      
      const savedUser = await user.signUp();
      console.log('测试用户创建成功:', savedUser.get('username'));
      return savedUser;
    } catch (error) {
      console.error('创建测试用户失败:', error);
      throw error;
    }
  }

  // 生成测试帖子
  async createTestPost(authorId) {
    try {
      const post = new AV.Object('ForumPost');
      post.set('author', AV.Object.createWithoutData('UserProfile', authorId));
      post.set('content', '这是一个测试帖子，用于测试消息功能。中医养生知识分享：春季养肝护脾的饮食建议。');
      post.set('images', ['https://via.placeholder.com/300x200']);
      post.set('category', '养生');
      post.set('likeCount', 0);
      post.set('commentCount', 0);
      
      const savedPost = await post.save();
      console.log('测试帖子创建成功:', savedPost.get('content').substring(0, 20));
      return savedPost;
    } catch (error) {
      console.error('创建测试帖子失败:', error);
      throw error;
    }
  }

  // 生成测试消息
  async createTestMessages(recipientId, postId, senderId) {
    try {
      const messages = [];
      
      // 创建评论消息
      const commentMessage = await this.messageService.createMessage(
        recipientId,
        config.messageTypes.comment,
        postId,
        senderId,
        '这是一条测试评论'
      );
      messages.push(commentMessage);
      
      // 创建点赞消息
      const likeMessage = await this.messageService.createMessage(
        recipientId,
        config.messageTypes.like,
        postId,
        senderId
      );
      messages.push(likeMessage);
      
      // 创建私聊消息
      const chatMessage = await this.messageService.createMessage(
        recipientId,
        config.messageTypes.chat,
        null,
        senderId,
        '这是一条测试私聊消息'
      );
      messages.push(chatMessage);
      
      console.log('测试消息创建成功，共创建', messages.length, '条消息');
      return messages;
    } catch (error) {
      console.error('创建测试消息失败:', error);
      throw error;
    }
  }

  // 生成完整的测试数据
  async generateTestData() {
    try {
      console.log('开始生成测试数据...');
      
      // 1. 创建测试用户
      const testUser = await this.createTestUser();
      
      // 2. 创建测试帖子
      const testPost = await this.createTestPost(testUser.id);
      
      // 3. 创建测试消息
      const testMessages = await this.createTestMessages(
        testUser.id,
        testPost.id,
        testUser.id
      );
      
      console.log('测试数据生成完成！');
      console.log('用户ID:', testUser.id);
      console.log('帖子ID:', testPost.id);
      console.log('消息数量:', testMessages.length);
      
      return {
        user: testUser,
        post: testPost,
        messages: testMessages
      };
    } catch (error) {
      console.error('生成测试数据失败:', error);
      throw error;
    }
  }

  // 清理测试数据
  async cleanupTestData() {
    try {
      console.log('开始清理测试数据...');
      
      // 删除测试消息
      const messageQuery = new AV.Query('Message');
      messageQuery.equalTo('type', config.messageTypes.comment);
      const messages = await messageQuery.find();
      await AV.Object.destroyAll(messages);
      
      // 删除测试帖子
      const postQuery = new AV.Query('ForumPost');
      postQuery.equalTo('category', '养生');
      const posts = await postQuery.find();
      await AV.Object.destroyAll(posts);
      
      // 删除测试用户（需要MasterKey权限）
      // 这里只删除普通测试用户
      const userQuery = new AV.Query('_User');
      userQuery.startsWith('username', 'testuser_');
      const users = await userQuery.find();
      await AV.Object.destroyAll(users);
      
      console.log('测试数据清理完成！');
    } catch (error) {
      console.error('清理测试数据失败:', error);
      throw error;
    }
  }
}

module.exports = TestDataGenerator;
