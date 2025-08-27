// pages/chat/chat.js
const AV = require('../../libs/av-core-min.js');
const { callAgentAPI } = require('../../utils/api.js');

Page({
  data: {
    messages: [], // 消息列表
    inputText: '', // 输入框内容
    isLoading: false, // 加载状态
    scrollTop: 0, // 滚动位置
    scrollIntoView: '', // 滚动到指定元素
    userInfo: null, // 用户信息
    sessionId: '' // 会话ID，用于保持对话上下文
  },

  onLoad(options) {
    // 获取当前登录用户
    const currentUser = AV.User.current();
    if (currentUser) {
      this.setData({
        userInfo: currentUser,
        sessionId: this.generateSessionId()
      });
    } else {
      // 如果用户未登录，跳转到登录页面
      wx.redirectTo({
        url: '/pages/index/index'
      });
    }
  },

  // 生成会话ID
  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // 处理输入框内容变化
  handleInput(e) {
    this.setData({
      inputText: e.detail.value
    });
  },

  // 发送消息
  async sendMessage() {
    const { inputText, messages, isLoading } = this.data;
    
    if (!inputText.trim() || isLoading) {
      return;
    }

    // 添加用户消息
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputText.trim(),
      time: this.formatTime(new Date())
    };

    const newMessages = messages.concat(userMessage);
    
    this.setData({
      messages: newMessages,
      inputText: '',
      isLoading: true
    }, () => {
      this.scrollToBottom();
    });

    try {
      // 调用Agent API
      const response = await callAgentAPI(
        inputText.trim(), 
        this.data.sessionId, 
        this.data.userInfo?.objectId
      );
      
      // 添加AI回复
      const assistantMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: response,
        time: this.formatTime(new Date())
      };

      this.setData({
        messages: newMessages.concat(assistantMessage),
        isLoading: false
      }, () => {
        this.scrollToBottom();
      });

      // 保存对话记录到LeanCloud
      await this.saveConversation(userMessage, assistantMessage);

    } catch (error) {
      console.error('发送消息失败:', error);
      
      const errorMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: '抱歉，我现在无法回复您的消息，请稍后再试。如果是紧急情况，请立即就医。',
        time: this.formatTime(new Date())
      };

      this.setData({
        messages: newMessages.concat(errorMessage),
        isLoading: false
      }, () => {
        this.scrollToBottom();
      });

      wx.showToast({
        title: '发送失败，请重试',
        icon: 'none'
      });
    }
  },



  // 保存对话记录到LeanCloud
  async saveConversation(userMessage, assistantMessage) {
    try {
      const ChatRecord = AV.Object.extend('ChatRecord'); // 改用ChatRecord避免保留表名冲突
      const conversation = new ChatRecord();
      
      conversation.set('userId', this.data.userInfo.objectId);
      conversation.set('sessionId', this.data.sessionId);
      conversation.set('userMessage', userMessage.content);
      conversation.set('assistantMessage', assistantMessage.content);
      conversation.set('timestamp', new Date());

      await conversation.save();
    } catch (error) {
      console.error('保存对话记录失败:', error);
    }
  },

  // 格式化时间
  formatTime(date) {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  },

  // 滚动到底部
  scrollToBottom() {
    const query = wx.createSelectorQuery();
    query.select('.message-list').boundingClientRect();
    query.exec((res) => {
      if (res[0]) {
        this.setData({
          scrollTop: res[0].height
        });
      }
    });
  },

  // 清空对话
  clearChat() {
    wx.showModal({
      title: '提示',
      content: '确定要清空当前对话吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            messages: [],
            sessionId: this.generateSessionId()
          });
        }
      }
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          AV.User.logOut().then(() => {
            wx.redirectTo({
              url: '/pages/index/index'
            });
          });
        }
      }
    });
  },

  // 分享功能
  onShareAppMessage() {
    return {
      title: '智能诊疗助手',
      path: '/pages/index/index'
    };
  }
});
