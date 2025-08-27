// pages/profile/profile.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    currentUser: null,
    formData: {
      nickname: '', // 昵称
      age: '',
      gender: '', // 男/女
      height: '',
      weight: '',
      healthcondition: '' // 健康状况（慢性疾病、过敏史、用药情况等）
    },
    genderOptions: [
      { value: '男', label: '男' },
      { value: '女', label: '女' }
    ],
    isSubmitting: false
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

    // 检查是否已填写过问卷
    this.checkExistingProfile();
  },

  // 检查是否已存在用户问卷
  async checkExistingProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.currentUser);
      const profile = await query.first();
      
      if (profile) {
        // 已存在问卷，填充表单数据
        this.setData({
          formData: {
            nickname: profile.get('nickname') || '',
            age: profile.get('age') || '',
            gender: profile.get('gender') || '',
            height: profile.get('height') || '',
            weight: profile.get('weight') || '',
            healthcondition: profile.get('healthcondition') || ''
          }
        });
      }
    } catch (error) {
      console.error('检查用户问卷失败:', error);
    }
  },

  // 输入框事件处理
  handleInputChange(e) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;
    
    this.setData({
      [`formData.${field}`]: value
    });
  },

  // 性别选择处理
  handleGenderChange(e) {
    const gender = this.data.genderOptions[e.detail.value].value;
    this.setData({
      'formData.gender': gender
    });
  },

  // 表单验证
  validateForm() {
    const { nickname, age, gender, height, weight, healthcondition } = this.data.formData;
    
    if (!nickname) {
      wx.showToast({
        title: '请填写昵称',
        icon: 'none'
      });
      return false;
    }

    if (!age) {
      wx.showToast({
        title: '请填写年龄',
        icon: 'none'
      });
      return false;
    }

    if (!gender) {
      wx.showToast({
        title: '请选择性别',
        icon: 'none'
      });
      return false;
    }

    if (!height) {
      wx.showToast({
        title: '请填写身高',
        icon: 'none'
      });
      return false;
    }

    if (!weight) {
      wx.showToast({
        title: '请填写体重',
        icon: 'none'
      });
      return false;
    }

    if (!healthcondition) {
      wx.showToast({
        title: '请简要描述健康状况',
        icon: 'none'
      });
      return false;
    }

    // 数值验证
    const ageNum = parseInt(age);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);

    if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      wx.showToast({
        title: '年龄必须在1-120之间',
        icon: 'none'
      });
      return false;
    }

    if (isNaN(heightNum) || heightNum < 50 || heightNum > 250) {
      wx.showToast({
        title: '身高必须在50-250cm之间',
        icon: 'none'
      });
      return false;
    }

    if (isNaN(weightNum) || weightNum < 10 || weightNum > 300) {
      wx.showToast({
        title: '体重必须在10-300kg之间',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  // 提交表单（第一步）
  submitForm() {
    if (!this.validateForm()) {
      return;
    }

    // 将第一步的数据保存到本地存储
    const step1Data = {
      nickname: this.data.formData.nickname,
      age: parseInt(this.data.formData.age),
      gender: this.data.formData.gender,
      height: parseFloat(this.data.formData.height),
      weight: parseFloat(this.data.formData.weight),
      healthcondition: this.data.formData.healthcondition
    };

    wx.setStorageSync('profile_step1_data', step1Data);

    wx.showToast({
      title: '信息已保存',
      icon: 'success'
    });

    // 跳转到第二步
    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/profile-step2/profile-step2'
      });
    }, 1000);
  },

  // 跳过问卷
  skipProfile() {
    wx.showModal({
      title: '提示',
      content: '跳过填写将使用默认设置，这可能影响个性化建议的准确性，确定要跳过吗？',
      success: (res) => {
              if (res.confirm) {
        // 直接跳转到主界面 (使用switchTab因为main是tab页面)
        wx.switchTab({
          url: '/pages/main/main'
        });
      }
      }
    });
  },

  // 页面卸载时，也从本地存储加载数据（如果用户返回）
  onShow() {
    try {
      const savedData = wx.getStorageSync('profile_step1_data');
      if (savedData) {
        this.setData({
          formData: {
            nickname: savedData.nickname || '',
            age: savedData.age ? savedData.age.toString() : '',
            gender: savedData.gender || '',
            height: savedData.height ? savedData.height.toString() : '',
            weight: savedData.weight ? savedData.weight.toString() : '',
            healthcondition: savedData.healthcondition || ''
          }
        });
      }
    } catch (error) {
      console.error('加载本地数据失败:', error);
    }
  }
});
