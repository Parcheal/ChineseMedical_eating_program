// utils/messageService.js
const { AV, checkLogin } = require('./leancloud.js');
const config = require('./config.js');

class MessageService {
  constructor() {
    // LeanCloud已在app.js中初始化，这里不需要重复初始化
  }

  // 获取当前用户
  getCurrentUser() {
    return AV.User.current();
  }

  // 检查用户登录状态
  checkLogin() {
    return checkLogin();
  }

  // 获取消息列表
  async getMessages(type, page = 0) {
    const user = this.checkLogin();
    
    const query = new AV.Query('Message');
    query.equalTo('recipient', user);
    query.equalTo('type', type);
    query.descending('createdAt');
    query.skip(page * config.pagination.pageSize);
    query.limit(config.pagination.pageSize);
    query.include('sender');
    query.include('post');
    query.include('post.author');

    const results = await query.find();
    return results.map(item => this.formatMessage(item));
  }

  // 格式化消息数据
  formatMessage(messageObj) {
    const message = messageObj.toJSON();
    return {
      id: message.objectId,
      type: this.getMessageTypeText(message.type, message.count),
      postTitle: message.post?.content || '未知帖子',
      time: this.formatTime(message.createdAt),
      category: message.type,
      postId: message.post?.objectId,
      senderId: message.sender?.objectId,
      senderName: message.sender?.nickname || message.sender?.username || '未知用户',
      isRead: message.isRead || false,
      count: message.count || 1
    };
  }

  // 获取消息类型文本
  getMessageTypeText(type, count = 1) {
    const typeMap = {
      [config.messageTypes.comment]: `帖子新增${count}条评论`,
      [config.messageTypes.like]: `有人点赞了你的帖子`,
      [config.messageTypes.chat]: '收到新的私聊消息'
    };
    return typeMap[type] || '新消息';
  }

  // 格式化时间
  formatTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));

    if (days > 0) return `${days}${config.timeFormat.daysAgo}`;
    if (hours > 0) return `${hours}${config.timeFormat.hoursAgo}`;
    if (minutes > 0) return `${minutes}${config.timeFormat.minutesAgo}`;
    return config.timeFormat.justNow;
  }

  // 标记消息为已读
  async markAsRead(messageId) {
    try {
      const message = AV.Object.createWithoutData('Message', messageId);
      message.set('isRead', true);
      await message.save();
      return true;
    } catch (error) {
      console.error('标记已读失败:', error);
      throw error;
    }
  }

  // 批量标记为已读
  async markAllAsRead(type) {
    const user = this.checkLogin();
    
    const query = new AV.Query('Message');
    query.equalTo('recipient', user);
    query.equalTo('type', type);
    query.equalTo('isRead', false);
    
    const messages = await query.find();
    const updates = messages.map(msg => {
      msg.set('isRead', true);
      return msg;
    });
    
    await AV.Object.saveAll(updates);
    return messages.length;
  }

  // 取消关注帖子
  async unfollowPost(postId) {
    const user = this.checkLogin();
    
    // 删除关注关系
    const followQuery = new AV.Query('PostFollow');
    followQuery.equalTo('user', user);
    followQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', postId));
    
    const followRecord = await followQuery.first();
    if (followRecord) {
      await followRecord.destroy();
    }
    
    // 删除相关消息
    const messageQuery = new AV.Query('Message');
    messageQuery.equalTo('recipient', user);
    messageQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', postId));
    
    const messages = await messageQuery.find();
    await AV.Object.destroyAll(messages);
    
    return messages.length;
  }

  // 清空指定类型的消息
  async clearMessages(type) {
    const user = this.checkLogin();
    
    const query = new AV.Query('Message');
    query.equalTo('recipient', user);
    query.equalTo('type', type);
    
    const messages = await query.find();
    await AV.Object.destroyAll(messages);
    
    return messages.length;
  }

  // 获取未读消息数量
  async getUnreadCount(type = null) {
    const user = this.checkLogin();
    
    const query = new AV.Query('Message');
    query.equalTo('recipient', user);
    query.equalTo('isRead', false);
    
    if (type) {
      query.equalTo('type', type);
    }
    
    return await query.count();
  }

  // 创建消息（用于测试或系统消息）
  async createMessage(recipientId, type, postId = null, senderId = null, content = '') {
    const message = new AV.Object('Message');
    message.set('recipient', AV.Object.createWithoutData('_User', recipientId));
    message.set('type', type);
    message.set('isRead', false);
    message.set('count', 1);
    
    if (postId) {
      message.set('post', AV.Object.createWithoutData('ForumPost', postId));
    }
    
    if (senderId) {
      message.set('sender', AV.Object.createWithoutData('_User', senderId));
    }
    
    if (content) {
      message.set('content', content);
    }
    
    await message.save();
    return message;
  }

  // 订阅帖子（关注帖子）
  async followPost(postId) {
    const user = this.checkLogin();
    
    // 检查是否已经关注
    const followQuery = new AV.Query('PostFollow');
    followQuery.equalTo('user', user);
    followQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', postId));
    
    const existingFollow = await followQuery.first();
    if (existingFollow) {
      return false; // 已经关注
    }
    
    // 创建关注关系
    const follow = new AV.Object('PostFollow');
    follow.set('user', user);
    follow.set('post', AV.Object.createWithoutData('ForumPost', postId));
    follow.set('createdAt', new Date());
    
    await follow.save();
    return true;
  }
}

module.exports = MessageService;
