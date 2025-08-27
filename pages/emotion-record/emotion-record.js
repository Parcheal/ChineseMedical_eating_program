// pages/emotion-record/emotion-record.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    
    // 当前选择的情绪
    selectedEmotion: null,
    emotionIntensity: 5, // 情绪强度 1-10
    
    // 情绪选项
    emotions: [
      { id: 'happy', name: '开心', emoji: '😊', color: '#FFD700' },
      { id: 'excited', name: '兴奋', emoji: '🤗', color: '#FF6B6B' },
      { id: 'calm', name: '平静', emoji: '😌', color: '#4ECDC4' },
      { id: 'sad', name: '难过', emoji: '😢', color: '#74B9FF' },
      { id: 'angry', name: '生气', emoji: '😠', color: '#FF7675' },
      { id: 'anxious', name: '焦虑', emoji: '😰', color: '#FDCB6E' },
      { id: 'tired', name: '疲倦', emoji: '😴', color: '#6C5CE7' },
      { id: 'stressed', name: '压力', emoji: '😫', color: '#A29BFE' }
    ],
    
    // 情绪记录
    emotionNote: '',
    
    // 关联的饮食记录
    relatedMealRecords: [],
    selectedMealIds: [],
    
    // 加载状态
    isSubmitting: false,
    loadingMeals: false
  },

  onLoad() {
    // 检查用户登录状态
    const currentUser = AV.User.current();
    if (!currentUser) {
      wx.redirectTo({
        url: '/pages/index/index'
      });
      return;
    }

    this.setData({
      currentUser: currentUser
    });

    // 加载用户资料和今日饮食记录
    this.loadUserProfile();
    this.loadTodayMealRecords();
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.currentUser);
      const profile = await query.first();
      
      if (!profile) {
        wx.showModal({
          title: '提示',
          content: '请先完善个人资料',
          showCancel: false,
          success: () => {
            wx.switchTab({
              url: '/pages/user-info/user-info'
            });
          }
        });
        return;
      }

      this.setData({
        userProfile: profile
      });
    } catch (error) {
      console.error('加载用户资料失败:', error);
    }
  },

  // 加载今日饮食记录
  async loadTodayMealRecords() {
    if (!this.data.userProfile) {
      return;
    }

    this.setData({
      loadingMeals: true
    });

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const query = new AV.Query('MealRecord');
      query.equalTo('user', this.data.userProfile);
      query.greaterThanOrEqualTo('createdAt', today);
      query.lessThan('createdAt', tomorrow);
      query.descending('createdAt');
      
      const records = await query.find();
      const mealRecords = records.map(record => ({
        id: record.id,
        imageUrl: record.get('image') ? record.get('image').get('url') : '',
        mealTime: record.get('mealTime'),
        createdAt: record.createdAt,
        analysis: record.get('analysis') || '',
        calories: record.get('calories') || 0,
        timeLabel: this.formatMealTime(record.createdAt)
      }));

      this.setData({
        relatedMealRecords: mealRecords
      });
    } catch (error) {
      console.error('加载今日饮食记录失败:', error);
    } finally {
      this.setData({
        loadingMeals: false
      });
    }
  },

  // 选择情绪
  selectEmotion(e) {
    const { emotion } = e.currentTarget.dataset;
    this.setData({
      selectedEmotion: emotion
    });
  },

  // 调整情绪强度
  onIntensityChange(e) {
    this.setData({
      emotionIntensity: e.detail.value
    });
  },

  // 输入情绪备注
  onNoteInput(e) {
    this.setData({
      emotionNote: e.detail.value
    });
  },

  // 选择关联的饮食记录
  toggleMealSelection(e) {
    const { mealId } = e.currentTarget.dataset;
    const selectedMealIds = [...this.data.selectedMealIds];
    
    const index = selectedMealIds.indexOf(mealId);
    if (index > -1) {
      selectedMealIds.splice(index, 1);
    } else {
      selectedMealIds.push(mealId);
    }
    
    this.setData({
      selectedMealIds: selectedMealIds
    });
  },

  // 保存情绪记录
  async saveEmotionRecord() {
    if (!this.data.selectedEmotion) {
      wx.showToast({
        title: '请选择当前情绪',
        icon: 'none'
      });
      return;
    }

    if (this.data.isSubmitting) {
      return;
    }

    this.setData({
      isSubmitting: true
    });

    wx.showLoading({
      title: '保存中...'
    });

    try {
      // 创建情绪记录
      const EmotionRecord = AV.Object.extend('EmotionRecord');
      const emotionRecord = new EmotionRecord();
      
      emotionRecord.set('user', this.data.currentUser);
      emotionRecord.set('userProfile', this.data.userProfile);
      emotionRecord.set('emotion', this.data.selectedEmotion.id);
      emotionRecord.set('emotionName', this.data.selectedEmotion.name);
      emotionRecord.set('emotionEmoji', this.data.selectedEmotion.emoji);
      emotionRecord.set('intensity', this.data.emotionIntensity);
      emotionRecord.set('note', this.data.emotionNote.trim());
      emotionRecord.set('relatedMealIds', this.data.selectedMealIds);
      emotionRecord.set('recordDate', new Date());

      await emotionRecord.save();

      wx.hideLoading();
      wx.showToast({
        title: '保存成功！',
        icon: 'success'
      });

      // 返回上一页或主页 (使用switchTab因为main是tab页面)
      setTimeout(() => {
        wx.navigateBack({
          fail: () => {
            wx.switchTab({
              url: '/pages/main/main'
            });
          }
        });
      }, 1500);

    } catch (error) {
      wx.hideLoading();
      console.error('保存情绪记录失败:', error);
      
      let errorMessage = '保存失败，请稍后重试';
      if (error.code === 141) {
        errorMessage = '网络连接失败，请检查网络后重试';
      }
      
      wx.showToast({
        title: errorMessage,
        icon: 'none'
      });
    } finally {
      this.setData({
        isSubmitting: false
      });
    }
  },

  // 格式化饮食时间
  formatMealTime(date) {
    if (!date) return '';
    
    const mealDate = new Date(date);
    const hours = mealDate.getHours();
    
    if (hours < 10) {
      return '早餐';
    } else if (hours < 14) {
      return '午餐';
    } else if (hours < 18) {
      return '下午茶';
    } else {
      return '晚餐';
    }
  },

  // 预览饮食图片
  previewMealImage(e) {
    const { url } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: [url]
    });
  },

  // 获取情绪强度文本
  getIntensityText(intensity) {
    if (intensity <= 2) return '很轻微';
    if (intensity <= 4) return '轻微';
    if (intensity <= 6) return '一般';
    if (intensity <= 8) return '较强';
    return '很强';
  },

  // 分享功能
  onShareAppMessage() {
    return {
      title: '情绪记录 - 关注心理健康',
      path: '/pages/emotion-record/emotion-record'
    };
  }
});
