// pages/settings/settings.js
const AV = require('../../libs/av-core-min.js');
const { API_CONFIG } = require('../../utils/api.js');

Page({
  data: {
    userInfo: {},
    settings: {
      saveChatHistory: true,
      messageSound: true
    },
    apiStatus: 'disconnected' // connected | disconnected
  },

  onLoad() {
    this.loadUserInfo();
    this.loadSettings();
    this.checkAPIStatus();
  },

  // 加载用户信息
  loadUserInfo() {
    const currentUser = AV.User.current();
    if (currentUser) {
      this.setData({
        userInfo: {
          username: currentUser.get('username'),
          createdAt: currentUser.createdAt
        }
      });
    } else {
      wx.redirectTo({
        url: '/pages/index/index'
      });
    }
  },

  // 加载设置
  loadSettings() {
    try {
      const settings = wx.getStorageSync('app_settings');
      if (settings) {
        this.setData({
          settings: { ...this.data.settings, ...settings }
        });
      }
    } catch (error) {
      console.error('加载设置失败:', error);
    }
  },

  // 保存设置
  saveSettings() {
    try {
      wx.setStorageSync('app_settings', this.data.settings);
    } catch (error) {
      console.error('保存设置失败:', error);
    }
  },

  // 检查API状态
  checkAPIStatus() {
    const isConfigured = API_CONFIG.API_KEY && API_CONFIG.BOT_ID;
    this.setData({
      apiStatus: isConfigured ? 'connected' : 'disconnected'
    });
  },

  // 格式化日期
  formatDate(date) {
    if (!date) return '未知';
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  },

  // 保存聊天记录开关
  onSaveChatHistoryChange(e) {
    this.setData({
      'settings.saveChatHistory': e.detail.value
    });
    this.saveSettings();
  },

  // 消息提示音开关
  onMessageSoundChange(e) {
    this.setData({
      'settings.messageSound': e.detail.value
    });
    this.saveSettings();
  },

  // 清空聊天记录
  async clearChatHistory() {
    wx.showModal({
      title: '提示',
      content: '确定要清空所有聊天记录吗？此操作不可恢复。',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({
              title: '清空中...'
            });

            // 从LeanCloud删除聊天记录
            const query = new AV.Query('Conversation');
            query.equalTo('userId', this.data.userInfo.objectId);
            const conversations = await query.find();
            
            if (conversations.length > 0) {
              await AV.Object.destroyAll(conversations);
            }

            wx.hideLoading();
            wx.showToast({
              title: '清空成功',
              icon: 'success'
            });

          } catch (error) {
            wx.hideLoading();
            console.error('清空聊天记录失败:', error);
            wx.showToast({
              title: '清空失败',
              icon: 'error'
            });
          }
        }
      }
    });
  },

  // 返回聊天页面
  backToChat() {
    wx.navigateBack();
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          AV.User.logOut().then(() => {
            wx.reLaunch({
              url: '/pages/index/index'
            });
          });
        }
      }
    });
  }
});

