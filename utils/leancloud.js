// utils/leancloud.js
const AV = require('../libs/av-core-min.js');
const config = require('./config.js');

// 初始化LeanCloud
function initLeanCloud() {
  AV.init({
    appId: config.leancloud.appId,
    appKey: config.leancloud.appKey,
    serverURL: config.leancloud.serverURL
  });
  
  console.log('LeanCloud 初始化完成');
}

// 获取当前用户
function getCurrentUser() {
  return AV.User.current();
}

// 检查用户登录状态
function checkLogin() {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('用户未登录');
  }
  return user;
}

// 用户登录
async function login(username, password) {
  try {
    const user = await AV.User.logIn(username, password);
    return user;
  } catch (error) {
    console.error('登录失败:', error);
    throw error;
  }
}

// 用户注册
async function register(username, password, email = null) {
  try {
    const user = new AV.User();
    user.setUsername(username);
    user.setPassword(password);
    if (email) {
      user.setEmail(email);
    }
    
    const savedUser = await user.signUp();
    return savedUser;
  } catch (error) {
    console.error('注册失败:', error);
    throw error;
  }
}

// 用户登出
function logout() {
  AV.User.logOut();
  console.log('用户已登出');
}

// 微信小程序登录
async function wxLogin(code) {
  try {
    const user = await AV.User.loginWithWeapp(code);
    return user;
  } catch (error) {
    console.error('微信登录失败:', error);
    throw error;
  }
}

module.exports = {
  initLeanCloud,
  getCurrentUser,
  checkLogin,
  login,
  register,
  logout,
  wxLogin,
  AV
};
