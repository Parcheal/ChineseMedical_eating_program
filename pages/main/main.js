// pages/main/main.js
const AV = require('../../libs/av-core-min.js');
const { 
  HealthEvaluationService, 
  HealthCheckInService, 
  WeeklyChallengeService,
  UserProfileService,
  MealRecordService,
  checkHealthAgentConfig 
} = require('../../utils/api.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    userInfo: null, // 用户扩展信息
    mealRecords: [], // 饮食记录列表
    selectedImage: '', // 选中的图片路径
    isUploading: false, // 是否正在上传
    showImageModal: false, // 是否显示图片预览模态框
    previewImage: '', // 预览的图片
    loadingRecords: false, // 是否正在加载记录
    
    // 健康评估相关
    lastHealthEvaluation: null, // 最新的健康评估结果
    showHealthResult: false, // 是否显示健康评估结果
    healthResultData: null, // 健康评估结果数据
    
    // 7天挑战相关
    challengeStats: {
      currentDay: 1,
      completeMeals: 0,
      targetMeals: 21,
      successRate: 0,
      daysRemaining: 7,
      challengeActive: true
    },
    todayCheckIns: [], // 今日打卡记录
    
    // 健康评估状态
    isEvaluating: false, // 是否正在评估
    evaluationProgress: '', // 评估进度文本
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

    // 检查Coze API配置状态
    this.checkAPIConfiguration();

    // 加载用户资料、扩展信息和饮食记录
    this.loadUserExtendInfo();
    this.loadUserProfile();
    this.loadMealRecords();
    this.loadChallengeStats();
  },

  // 检查API配置状态
  checkAPIConfiguration() {
    const isConfigured = checkHealthAgentConfig();
    
    if (!isConfigured) {
      console.warn('🔧 Coze API 配置不完整，将使用模拟健康分析');
      
      // 可以选择显示配置提示（在开发阶段）
      if (wx.getSystemInfoSync().platform === 'devtools') {
        wx.showModal({
          title: 'API配置提示',
          content: '检测到 Coze API 未配置，当前将使用模拟健康分析。如需使用真实AI分析，请在 utils/api.js 中配置 API_KEY 和 HEALTH_AGENT_BOT_ID。\n\n详细配置说明请查看 COZE_CONFIG_GUIDE.md 文件。',
          showCancel: false,
          confirmText: '知道了'
        });
      }
    } else {
      console.log('✅ Coze健康评估Agent配置完整，将使用真实AI分析');
    }
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.currentUser) {
      this.loadMealRecords();
      this.loadChallengeStats();
      this.loadTodayHealthCheckIns();
    }
  },

  // 加载用户扩展信息
  async loadUserExtendInfo() {
    try {
      // 从UserProfile中获取用户基本信息
      const profileQuery = new AV.Query('UserProfile');
      profileQuery.equalTo('user', this.data.currentUser);
      const userProfile = await profileQuery.first();
      
      let nickname = '用户';
      if (userProfile && userProfile.get('nickname')) {
        nickname = userProfile.get('nickname');
      }

      // 从当前用户对象中获取微信信息（如果有的话）
      const currentUser = this.data.currentUser;
      let avatarUrl = '';
      let gender = '';
      let province = '';
      let city = '';
      let country = '';

      if (currentUser) {
        avatarUrl = currentUser.get('avatarUrl') || '';
        gender = currentUser.get('gender') || '';
        province = currentUser.get('province') || '';
        city = currentUser.get('city') || '';
        country = currentUser.get('country') || '';
      }

      // 设置用户信息，优先使用UserProfile中的nickname
      this.setData({
        userInfo: {
          nickName: nickname,
          avatarUrl: avatarUrl,
          gender: gender,
          province: province,
          city: city,
          country: country
        }
      });
      
    } catch (error) {
      console.error('加载用户信息失败:', error);
      // 完全失败时使用默认值
      this.setData({
        userInfo: {
          nickName: '用户',
          avatarUrl: '',
          gender: '',
          province: '',
          city: '',
          country: ''
        }
      });
    }
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.currentUser);
      const profile = await query.first();
      
      if (!profile) {
        // 如果没有用户资料，跳转到问卷页面
        wx.redirectTo({
          url: '/pages/profile/profile'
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

  // 加载饮食记录
  async loadMealRecords() {
    this.setData({
      loadingRecords: true
    });

    try {
      // 如果没有用户资料，不加载记录
      if (!this.data.userProfile) {
        this.setData({
          mealRecords: []
        });
        return;
      }

      const query = new AV.Query('MealRecord');
      query.equalTo('user', this.data.userProfile);
      query.descending('createdAt');
      query.limit(20); // 限制最近20条记录
      
      const records = await query.find();
      const mealRecords = records.map(record => ({
        id: record.id,
        imageUrl: record.get('image') ? record.get('image').get('url').replace('http://', 'https://') : '',
        mealTime: record.get('mealTime'),
        createdAt: record.createdAt,
        analysis: record.get('analysis') || '',
        calories: record.get('calories') || 0
      }));

      this.setData({
        mealRecords: mealRecords
      });
    } catch (error) {
      console.error('加载饮食记录失败:', error);
      // 如果是表不存在的错误，设为空数组
      if (error.code === 101) {
        console.log('MealRecord表不存在，显示空记录');
        this.setData({
          mealRecords: []
        });
      } else {
        wx.showToast({
          title: '加载记录失败',
          icon: 'none'
        });
      }
    } finally {
      this.setData({
        loadingRecords: false
      });
    }
  },

  // 加载今日健康打卡记录
  async loadTodayHealthCheckIns() {
    if (!this.data.currentUser) return;
    
    try {
      const todayCheckIns = await HealthCheckInService.getTodayHealthCheckIns(this.data.currentUser);
      console.log('📅 今日健康打卡记录:', todayCheckIns.length, '条');
      
      this.setData({
        todayCheckIns: todayCheckIns.map(checkin => ({
          id: checkin.id,
          healthScore: checkin.get('healthScore'),
          canCheckIn: checkin.get('canCheckIn'),
          checkedIn: checkin.get('checkedIn'),
          createdAt: checkin.createdAt,
          personalizedAdvice: checkin.get('personalizedAdvice')
        }))
      });
    } catch (error) {
      console.error('加载今日打卡记录失败:', error);
      // 不显示错误提示，因为这是后台数据加载
    }
  },

  // 加载挑战统计数据
  async loadChallengeStats() {
    if (!this.data.currentUser || !this.data.userProfile) return;

    try {
      const stats = await WeeklyChallengeService.getChallengeStats(this.data.currentUser);
      console.log('🏆 7天挑战统计:', stats);
      
      this.setData({
        challengeStats: {
          currentDay: Math.min(stats.currentDay || 1, 7),
          completeMeals: stats.completeMeals || 0,
          targetMeals: stats.targetMeals || 21,
          successRate: Math.round(stats.successRate || 0),
          daysRemaining: Math.max(stats.daysRemaining || 7, 0),
          challengeActive: stats.challengeActive !== false
        }
      });
    } catch (error) {
      console.error('加载挑战统计失败:', error);
      // 使用默认统计数据
      this.setData({
        challengeStats: {
          currentDay: 1,
          completeMeals: 0,
          targetMeals: 21,
          successRate: 0,
          daysRemaining: 7,
          challengeActive: true
        }
      });
    }
  },

  // 选择图片来源
  chooseImageSource() {
    wx.showActionSheet({
      itemList: ['拍照', '从相册选择'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.takePhoto();
        } else if (res.tapIndex === 1) {
          this.chooseFromAlbum();
        }
      }
    });
  },

  // 拍照
  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      camera: 'back',
      success: (res) => {
        const imagePath = res.tempFiles[0].tempFilePath;
        this.setData({
          selectedImage: imagePath
        });
        this.showUploadConfirm(imagePath);
      },
      fail: (error) => {
        console.error('拍照失败:', error);
        if (error.errMsg !== 'chooseMedia:fail cancel') {
          wx.showToast({
            title: '拍照失败',
            icon: 'none'
          });
        }
      }
    });
  },

  // 从相册选择
  chooseFromAlbum() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        const imagePath = res.tempFiles[0].tempFilePath;
        this.setData({
          selectedImage: imagePath
        });
        this.showUploadConfirm(imagePath);
      },
      fail: (error) => {
        console.error('选择图片失败:', error);
        if (error.errMsg !== 'chooseMedia:fail cancel') {
          wx.showToast({
            title: '选择图片失败',
            icon: 'none'
          });
        }
      }
    });
  },

  // 显示上传确认
  showUploadConfirm(imagePath) {
    this.setData({
      previewImage: imagePath,
      showImageModal: true
    });
  },

  // 关闭图片预览模态框
  closeImageModal() {
    this.setData({
      showImageModal: false,
      previewImage: '',
      selectedImage: ''
    });
  },

  // 确认上传并进行健康评估
  async confirmUpload() {
    const { selectedImage, userProfile, currentUser } = this.data;
    
    if (!selectedImage) {
      return;
    }

    // 检查是否有用户资料
    if (!userProfile) {
      wx.showModal({
        title: '提示',
        content: '请先完善个人资料，然后再记录饮食',
        showCancel: false,
        success: () => {
          wx.redirectTo({
            url: '/pages/profile/profile'
          });
        }
      });
      return;
    }

    this.setData({
      isUploading: true,
      showImageModal: false,
      isEvaluating: true,
      evaluationProgress: '正在上传图片...'
    });

    wx.showLoading({
      title: '上传中...'
    });

    try {
      // 1. 上传图片到LeanCloud
      const file = new AV.File('meal_image.jpg', {
        blob: {
          uri: selectedImage,
        },
      });
      
      const uploadedFile = await file.save();
      console.log('图片上传成功:', uploadedFile.get('url'));

      // 2. 创建饮食记录（只关联UserProfile）
      const mealRecord = new AV.Object('MealRecord');
      mealRecord.set('user', userProfile);
      mealRecord.set('image', uploadedFile);
      mealRecord.set('mealTime', new Date());

      await mealRecord.save();
      console.log('饮食记录保存成功:', mealRecord.id);

      // 3. 调用健康评估Agent进行分析
      this.setData({
        evaluationProgress: '正在分析饮食健康度...'
      });

      wx.showLoading({
        title: 'AI分析中...'
      });

      const evaluationResult = await HealthEvaluationService.evaluateHealthyMeal(
        userProfile, 
        mealRecord, 
        uploadedFile
      );

      console.log('健康评估结果:', evaluationResult);

      // 4. 更新饮食记录的分析结果
      if (evaluationResult.analysis) {
        mealRecord.set('analysis', JSON.stringify(evaluationResult.analysis));
      }
      if (evaluationResult.health_score) {
        // 根据健康分数估算卡路里
        const estimatedCalories = this.estimateCaloriesFromScore(evaluationResult.health_score);
        mealRecord.set('calories', estimatedCalories);
      }
      await mealRecord.save();

      // 5. 创建健康打卡记录
      if (evaluationResult.can_check_in) {
        await HealthCheckInService.createHealthCheckIn(
          currentUser,
          userProfile,
          mealRecord,
          evaluationResult
        );

        // 6. 更新7天挑战进度
        await WeeklyChallengeService.updateChallengeProgress(currentUser, evaluationResult);
      }

      wx.hideLoading();

      // 7. 根据健康评估结果决定显示方式
      if (evaluationResult.can_check_in === false) {
        // 如果饮食不健康，跳转到情绪分析页面
        console.log('🧠 饮食不健康，跳转到情绪分析页面');
        
        // 构建传递给情绪分析页面的数据
        const nutritionData = {
          health_score: evaluationResult.health_score,
          is_healthy: evaluationResult.is_healthy,
          analysis: evaluationResult.analysis,
          suggestions: evaluationResult.suggestions,
          personalized_advice: evaluationResult.personalized_advice,
          next_meal_recommendation: evaluationResult.next_meal_recommendation
        };

        // 跳转到情绪分析页面
        wx.navigateTo({
          url: `/pages/emotion-chat/emotion-chat?nutritionData=${encodeURIComponent(JSON.stringify(nutritionData))}&imageUrl=${encodeURIComponent(uploadedFile.get('url'))}`
        });
      } else {
        // 如果饮食健康，正常显示评估结果
        console.log('✅ 饮食健康，显示正常评估结果');
        this.setData({
          healthResultData: evaluationResult,
          showHealthResult: true
        });
      }

      // 刷新记录列表和统计数据
      this.loadMealRecords();
      this.loadChallengeStats();
      this.loadTodayHealthCheckIns();

      // 清除选中的图片
      this.setData({
        selectedImage: ''
      });

    } catch (error) {
      wx.hideLoading();
      console.error('❌ 上传或评估失败:', error);
      
      // 详细的错误分类和用户友好的错误信息
      let errorMessage = '处理失败，请稍后重试';
      let showRetryButton = false;
      
      if (error.code === 413) {
        errorMessage = '图片文件过大，请选择小于5MB的图片';
      } else if (error.code === 141 || error.message.includes('网络')) {
        errorMessage = '网络连接失败，请检查网络后重试';
        showRetryButton = true;
      } else if (error.message.includes('API认证失败')) {
        errorMessage = '健康分析服务配置有误，请联系管理员';
      } else if (error.message.includes('请求超时')) {
        errorMessage = 'AI分析超时，图片已保存，可稍后查看分析结果';
        showRetryButton = true;
      } else if (error.message.includes('Agent')) {
        errorMessage = '健康分析暂时不可用，但图片已成功保存';
      } else if (error.code === 101) {
        errorMessage = '数据保存失败，请检查网络连接';
      } else {
        // 对于未知错误，提供通用信息
        errorMessage = '服务暂时不可用，请稍后重试';
        showRetryButton = true;
      }
      
      console.warn('🔧 错误处理:', {
        原始错误: error.message,
        错误代码: error.code,
        用户提示: errorMessage,
        显示重试: showRetryButton
      });
      
      if (showRetryButton) {
        wx.showModal({
          title: '操作失败',
          content: errorMessage,
          cancelText: '取消',
          confirmText: '重试',
          success: (res) => {
            if (res.confirm) {
              // 重新尝试上传和分析
              this.confirmUpload();
            }
          }
        });
      } else {
        wx.showToast({
          title: errorMessage,
          icon: 'none',
          duration: 3500
        });
      }
      
      // 记录错误统计（可用于后续优化）
      this.recordError(error);
    } finally {
      this.setData({
        isUploading: false,
        isEvaluating: false,
        evaluationProgress: ''
      });
    }
  },

  // 错误记录方法（用于统计和优化）
  recordError(error) {
    try {
      const errorInfo = {
        timestamp: new Date().toISOString(),
        errorMessage: error.message || '未知错误',
        errorCode: error.code || 'NO_CODE',
        userAgent: wx.getSystemInfoSync().system,
        networkType: 'unknown'
      };

      // 获取网络状态
      wx.getNetworkType({
        success: (res) => {
          errorInfo.networkType = res.networkType;
          console.log('📊 错误统计记录:', errorInfo);
        }
      });

      // 可以选择将错误信息保存到本地或上报到服务器
      // wx.setStorageSync('error_logs', [errorInfo, ...logs]);
    } catch (recordError) {
      console.error('记录错误信息失败:', recordError);
    }
  },

  // 根据健康分数估算卡路里
  estimateCaloriesFromScore(healthScore) {
    // 这是一个简单的估算方法，您可以根据实际需要调整
    const baseCalories = 400; // 基础热量
    const scoreMultiplier = healthScore / 100;
    return Math.round(baseCalories * scoreMultiplier * (0.8 + Math.random() * 0.4));
  },

  // 关闭健康评估结果
  closeHealthResult() {
    this.setData({
      showHealthResult: false,
      healthResultData: null
    });
  },

  // 查看详细分析
  viewDetailedAnalysis() {
    if (this.data.healthResultData) {
      wx.navigateTo({
        url: '/pages/health-result/health-result?data=' + encodeURIComponent(JSON.stringify(this.data.healthResultData))
      });
    }
  },

  // 生成模拟AI分析结果
  generateMockAnalysis() {
    const analyses = [
      { analysis: '这是一份营养均衡的餐食，含有丰富的蛋白质和维生素。建议搭配一些蔬菜会更好。', calories: 450 },
      { analysis: '看起来是一道美味的菜肴！注意控制油盐的摄入量，保持健康饮食。', calories: 320 },
      { analysis: '这份食物富含膳食纤维，对肠道健康有益。建议适量食用，避免过量。', calories: 280 },
      { analysis: '营养丰富的一餐！建议搭配适量的水果，补充维生素C。', calories: 380 },
      { analysis: '看起来很有食欲！注意细嚼慢咽，有助于消化和营养吸收。', calories: 420 }
    ];
    
    return analyses[Math.floor(Math.random() * analyses.length)];
  },

  // 预览历史图片
  previewMealImage(e) {
    const { url } = e.currentTarget.dataset;
    wx.previewImage({
      current: url,
      urls: [url]
    });
  },

  // 跳转到聊天页面
  goToChat() {
    wx.navigateTo({
      url: '/pages/chat/chat'
    });
  },

  // 跳转到用户信息页面
  goToUserInfo() {
    wx.navigateTo({
      url: '/pages/user-info/user-info'
    });
  },

  // 跳转到设置页面
  goToSettings() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    });
  },

  // 跳转到健康问答助手页面
  goToHealthQA() {
    wx.navigateTo({
      url: '/pages/health-qa/health-qa'
    });
  },

  // 清空健康问答对话
  clearHealthQAChat() {
    wx.showModal({
      title: '提示',
      content: '确定要清空健康问答的对话记录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清空health-qa页面的对话记录（如果需要的话）
          wx.showToast({
            title: '对话已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  // 跳转到情绪记录页面
  goToEmotionRecord() {
    wx.navigateTo({
      url: '/pages/emotion-record/emotion-record'
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMealRecords().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 头像加载错误处理
  onAvatarError(e) {
    console.log('头像加载失败，使用默认头像');
    // 清空头像URL，使用默认样式
    this.setData({
      'userInfo.avatarUrl': ''
    });
  },

  // 格式化时间
  formatTime(date) {
    if (!date) return '';
    
    const now = new Date();
    const mealDate = new Date(date);
    const diff = now - mealDate;
    const dayDiff = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (dayDiff === 0) {
      return '今天 ' + mealDate.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (dayDiff === 1) {
      return '昨天 ' + mealDate.toLocaleTimeString('zh-CN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return mealDate.toLocaleDateString('zh-CN', { 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
  }
});
