// pages/index/index.js

// 引入我们放在 app.js 里已经初始化好的 AV 对象
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    userInfo: null, // 微信用户信息
    hasUserInfo: false, // 是否已获取用户信息
    canIUseGetUserProfile: false, // 是否支持新的用户授权API
    isProcessing: false // 是否正在处理授权
  },

  onLoad() {
    // 检查当前用户是否已经注册登录
    const currentUser = AV.User.current();
    if (currentUser) {
      // 检查是否完成了个人问卷
      this.checkUserProfile(currentUser);
    }

    // 检查微信API支持情况
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      });
    }
  },

  // 检查用户是否完成个人问卷
  async checkUserProfile(user) {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', user);
      const profile = await query.first();
      
      if (profile) {
        // 已完成问卷，跳转到主界面 (使用switchTab因为main是tab页面)
        wx.switchTab({
          url: '/pages/main/main'
        });
      } else {
        // 未完成问卷，跳转到问卷页面
        wx.redirectTo({
          url: '/pages/profile/profile'
        });
      }
    } catch (error) {
      console.error('检查用户问卷失败:', error);
    }
  },

  // 获取用户信息（新版API）
  getUserProfile() {
    // 防止频繁调用
    if (this.data.isProcessing) {
      wx.showToast({
        title: '正在处理，请稍候',
        icon: 'none'
      });
      return;
    }

    this.setData({
      isProcessing: true
    });

    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        });
        this.registerUser(res.userInfo);
      },
      fail: (error) => {
        console.error('获取用户信息失败:', error);
        wx.showToast({
          title: '需要授权才能继续',
          icon: 'none'
        });
        this.setData({
          isProcessing: false
        });
      }
    });
  },

  // 获取用户信息（兼容旧版）
  bindGetUserInfo(e) {
    // 防止频繁调用
    if (this.data.isProcessing) {
      wx.showToast({
        title: '正在处理，请稍候',
        icon: 'none'
      });
      return;
    }

    if (e.detail.userInfo) {
      this.setData({
        userInfo: e.detail.userInfo,
        hasUserInfo: true,
        isProcessing: true
      });
      this.registerUser(e.detail.userInfo);
    } else {
      wx.showToast({
        title: '需要授权才能继续',
        icon: 'none'
      });
    }
  },

  // 用户注册
  async registerUser(userInfo) {
    wx.showLoading({
      title: '注册中...',
    });

    try {
      // 1. 先进行微信登录获取openid
      const loginRes = await this.wxLogin();
      const openid = loginRes.openid;

      // 2. 检查用户是否已经存在
      let user = await this.findExistingUser(openid);

      if (!user) {
        // 3. 创建新用户
        user = new AV.User();
        user.set('username', `wx_${openid}`);
        user.set('password', openid); // 使用openid作为密码
        user.set('openid', openid);
        user.set('nickName', userInfo.nickName);
        user.set('avatarUrl', userInfo.avatarUrl);
        user.set('gender', userInfo.gender);
        user.set('province', userInfo.province);
        user.set('city', userInfo.city);
        user.set('country', userInfo.country);
        
        await user.signUp();
        console.log('用户注册成功:', user);
      } else {
        // 4. 用户已存在，直接登录
        await AV.User.logIn(`wx_${openid}`, openid);
        console.log('用户登录成功:', user);
      }

      wx.hideLoading();
      wx.showToast({
        title: '注册成功！',
        icon: 'success'
      });

      // 5. 检查是否需要完善个人问卷
      setTimeout(() => {
        this.checkUserProfile(user);
      }, 1500);

    } catch (error) {
      wx.hideLoading();
      console.error('注册失败:', error);
      
      let errorMessage = '注册失败';
      if (error.code === 202) {
        errorMessage = '用户名已被占用';
      } else if (error.code === 125) {
        errorMessage = '邮箱地址无效';
      } else {
        errorMessage = error.message || '注册失败';
      }
      
      wx.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 2000
      });
      
      // 重置处理状态
      this.setData({
        isProcessing: false
      });
    }
  },

  // 微信登录
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (loginRes) => {
          if (loginRes.code) {
            // 这里应该调用后端接口用code换取openid
            // 由于是demo，我们模拟一个openid
            const mockOpenid = 'mock_openid_' + Date.now();
            resolve({ openid: mockOpenid });
          } else {
            reject(new Error('微信登录失败'));
          }
        },
        fail: reject
      });
    });
  },

  // 查找已存在的用户
  async findExistingUser(openid) {
    try {
      const query = new AV.Query('_User');
      query.equalTo('openid', openid);
      return await query.first();
    } catch (error) {
      console.error('查找用户失败:', error);
      return null;
    }
  }
});