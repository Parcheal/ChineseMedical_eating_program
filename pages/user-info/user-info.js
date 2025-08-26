// pages/user-info/user-info.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    userExtendInfo: null,
    loading: true,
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
  }
});
