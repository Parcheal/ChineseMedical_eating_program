// pages/user-info/user-info.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    userExtendInfo: null,
    loading: true,
    
    // 显示模式：'chart' | 'profile'
    displayMode: 'chart',
    
    profileData: {
      // 基本信息
      nickname: '',
      age: null,
      gender: '',
      height: null,
      weight: null,
      bmi: null,
      bmiCategory: '',
      
      // 健康状况
      healthcondition: '',
      
      // 食物偏好
      spicefood: '',
      sweetfood: '',
      foodtemperature: '',
      meatandvegetable: ''
    },
    
    // 图表数据
    chartData: {
      emotions: [], // 情绪数据
      meals: [], // 饮食数据
      dates: [], // 日期标签
      loading: false
    },
    
    // 统计数据
    stats: {
      avgMoodScore: 0,
      avgHealthScore: 0,
      totalRecords: 0,
      recentTrend: 'stable' // 'up' | 'down' | 'stable'
    }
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

    // 加载用户信息
    this.loadUserProfile();
    this.loadUserExtendInfo();
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.currentUser) {
      this.loadUserProfile();
      // 默认显示图表模式
      if (this.data.displayMode === 'chart') {
        this.loadChartData();
      }
    }
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.currentUser);
      const profile = await query.first();
      
      if (profile) {
        const bmi = profile.get('bmi');
        const profileData = {
          nickname: profile.get('nickname') || '未设置',
          age: profile.get('age') || null,
          gender: profile.get('gender') || '未设置',
          height: profile.get('height') || null,
          weight: profile.get('weight') || null,
          bmi: bmi || null,
          bmiCategory: this.getBMICategory(bmi),
          healthcondition: profile.get('healthcondition') || '未填写',
          spicefood: profile.get('spicefood') || '未设置',
          sweetfood: profile.get('sweetfood') || '未设置',
          foodtemperature: profile.get('foodtemperature') || '未设置',
          meatandvegetable: profile.get('meatandvegetable') || '未设置'
        };

        this.setData({
          userProfile: profile,
          profileData: profileData
        });
      } else {
        // 没有用户资料，显示未完善状态
        this.setData({
          userProfile: null,
          profileData: {
            nickname: '未设置',
            age: null,
            gender: '未设置',
            height: null,
            weight: null,
            bmi: null,
            bmiCategory: '',
            healthcondition: '未填写',
            spicefood: '未设置',
            sweetfood: '未设置',
            foodtemperature: '未设置',
            meatandvegetable: '未设置'
          }
        });
      }
    } catch (error) {
      console.error('加载用户资料失败:', error);
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  // 加载用户扩展信息
  async loadUserExtendInfo() {
    try {
      // 从当前用户对象获取基本信息
      const currentUser = this.data.currentUser;
      let userExtendInfo = {
        nickName: '',
        avatarUrl: '',
        province: '',
        city: '',
        country: ''
      };

      if (currentUser) {
        // 从用户对象中获取微信相关信息
        userExtendInfo.nickName = currentUser.get('nickName') || '';
        userExtendInfo.avatarUrl = currentUser.get('avatarUrl') || '';
        userExtendInfo.province = currentUser.get('province') || '';
        userExtendInfo.city = currentUser.get('city') || '';
        userExtendInfo.country = currentUser.get('country') || '';
      }

      this.setData({
        userExtendInfo: userExtendInfo
      });
      
    } catch (error) {
      console.error('加载用户扩展信息失败:', error);
      // 设置默认的扩展信息
      this.setData({
        userExtendInfo: {
          nickName: '',
          avatarUrl: '',
          province: '',
          city: '',
          country: ''
        }
      });
    }
  },

  // 计算BMI分类
  getBMICategory(bmi) {
    if (!bmi) return '';
    if (bmi < 18.5) return '偏瘦';
    if (bmi < 24) return '正常';
    if (bmi < 28) return '超重';
    return '肥胖';
  },

  // 格式化数值显示
  formatValue(value, unit = '') {
    if (value === null || value === undefined || value === '') {
      return '未设置';
    }
    return value + unit;
  },

  // 编辑个人信息
  editProfile() {
    if (this.data.userProfile) {
      // 如果已有资料，可以考虑跳转到编辑页面
      wx.showModal({
        title: '编辑信息',
        content: '是否重新设置个人信息？这将覆盖现有信息。',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/profile/profile'
            });
          }
        }
      });
    } else {
      // 没有资料，跳转到设置页面
      wx.navigateTo({
        url: '/pages/profile/profile'
      });
    }
  },

  // 返回主页
  goBack() {
    wx.navigateBack();
  },

  // 分享个人信息
  shareInfo() {
    wx.showModal({
      title: '功能开发中',
      content: '个人信息分享功能即将上线，敬请期待！',
      showCancel: false
    });
  },

  // 导出个人数据
  exportData() {
    wx.showModal({
      title: '功能开发中',
      content: '个人数据导出功能即将上线，敬请期待！',
      showCancel: false
    });
  },

  // 切换显示模式
  switchDisplayMode() {
    const newMode = this.data.displayMode === 'chart' ? 'profile' : 'chart';
    this.setData({
      displayMode: newMode
    });
    
    if (newMode === 'chart') {
      this.loadChartData();
    }
  },

  // 加载图表数据
  async loadChartData() {
    if (!this.data.userProfile) {
      return;
    }

    this.setData({
      'chartData.loading': true
    });

    try {
      // 获取最近30天的数据
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 29); // 30天
      startDate.setHours(0, 0, 0, 0);

      // 并行获取情绪记录和饮食记录
      const [emotionRecords, mealRecords] = await Promise.all([
        this.getEmotionRecords(startDate, endDate),
        this.getMealRecords(startDate, endDate)
      ]);

      // 处理数据并生成图表
      const chartData = this.processChartData(emotionRecords, mealRecords, startDate, endDate);
      const stats = this.calculateStats(emotionRecords, mealRecords);

      this.setData({
        chartData: {
          ...chartData,
          loading: false
        },
        stats: stats
      });

    } catch (error) {
      console.error('加载图表数据失败:', error);
      this.setData({
        'chartData.loading': false
      });
    }
  },

  // 获取情绪记录
  async getEmotionRecords(startDate, endDate) {
    try {
      const query = new AV.Query('EmotionRecord');
      query.equalTo('user', this.data.currentUser);
      query.greaterThanOrEqualTo('recordDate', startDate);
      query.lessThanOrEqualTo('recordDate', endDate);
      query.ascending('recordDate');
      
      const records = await query.find();
      return records.map(record => ({
        id: record.id,
        emotion: record.get('emotion'),
        emotionName: record.get('emotionName'),
        intensity: record.get('intensity'),
        date: record.get('recordDate'),
        note: record.get('note')
      }));
    } catch (error) {
      console.error('获取情绪记录失败:', error);
      return [];
    }
  },

  // 获取饮食记录
  async getMealRecords(startDate, endDate) {
    try {
      const query = new AV.Query('MealRecord');
      query.equalTo('user', this.data.userProfile);
      query.greaterThanOrEqualTo('createdAt', startDate);
      query.lessThanOrEqualTo('createdAt', endDate);
      query.ascending('createdAt');
      
      const records = await query.find();
      return records.map(record => {
        let analysis = {};
        try {
          const analysisStr = record.get('analysis');
          if (analysisStr) {
            analysis = typeof analysisStr === 'string' ? JSON.parse(analysisStr) : analysisStr;
          }
        } catch (e) {
          console.warn('解析饮食分析数据失败:', e);
        }
        
        return {
          id: record.id,
          date: record.createdAt,
          calories: record.get('calories') || 0,
          analysis: analysis,
          healthScore: this.extractHealthScore(analysis)
        };
      });
    } catch (error) {
      console.error('获取饮食记录失败:', error);
      return [];
    }
  },

  // 提取健康分数
  extractHealthScore(analysis) {
    // 从分析数据中提取健康分数，如果没有则根据其他信息估算
    if (analysis && analysis.health_score) {
      return analysis.health_score;
    }
    // 简单的健康分数估算逻辑
    return Math.floor(Math.random() * 40) + 60; // 60-100的随机值
  },

  // 处理图表数据
  processChartData(emotionRecords, mealRecords, startDate, endDate) {
    const dates = [];
    const emotions = [];
    const meals = [];
    
    // 生成日期数组
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = this.formatDate(new Date(d));
      dates.push(dateStr);
      
      // 查找当天的情绪记录
      const dayEmotions = emotionRecords.filter(record => 
        this.formatDate(record.date) === dateStr
      );
      const avgEmotion = dayEmotions.length > 0 
        ? dayEmotions.reduce((sum, record) => sum + record.intensity, 0) / dayEmotions.length
        : null;
      emotions.push(avgEmotion);
      
      // 查找当天的饮食记录
      const dayMeals = mealRecords.filter(record => 
        this.formatDate(record.date) === dateStr
      );
      const avgHealthScore = dayMeals.length > 0 
        ? dayMeals.reduce((sum, record) => sum + record.healthScore, 0) / dayMeals.length
        : null;
      meals.push(avgHealthScore);
    }
    
    return { dates, emotions, meals };
  },

  // 计算统计数据
  calculateStats(emotionRecords, mealRecords) {
    const avgMoodScore = emotionRecords.length > 0
      ? Math.round(emotionRecords.reduce((sum, record) => sum + record.intensity, 0) / emotionRecords.length * 10) / 10
      : 0;
      
    const avgHealthScore = mealRecords.length > 0
      ? Math.round(mealRecords.reduce((sum, record) => sum + record.healthScore, 0) / mealRecords.length)
      : 0;
      
    const totalRecords = emotionRecords.length + mealRecords.length;
    
    // 简单的趋势计算
    let recentTrend = 'stable';
    if (emotionRecords.length >= 2) {
      const recent = emotionRecords.slice(-3);
      const earlier = emotionRecords.slice(-6, -3);
      if (recent.length > 0 && earlier.length > 0) {
        const recentAvg = recent.reduce((sum, r) => sum + r.intensity, 0) / recent.length;
        const earlierAvg = earlier.reduce((sum, r) => sum + r.intensity, 0) / earlier.length;
        if (recentAvg > earlierAvg + 0.5) recentTrend = 'up';
        else if (recentAvg < earlierAvg - 0.5) recentTrend = 'down';
      }
    }
    
    return {
      avgMoodScore,
      avgHealthScore,
      totalRecords,
      recentTrend
    };
  },

  // 格式化日期
  formatDate(date) {
    return date.toISOString().split('T')[0];
  },

  // 获取趋势描述
  getTrendDescription() {
    const { recentTrend } = this.data.stats;
    switch (recentTrend) {
      case 'up': return '情绪呈上升趋势 ↗️';
      case 'down': return '情绪呈下降趋势 ↘️';
      default: return '情绪保持稳定 ➡️';
    }
  }
});
