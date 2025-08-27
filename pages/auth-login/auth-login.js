// 登录页面逻辑（保留原有项目登录/注册逻辑，新增用户名密码方式）
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    username: '',
    password: '',
    isSubmitting: false
  },
  // 表单提交（语义化）
  onFormSubmit() {
    this.onLogin();
  },

  // 用户名输入
  onUsernameInput(e) {
    this.setData({ username: e.detail.value.trim() });
  },

  // 密码输入
  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  // 去注册页面
  goRegister() {
    wx.navigateTo({ 
      url: '/pages/auth-register/auth-register'
    });
  },

  // 登录提交
  async onLogin() {
    const { username, password, isSubmitting } = this.data;
    if (isSubmitting) return;

    if (!username) {
      wx.showToast({ title: '请输入用户名', icon: 'none' });
      return;
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' });
      return;
    }

    this.setData({ isSubmitting: true });
    wx.showLoading({ title: '登录中...' });

    try {
      await AV.User.logIn(username, password);
      wx.hideLoading();
      wx.showToast({ title: '登录成功', icon: 'success' });

      // 登录成功后：如果已有资料则进主页，否则去完善问卷
      const currentUser = AV.User.current();
      const query = new AV.Query('UserProfile');
      query.equalTo('user', currentUser);
      const profile = await query.first();
      if (profile) {
        wx.switchTab({ url: '/pages/main/main' });
      } else {
        wx.redirectTo({ url: '/pages/profile/profile' });
      }
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: error.message || '登录失败', icon: 'none' });
    } finally {
      this.setData({ isSubmitting: false });
    }
  }
});


