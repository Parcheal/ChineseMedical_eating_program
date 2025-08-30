// utils/config.js
// 说明：集中管理应用配置（使用 UTF-8 编码，中文注释）

module.exports = {
  // LeanCloud 配置（与 app.js 保持一致）
  leancloud: {
    appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
    appKey: 'uyZERsgcLRLRikQXbNXbIieo',
    serverURL: 'https://jgtt3gyc.lc-cn-n1-shared.com'
  }
};

// utils/config.js
// LeanCloud 配置
const config = {
  // LeanCloud 应用配置
  leancloud: {
    appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
    appKey: 'uyZERsgcLRLRikQXbNXbIieo',
    serverURL: 'https://jgtt3gyc.lc-cn-n1-shared.com'
  },

  // 消息类型配置
  messageTypes: {
    comment: 'comment',
    like: 'like',
    chat: 'chat'
  },

  // 分页配置
  pagination: {
    pageSize: 20,
    maxPage: 50
  },

  // 时间格式化配置
  timeFormat: {
    justNow: '刚刚',
    minutesAgo: '分钟前',
    hoursAgo: '小时前',
    daysAgo: '天前'
  }
};

module.exports = config;
