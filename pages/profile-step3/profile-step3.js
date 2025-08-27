// pages/profile-step3/profile-step3.js
const { UserProfileService } = require('../../utils/api.js');

Page({
  data: {
    currentUser: null,
    formData: {
      meatandvegetable: '' // 荤素搭配偏好
    },
    meatVegetableOptions: [
      { value: '爱吃肉', label: '爱吃肉', icon: '🥩', desc: '偏爱肉类食物，享受丰富的蛋白质' },
      { value: '爱吃素', label: '爱吃素', icon: '🥬', desc: '偏爱素食，追求清淡健康的饮食' },
      { value: '荤素均衡', label: '荤素均衡', icon: '🍽️', desc: '荤素搭配，营养均衡，什么都吃' }
    ],
    selectedIndex: -1,
    step1Data: null, // 第一步数据
    step2Data: null, // 第二步数据
    isSubmitting: false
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

    // 加载前两步数据
    this.loadPreviousData();
    
    // 加载已保存的第三步数据（如果有）
    this.loadStep3Data();
  },

  // 加载前两步数据
  loadPreviousData() {
    try {
      const step1Data = wx.getStorageSync('profile_step1_data');
      const step2Data = wx.getStorageSync('profile_step2_data');
      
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
        step1Data: step1Data,
        step2Data: step2Data
      });
    } catch (error) {
      console.error('加载前两步数据失败:', error);
    }
  },

  // 加载第三步数据
  loadStep3Data() {
    try {
      const step3Data = wx.getStorageSync('profile_step3_data');
      if (step3Data && step3Data.meatandvegetable) {
        const index = this.data.meatVegetableOptions.findIndex(
          option => option.value === step3Data.meatandvegetable
        );
        this.setData({
          'formData.meatandvegetable': step3Data.meatandvegetable,
          selectedIndex: index
        });
      }
    } catch (error) {
      console.error('加载第三步数据失败:', error);
    }
  },

  // 选择荤素偏好
  selectMeatVegetablePreference(e) {
    const { index, value } = e.currentTarget.dataset;
    this.setData({
      selectedIndex: index,
      'formData.meatandvegetable': value
    });
  },

  // 返回上一步
  goBack() {
    wx.navigateBack();
  },

  // 表单验证
  validateForm() {
    if (!this.data.formData.meatandvegetable) {
      wx.showToast({
        title: '请选择您的荤素搭配偏好',
        icon: 'none'
      });
      return false;
    }
    return true;
  },

  // 提交表单（完成所有步骤）
  async submitForm() {
    if (!this.validateForm()) {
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
      // 保存第三步数据
      const step3Data = {
        meatandvegetable: this.data.formData.meatandvegetable
      };
      wx.setStorageSync('profile_step3_data', step3Data);

      // 合并所有步骤的数据
      const completeProfileData = {
        ...this.data.step1Data,
        ...this.data.step2Data,
        ...step3Data
      };

      console.log('合并后的用户资料数据:', completeProfileData);

      // 保存到LeanCloud
      await UserProfileService.saveUserProfile(this.data.currentUser, completeProfileData);

      // 清除本地存储的临时数据
      wx.removeStorageSync('profile_step1_data');
      wx.removeStorageSync('profile_step2_data');
      wx.removeStorageSync('profile_step3_data');

      wx.hideLoading();
      
      wx.showModal({
        title: '完成',
        content: '个人信息设置完成！现在可以开始使用智能诊疗服务了。',
        showCancel: false,
        success: () => {
          // 跳转到主界面 (使用switchTab因为main是tab页面)
          wx.switchTab({
            url: '/pages/main/main'
          });
        }
      });

    } catch (error) {
      wx.hideLoading();
      console.error('保存用户资料失败:', error);
      
      let errorMessage = '保存失败，请重试';
      if (error.code === 403) {
        errorMessage = '权限不足，请检查网络连接';
      } else if (error.code === 141) {
        errorMessage = '网络连接失败，请重试';
      }
      
      wx.showModal({
        title: '保存失败',
        content: errorMessage,
        showCancel: true,
        cancelText: '重试',
        confirmText: '跳过',
        success: (res) => {
          if (res.confirm) {
            // 跳过并跳转到主界面 (使用switchTab因为main是tab页面)
            wx.switchTab({
              url: '/pages/main/main'
            });
          }
        }
      });
    } finally {
      this.setData({
        isSubmitting: false
      });
    }
  },

  // 跳过当前步骤
  skipStep() {
    wx.showModal({
      title: '提示',
      content: '跳过此步骤将使用默认设置，确定要跳过并完成设置吗？',
      success: async (res) => {
        if (res.confirm) {
          // 设置默认值并提交
          this.setData({
            'formData.meatandvegetable': '荤素均衡',
            selectedIndex: 2
          });
          await this.submitForm();
        }
      }
    });
  }
});
