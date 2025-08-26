// pages/profile-step2/profile-step2.js
Page({
  data: {
    currentUser: null,
    formData: {
      spicefood: 3, // 辛辣食物偏好 1-5
      sweetfood: 3, // 甜食偏好 1-5
      foodtemperature: 3 // 食物温度偏好 1-5
    },
    spiceLabels: ['不能吃辣', '微辣偏好', '中等辣度', '比较能吃辣', '非常能吃辣'],
    sweetLabels: ['不喜欢甜食', '偶尔吃甜食', '适度喜欢甜食', '比较爱吃甜食', '非常爱吃甜食'],
    temperatureLabels: ['偏爱冷食', '偏爱凉食', '温食适宜', '偏爱热食', '非常爱烫食'],
    step1Data: null // 第一步的数据
  },

  onLoad() {
    // 检查用户登录状态
    const currentUser = require('../../libs/av-core-min.js').User.current();
    if (!currentUser) {
      wx.redirectTo({
        url: '/pages/index/index'
      });
      return;
    }

    this.setData({
      currentUser: currentUser
    });

    // 加载第一步数据
    this.loadStep1Data();
    
    // 加载已保存的第二步数据（如果有）
    this.loadStep2Data();
  },

  // 加载第一步数据
  loadStep1Data() {
    try {
      const step1Data = wx.getStorageSync('profile_step1_data');
      if (!step1Data) {
        // 如果没有第一步数据，返回第一步
        wx.showModal({
          title: '提示',
          content: '请先完成基本信息填写',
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
        step1Data: step1Data
      });
    } catch (error) {
      console.error('加载第一步数据失败:', error);
    }
  },

  // 加载第二步数据
  loadStep2Data() {
    try {
      const step2Data = wx.getStorageSync('profile_step2_data');
      if (step2Data) {
        this.setData({
          formData: {
            spicefood: step2Data.spicefood || 3,
            sweetfood: step2Data.sweetfood || 3,
            foodtemperature: step2Data.foodtemperature || 3
          }
        });
      }
    } catch (error) {
      console.error('加载第二步数据失败:', error);
    }
  },

  // 辛辣食物偏好滑动条改变
  onSpiceSliderChange(e) {
    this.setData({
      'formData.spicefood': e.detail.value
    });
  },

  // 甜食偏好滑动条改变
  onSweetSliderChange(e) {
    this.setData({
      'formData.sweetfood': e.detail.value
    });
  },

  // 食物温度偏好滑动条改变
  onTemperatureSliderChange(e) {
    this.setData({
      'formData.foodtemperature': e.detail.value
    });
  },

  // 获取偏好描述文字
  getSpiceLabel(value) {
    return this.data.spiceLabels[value - 1] || '';
  },

  getSweetLabel(value) {
    return this.data.sweetLabels[value - 1] || '';
  },

  getTemperatureLabel(value) {
    return this.data.temperatureLabels[value - 1] || '';
  },

  // 返回上一步
  goBack() {
    wx.navigateBack();
  },

  // 提交表单（第二步）
  submitForm() {
    // 保存第二步数据
    const step2Data = {
      spicefood: this.data.formData.spicefood,
      sweetfood: this.data.formData.sweetfood,
      foodtemperature: this.data.formData.foodtemperature
    };

    wx.setStorageSync('profile_step2_data', step2Data);

    wx.showToast({
      title: '偏好已保存',
      icon: 'success'
    });

    // 跳转到第三步
    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/profile-step3/profile-step3'
      });
    }, 1000);
  },

  // 跳过当前步骤
  skipStep() {
    wx.showModal({
      title: '提示',
      content: '跳过此步骤将使用默认设置，确定要跳过吗？',
      success: (res) => {
        if (res.confirm) {
          // 跳转到第三步
          wx.navigateTo({
            url: '/pages/profile-step3/profile-step3'
          });
        }
      }
    });
  }
});
