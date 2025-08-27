// pages/emotion-chat/emotion-chat.js
const AV = require('../../libs/av-core-min.js');
const { EmotionAnalysisService } = require('../../utils/api.js');

Page({
  data: {
    messages: [], // 消息列表
    inputText: '', // 输入框内容
    isLoading: false, // 加载状态
    scrollTop: 0, // 滚动位置
    userInfo: null, // 用户信息
    userProfile: null, // 用户资料
    sessionId: '', // 会话ID
    
    // 传递过来的数据
    nutritionData: null, // 营养分析数据
    mealImageUrl: '', // 饮食图片URL
    
    // 对话状态
    conversationStage: 'initial', // initial | emotion_check | follow_up
    emotionAnalysisResult: null, // 情绪分析结果
    
    // 快捷回复选项
    quickReplies: [
      '是的，我最近压力比较大',
      '是的，心情不太好',
      '不是，只是随便吃的',
      '不是情绪问题'
    ],
    showQuickReplies: false
  },

  onLoad(options) {
    console.log('情绪分析页面参数:', options);
    
    // 获取当前登录用户
    const currentUser = AV.User.current();
    if (!currentUser) {
      wx.redirectTo({
        url: '/pages/index/index'
      });
      return;
    }

    // 解析传递的数据
    let nutritionData = null;
    let mealImageUrl = '';
    
    try {
      if (options.nutritionData) {
        nutritionData = JSON.parse(decodeURIComponent(options.nutritionData));
        console.log('接收到的营养数据:', nutritionData);
      }
      
      if (options.imageUrl) {
        mealImageUrl = decodeURIComponent(options.imageUrl);
        console.log('接收到的图片URL:', mealImageUrl);
      }
    } catch (error) {
      console.error('解析传递数据失败:', error);
    }

    this.setData({
      userInfo: currentUser,
      sessionId: this.generateSessionId(),
      nutritionData: nutritionData,
      mealImageUrl: mealImageUrl
    });

    // 加载用户资料
    this.loadUserProfile();
    
    // 启动初始对话
    this.startInitialConversation();
  },

  // 生成会话ID
  generateSessionId() {
    return 'emotion_session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.userInfo);
      const profile = await query.first();
      
      this.setData({
        userProfile: profile
      });
    } catch (error) {
      console.error('加载用户资料失败:', error);
    }
  },

  // 启动初始对话
  async startInitialConversation() {
    // 添加系统问候消息
    const greetingMessage = {
      id: Date.now(),
      type: 'assistant',
      content: '检测到您此顿的饮食可能不够健康，我想了解一下情况。\n\n有时候情绪会影响我们的饮食选择，比如：\n• 压力大时偏爱高热量食物\n• 心情低落时食欲不振或暴饮暴食\n• 焦虑时喜欢甜食或重口味食物\n\n请告诉我，您今天的心情怎么样？是否因为情绪原因影响了饮食选择？',
      time: this.formatTime(new Date()),
      showImage: !!this.data.mealImageUrl,
      imageUrl: this.data.mealImageUrl
    };

    this.setData({
      messages: [greetingMessage],
      conversationStage: 'emotion_check',
      showQuickReplies: true
    }, () => {
      this.scrollToBottom();
    });
  },

  // 处理输入框内容变化
  handleInput(e) {
    this.setData({
      inputText: e.detail.value
    });
  },

  // 发送消息
  async sendMessage(customMessage = '') {
    const messageText = customMessage || this.data.inputText.trim();
    
    if (!messageText || this.data.isLoading) {
      return;
    }

    // 添加用户消息
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: messageText,
      time: this.formatTime(new Date())
    };

    const newMessages = this.data.messages.concat(userMessage);
    
    this.setData({
      messages: newMessages,
      inputText: '',
      isLoading: true,
      showQuickReplies: false
    }, () => {
      this.scrollToBottom();
    });

    try {
      // 调用情绪分析服务
      const analysisResult = await EmotionAnalysisService.analyzeEmotionAndFood(
        messageText,
        this.data.nutritionData,
        this.data.userProfile
      );
      
      console.log('情绪分析结果:', analysisResult);

      // 根据分析结果生成回复
      let assistantMessage;
      
      if (analysisResult.is_emotion_related) {
        // 情绪相关的处理
        assistantMessage = {
          id: Date.now() + 1,
          type: 'assistant',
          content: this.generateEmotionCareResponse(analysisResult),
          time: this.formatTime(new Date()),
          analysisResult: analysisResult
        };
        
        this.setData({
          conversationStage: 'emotion_care'
        });
      } else {
        // 非情绪原因，显示营养分析
        assistantMessage = {
          id: Date.now() + 1,
          type: 'assistant',
          content: this.generateNutritionResponse(analysisResult),
          time: this.formatTime(new Date()),
          analysisResult: analysisResult
        };
        
        this.setData({
          conversationStage: 'nutrition_feedback'
        });
      }

      this.setData({
        messages: newMessages.concat(assistantMessage),
        isLoading: false,
        emotionAnalysisResult: analysisResult
      }, () => {
        this.scrollToBottom();
      });

      // 保存对话记录
      await this.saveConversation(userMessage, assistantMessage);

    } catch (error) {
      console.error('情绪分析失败:', error);
      
      const errorMessage = {
        id: Date.now() + 1,
        type: 'assistant',
        content: '抱歉，我现在无法很好地分析您的情况。不过，无论是什么原因导致的饮食问题，都建议您：\n\n• 保持规律的作息和饮食\n• 如感到情绪困扰，寻求朋友或专业人士的支持\n• 选择营养均衡的食物，避免极端饮食\n\n如果您愿意，可以继续和我聊聊您的感受。',
        time: this.formatTime(new Date())
      };

      this.setData({
        messages: newMessages.concat(errorMessage),
        isLoading: false
      }, () => {
        this.scrollToBottom();
      });
    }
  },

  // 生成情绪关怀回复
  generateEmotionCareResponse(analysisResult) {
    let response = analysisResult.care_message + '\n\n';
    
    if (analysisResult.emotion_suggestions && analysisResult.emotion_suggestions.length > 0) {
      response += '💙 建议您可以尝试：\n';
      analysisResult.emotion_suggestions.forEach((suggestion, index) => {
        response += `${index + 1}. ${suggestion}\n`;
      });
      response += '\n';
    }

    if (analysisResult.food_therapy) {
      response += '🍵 食疗建议：\n' + analysisResult.food_therapy + '\n\n';
    }

    response += '记住，照顾好自己很重要。如果情绪持续困扰您，建议寻求专业的心理健康支持。\n\n有什么想和我继续聊的吗？';

    return response;
  },

  // 生成营养分析回复
  generateNutritionResponse(analysisResult) {
    if (!analysisResult.fallback_nutrition) {
      return '了解了，看起来不是情绪方面的原因。让我为您分析一下这次饮食的情况：\n\n建议下次选择更均衡的食物搭配，包含蛋白质、蔬菜和适量碳水化合物。';
    }

    const nutrition = analysisResult.fallback_nutrition;
    let response = '明白了，让我为您提供之前AI营养师的详细分析：\n\n';
    
    // 处理分析数据 - 支持对象和字符串两种格式
    if (nutrition.analysis) {
      if (typeof nutrition.analysis === 'object') {
        // 多模态agent返回的对象格式
        response += '🔍 **营养均衡度评估**\n' + nutrition.analysis.nutrition_balance + '\n\n';
        response += '🔥 **热量摄入评估**\n' + nutrition.analysis.calorie_assessment + '\n\n';
        response += '🥗 **食材质量分析**\n' + nutrition.analysis.ingredient_quality + '\n\n';
        response += '📏 **分量大小评估**\n' + nutrition.analysis.portion_size + '\n\n';
      } else {
        // 字符串格式
        response += '📊 营养分析：\n' + nutrition.analysis + '\n\n';
      }
    }
    
    if (nutrition.suggestions && nutrition.suggestions.length > 0) {
      response += '💡 **改进建议**：\n';
      nutrition.suggestions.forEach((suggestion, index) => {
        response += `${index + 1}. ${suggestion}\n`;
      });
      response += '\n';
    }

    if (nutrition.personalized_advice) {
      response += '👨‍⚕️ **个性化建议**：\n' + nutrition.personalized_advice + '\n\n';
    }

    if (nutrition.next_meal_recommendation) {
      response += '🍽️ **下餐推荐**：\n' + nutrition.next_meal_recommendation;
    }

    return response;
  },

  // 快捷回复
  quickReply(e) {
    const { text } = e.currentTarget.dataset;
    this.sendMessage(text);
  },

  // 保存对话记录
  async saveConversation(userMessage, assistantMessage) {
    try {
      const Conversation = AV.Object.extend('EmotionConversation');
      const conversation = new Conversation();
      
      conversation.set('userId', this.data.userInfo.objectId);
      conversation.set('sessionId', this.data.sessionId);
      conversation.set('userMessage', userMessage.content);
      conversation.set('assistantMessage', assistantMessage.content);
      conversation.set('stage', this.data.conversationStage);
      conversation.set('timestamp', new Date());

      // 如果有分析结果，也保存
      if (assistantMessage.analysisResult) {
        conversation.set('analysisResult', assistantMessage.analysisResult);
      }

      await conversation.save();
    } catch (error) {
      console.error('保存情绪对话记录失败:', error);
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

  // 预览图片
  previewImage() {
    if (this.data.mealImageUrl) {
      wx.previewImage({
        current: this.data.mealImageUrl,
        urls: [this.data.mealImageUrl]
      });
    }
  },

  // 返回主页
  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.redirectTo({
          url: '/pages/main/main'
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
            sessionId: this.generateSessionId(),
            conversationStage: 'initial',
            emotionAnalysisResult: null
          });
          this.startInitialConversation();
        }
      }
    });
  },

  // 分享功能
  onShareAppMessage() {
    return {
      title: '情绪健康助手',
      path: '/pages/index/index'
    };
  }
});
