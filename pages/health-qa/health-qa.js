// pages/health-qa/health-qa.js
const AV = require('../../libs/av-core-min.js');
const { 
  HealthQAAssistantService,
  UserProfileService
} = require('../../utils/api.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    
    // 对话相关
    messages: [], // 聊天消息列表
    inputMessage: '', // 输入框内容
    isTyping: false, // AI是否正在回复
    
    // 饮食记录同步
    syncDietRecords: false, // 是否同步饮食记录
    hasHealthRecords: false, // 是否有健康记录
    recordCount: 0, // 记录数量
    
    // UI状态
    scrollTop: 0, // 聊天框滚动位置
    showSyncTip: true // 是否显示同步提示
  },

  onLoad(options) {
    console.log('🏥 健康问答助手页面加载...');
    
    // 检查用户登录状态
    const currentUser = AV.User.current();
    if (!currentUser) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    this.setData({
      currentUser: currentUser
    });

    this.initPage();
  },

  onShow() {
    // 页面显示时滚动到底部
    this.scrollToBottom();
  },

  // 初始化页面
  async initPage() {
    try {
      // 加载用户资料
      await this.loadUserProfile();
      
      // 检查用户健康记录
      await this.checkHealthRecords();
      
      // 显示欢迎消息
      this.showWelcomeMessage();
      
    } catch (error) {
      console.error('初始化页面失败:', error);
      wx.showToast({
        title: '初始化失败',
        icon: 'none'
      });
    }
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const { currentUser } = this.data;
      const userProfile = await UserProfileService.getUserProfile(currentUser);
      
      this.setData({
        userProfile: userProfile
      });
    } catch (error) {
      console.error('加载用户资料失败:', error);
    }
  },

  // 检查用户健康记录
  async checkHealthRecords() {
    try {
      const { currentUser } = this.data;
      const analyses = await HealthQAAssistantService.getUserHealthAnalyses(currentUser);
      
      this.setData({
        hasHealthRecords: analyses.length > 0,
        recordCount: analyses.length
      });
      
      console.log(`📊 用户有 ${analyses.length} 条健康记录`);
    } catch (error) {
      console.error('检查健康记录失败:', error);
      this.setData({
        hasHealthRecords: false,
        recordCount: 0
      });
    }
  },

  // 显示欢迎消息
  showWelcomeMessage() {
    const { hasHealthRecords, recordCount } = this.data;
    
    let welcomeText = '您好！我是您的健康问答助手🤖';
    
    if (hasHealthRecords) {
      welcomeText += `\n\n我发现您有 ${recordCount} 条饮食分析记录。您可以：\n\n✅ 勾选"同步饮食记录"，我会根据您的饮食习惯提供个性化养生建议\n\n💬 直接向我咨询健康问题，我会为您提供专业的养生指导\n\n请问有什么可以帮助您的吗？`;
    } else {
      welcomeText += '\n\n我可以为您提供中医养生、营养搭配、食疗建议等方面的专业咨询。\n\n💡 建议您先进行一些健康打卡，这样我就能根据您的饮食记录提供更个性化的建议了！\n\n请问有什么健康问题想要咨询吗？';
    }

    this.addMessage('assistant', welcomeText);
  },

  // 添加消息到聊天列表
  addMessage(role, content) {
    const messages = this.data.messages.slice();
    const newMessage = {
      id: Date.now() + Math.random(),
      role: role, // 'user' 或 'assistant'
      content: content,
      timestamp: new Date(),
      isLoading: false
    };
    
    messages.push(newMessage);
    this.setData({
      messages: messages
    });
    
    // 延迟滚动到底部，确保DOM更新完成
    setTimeout(() => {
      this.scrollToBottom();
    }, 100);
  },

  // 滚动到聊天底部
  scrollToBottom() {
    this.setData({
      scrollTop: 999999
    });
  },

  // 输入框内容变化
  onInputChange(e) {
    this.setData({
      inputMessage: e.detail.value
    });
  },

  // 切换饮食记录同步状态
  onSyncToggle(e) {
    const syncDietRecords = e.detail.value;
    this.setData({
      syncDietRecords: syncDietRecords
    });
    
    console.log('📋 饮食记录同步状态:', syncDietRecords ? '开启' : '关闭');
    
    // 如果第一次开启同步，隐藏提示
    if (syncDietRecords && this.data.showSyncTip) {
      this.setData({
        showSyncTip: false
      });
    }
  },

  // 发送消息
  async onSendMessage() {
    const { inputMessage, isTyping } = this.data;
    
    // 检查是否正在处理中或输入为空
    if (isTyping || !inputMessage.trim()) {
      return;
    }

    const userMessage = inputMessage.trim();
    
    // 清空输入框
    this.setData({
      inputMessage: '',
      isTyping: true
    });

    // 添加用户消息
    this.addMessage('user', userMessage);

    try {
      console.log('🤖 开始调用健康问答助手...');
      
      // 添加AI加载消息
      const loadingMessage = {
        id: 'loading_' + Date.now(),
        role: 'assistant',
        content: this.data.syncDietRecords ? '正在结合您的饮食记录分析...' : '正在思考回答...',
        timestamp: new Date(),
        isLoading: true
      };
      
      const messages = this.data.messages.concat(loadingMessage);
      this.setData({ messages });
      this.scrollToBottom();

      // 调用健康问答助手
      const response = await HealthQAAssistantService.callHealthQAAgent(
        userMessage,
        this.data.syncDietRecords,
        this.data.currentUser
      );

      // 移除加载消息，添加AI回复
      const finalMessages = this.data.messages.filter(msg => !msg.isLoading);
      this.setData({
        messages: finalMessages
      });
      
      this.addMessage('assistant', response || '抱歉，我现在无法回答您的问题，请稍后再试。');
      
    } catch (error) {
      console.error('发送消息失败:', error);
      
      // 移除加载消息
      const finalMessages = this.data.messages.filter(msg => !msg.isLoading);
      this.setData({
        messages: finalMessages
      });
      
      this.addMessage('assistant', '抱歉，出现了一些问题。请检查网络连接后重试。');
      
      wx.showToast({
        title: '发送失败',
        icon: 'none'
      });
    } finally {
      this.setData({
        isTyping: false
      });
    }
  },

  // 清空对话
  onClearChat() {
    wx.showModal({
      title: '清空对话',
      content: '确定要清空所有对话记录吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            messages: []
          });
          
          // 重新显示欢迎消息
          setTimeout(() => {
            this.showWelcomeMessage();
          }, 300);
          
          wx.showToast({
            title: '已清空对话',
            icon: 'success'
          });
        }
      }
    });
  },

  // 查看饮食记录详情
  onViewRecords() {
    wx.navigateTo({
      url: '/pages/main/main'
    });
  },

  // 关闭同步提示
  onCloseSyncTip() {
    this.setData({
      showSyncTip: false
    });
  },

  // 格式化消息时间
  formatTime(timestamp) {
    const now = new Date();
    const msgTime = new Date(timestamp);
    const diff = now - msgTime;
    
    if (diff < 60000) { // 1分钟内
      return '刚刚';
    } else if (diff < 3600000) { // 1小时内
      return Math.floor(diff / 60000) + '分钟前';
    } else if (diff < 86400000) { // 24小时内
      return Math.floor(diff / 3600000) + '小时前';
    } else {
      return msgTime.toLocaleDateString();
    }
  }
});
