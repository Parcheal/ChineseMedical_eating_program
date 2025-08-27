// 注册页面逻辑（兼容保留原有微信授权流程，新增手动注册）
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    username: '',
    password: '',
    confirmPassword: '',
    isSubmitting: false
  },
  // 表单提交（语义化）
  onFormSubmit() {
    this.onRegister();
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value.trim() });
  },
  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },
  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  // 去登录页面  
  goLogin() {
    wx.navigateBack();
  },

  // 注册提交
  async onRegister() {
    const { username, password, confirmPassword, isSubmitting } = this.data;
    if (isSubmitting) return;

    if (!username) {
      wx.showToast({ title: '请输入用户名', icon: 'none' });
      return;
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' });
      return;
    }
    if (password.length < 6) {
      wx.showToast({ title: '密码至少6位', icon: 'none' });
      return;
    }
    if (password !== confirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }

    this.setData({ isSubmitting: true });
    wx.showLoading({ title: '注册中...' });

    try {
      const user = new AV.User();
      user.set('username', username);
      user.set('password', password);
      await user.signUp();

      wx.hideLoading();
      wx.showToast({ title: '注册成功', icon: 'success' });

      // 注册成功后跳转到完善资料
      wx.redirectTo({ url: '/pages/profile/profile' });
    } catch (error) {
      wx.hideLoading();
      let msg = error.message || '注册失败';
      if (error.code === 202) msg = '用户名已被占用';
      wx.showToast({ title: msg, icon: 'none' });
    } finally {
      this.setData({ isSubmitting: false });
    }
  }
});


