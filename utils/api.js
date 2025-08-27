// utils/api.js
// API配置和工具函数

// API配置 - 请根据您的Coze Agent配置进行修改
const API_CONFIG = {
  // Coze API 基础配置
  BASE_URL: 'https://api.coze.cn/v3/chat',  // Coze API 地址
  API_KEY: 'pat_Pl96oNjNGhN762CFNfwS3JFpJaW7MpK85Mjdp2aQlJ6zU91eBSfBor4yZmbdcv71',  // 请在这里填入您的Personal Access Token
  BOT_ID: '',   // 请在这里填入您的聊天Bot ID（如果有）
  
  // 健康评估Agent配置 - 这是主要使用的多模态健康分析Agent
  HEALTH_AGENT_BOT_ID: '7541587953618337802', // 请填入健康评估Agent的Bot ID（必填）
  // 测试用简化版Agent ID（待替换）
  // HEALTH_AGENT_BOT_ID: '请填入新的简化版Agent的Bot ID',
  
  // 情绪分析Agent配置 - 用于情绪饮食相关的对话分析
  EMOTION_AGENT_BOT_ID: '7542486472612855844', // 请填入情绪分析Agent的Bot ID
  
  // 健康问答助手Agent配置 - 用于综合养生建议和健康问答
  HEALTH_QA_AGENT_BOT_ID: '', // 请填入健康问答助手Agent的Bot ID
  
  // 请求配置
  TIMEOUT: 60000,  // 增加超时时间，AI分析可能需要更长时间
  MAX_RETRIES: 3
};

// 配置检查函数
function checkHealthAgentConfig() {
  if (!API_CONFIG.API_KEY) {
    console.warn('⚠️ 请在 utils/api.js 中配置 API_KEY（Personal Access Token）');
    return false;
  }
  if (!API_CONFIG.HEALTH_AGENT_BOT_ID) {
    console.warn('⚠️ 请在 utils/api.js 中配置 HEALTH_AGENT_BOT_ID（健康评估Agent的Bot ID）');
    return false;
  }
  console.log('✅ Coze健康评估Agent配置完整');
  return true;
}

/**
 * 调用Coze Agent API
 * @param {string} message 用户输入的消息
 * @param {string} sessionId 会话ID
 * @param {string} userId 用户ID
 * @returns {Promise<string>} AI回复内容
 */
function callCozeAPI(message, sessionId, userId) {
  return new Promise((resolve, reject) => {
    // 检查API配置
    if (!API_CONFIG.API_KEY || !API_CONFIG.BOT_ID) {
      reject(new Error('API配置不完整，请在utils/api.js中配置API_KEY和BOT_ID'));
      return;
    }

    const requestData = {
      bot_id: API_CONFIG.BOT_ID,
      user_id: userId || 'anonymous',
      stream: false,
      auto_save_history: true,
      additional_messages: [{
        role: "user",
        content: message,
        content_type: "text"
      }]
    };

    console.log('发送API请求:', requestData);

    wx.request({
      url: API_CONFIG.BASE_URL,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_CONFIG.API_KEY}`
      },
      data: requestData,
      timeout: API_CONFIG.TIMEOUT,
      success: (res) => {
        console.log('API响应:', res);
        
        if (res.statusCode === 200) {
          // 处理成功响应
          try {
            const responseData = res.data;
            
            if (responseData.code === 0 && responseData.data) {
              const messages = responseData.data.messages || [];
              const assistantMessages = messages.filter(msg => msg.role === 'assistant');
              
              if (assistantMessages.length > 0) {
                const lastMessage = assistantMessages[assistantMessages.length - 1];
                resolve(lastMessage.content || '抱歉，我无法理解您的问题。');
              } else {
                resolve('我正在学习中，请稍后再试。');
              }
            } else {
              reject(new Error(responseData.msg || 'API调用失败'));
            }
          } catch (error) {
            reject(new Error('解析API响应失败: ' + error.message));
          }
        } else {
          reject(new Error(`API请求失败，状态码: ${res.statusCode}`));
        }
      },
      fail: (error) => {
        console.error('API请求失败:', error);
        reject(new Error('网络请求失败，请检查网络连接'));
      }
    });
  });
}

/**
 * 模拟API调用（用于开发测试）
 * @param {string} message 用户消息
 * @returns {Promise<string>} 模拟的AI回复
 */
function mockAPICall(message) {
  return new Promise((resolve) => {
    // 模拟网络延迟
    setTimeout(() => {
      const responses = [
        '感谢您的咨询。根据您描述的症状，建议您注意休息，多喝温水。如果症状持续或加重，请及时就医。',
        '我理解您的担心。建议您保持良好的作息习惯，适度运动，均衡饮食。如有不适，请咨询专业医生。',
        '根据您的描述，这可能是常见的情况。建议您观察症状变化，如有疑问可随时咨询医生。',
        '请注意，我提供的信息仅供参考，不能替代专业医疗建议。如有紧急情况，请立即就医。',
        '建议您详细记录症状的时间、频率和严重程度，这将有助于医生的诊断。'
      ];
      
      const randomIndex = Math.floor(Math.random() * responses.length);
      resolve(responses[randomIndex]);
    }, 1000 + Math.random() * 2000);
  });
}

/**
 * 智能API调用函数（优先使用真实API，失败时使用模拟API）
 */
async function callAgentAPI(message, sessionId, userId) {
  try {
    // 如果API配置完整，尝试调用真实API
    if (API_CONFIG.API_KEY && API_CONFIG.BOT_ID) {
      return await callCozeAPI(message, sessionId, userId);
    } else {
      console.warn('API配置不完整，使用模拟响应');
      return await mockAPICall(message);
    }
  } catch (error) {
    console.error('真实API调用失败，使用模拟响应:', error);
    return await mockAPICall(message);
  }
}

// LeanCloud 数据操作工具函数
const AV = require('../libs/av-core-min.js');

/**
 * 用户相关操作
 */
const UserService = {
  // 通过openid查找用户（简化版，避免权限问题）
  async findUserByOpenid(openid) {
    // 由于权限限制，直接返回null，让系统尝试创建新用户
    return null;
  },

  // 创建新用户（简化版，只保存基本字段）
  async createUser(userInfo, openid) {
    try {
      const user = new AV.User();
      user.set('username', `wx_${openid}`);
      user.set('password', openid);
      
      // 只保存用户名和密码，其他信息存储到UserProfile中
      const savedUser = await user.signUp();
      console.log('用户注册成功:', savedUser.get('username'));
      
      // 不创建UserExtend表，直接返回用户
      return savedUser;
    } catch (error) {
      console.error('创建用户失败:', error);
      // 如果用户已存在，尝试登录
      if (error.code === 202) {
        try {
          const existingUser = await AV.User.logIn(`wx_${openid}`, openid);
          console.log('用户登录成功:', existingUser.get('username'));
          return existingUser;
        } catch (loginError) {
          console.error('登录失败:', loginError);
          throw error;
        }
      }
      throw error;
    }
  },



  // 获取当前用户
  getCurrentUser() {
    return AV.User.current();
  }
};

/**
 * 用户资料相关操作
 */
const UserProfileService = {
  // 获取用户资料
  async getUserProfile(user) {
    try {
      // 使用当前用户身份进行查询
      const query = new AV.Query('UserProfile');
      query.equalTo('user', user);
      
      // 如果用户已登录，使用master权限
      const currentUser = AV.User.current();
      if (currentUser) {
        return await query.first({ sessionToken: currentUser.getSessionToken() });
      } else {
        return await query.first();
      }
    } catch (error) {
      console.error('获取用户资料失败:', error);
      // 详细的错误处理
      if (error.code === 101) {
        console.log('UserProfile表不存在，将在首次创建数据时自动创建');
        return null;
      } else if (error.code === 403) {
        console.log('UserProfile表权限不足，请检查LeanCloud控制台权限设置');
        return null;
      } else if (error.code === 401) {
        console.log('用户未登录或session过期');
        return null;
      }
      return null;
    }
  },

  // 创建或更新用户资料
  async saveUserProfile(user, profileData) {
    try {
      let userProfile = await this.getUserProfile(user);
      
      if (!userProfile) {
        userProfile = new AV.Object('UserProfile');
        userProfile.set('user', user);
      }

      // 更新基本资料数据
      userProfile.set('nickname', profileData.nickname || '');
      userProfile.set('age', profileData.age);
      userProfile.set('gender', profileData.gender);
      userProfile.set('height', profileData.height);
      userProfile.set('weight', profileData.weight);
      userProfile.set('healthcondition', profileData.healthcondition || '');
      
      // 新增食物偏好字段（将等级转换为描述文字）
      userProfile.set('spicefood', this.convertLevelToText(profileData.spicefood, 'spice'));
      userProfile.set('sweetfood', this.convertLevelToText(profileData.sweetfood, 'sweet'));
      userProfile.set('foodtemperature', this.convertLevelToText(profileData.foodtemperature, 'temperature'));
      userProfile.set('meatandvegetable', profileData.meatandvegetable || '');
      
      // 计算BMI
      if (profileData.height && profileData.weight) {
        const bmi = (profileData.weight / Math.pow(profileData.height / 100, 2)).toFixed(1);
        userProfile.set('bmi', parseFloat(bmi));
      }

      // 使用当前用户身份进行保存
      const currentUser = AV.User.current();
      if (currentUser) {
        return await userProfile.save(null, { sessionToken: currentUser.getSessionToken() });
      } else {
        return await userProfile.save();
      }
    } catch (error) {
      console.error('保存用户资料失败:', error);
      if (error.code === 403) {
        console.log('UserProfile表权限不足，请检查LeanCloud控制台权限设置');
      } else if (error.code === 401) {
        console.log('用户未登录或session过期');
      }
      throw error;
    }
  },

  // 将等级数值转换为描述文字
  convertLevelToText(level, type) {
    if (!level) return '';
    
    const levelMap = {
      spice: {
        1: '不能吃辣',
        2: '微辣偏好',
        3: '中等辣度',
        4: '比较能吃辣',
        5: '非常能吃辣'
      },
      sweet: {
        1: '不喜欢甜食',
        2: '偶尔吃甜食',
        3: '适度喜欢甜食',
        4: '比较爱吃甜食',
        5: '非常爱吃甜食'
      },
      temperature: {
        1: '偏爱冷食',
        2: '偏爱凉食',
        3: '温食适宜',
        4: '偏爱热食',
        5: '非常爱烫食'
      }
    };
    
    return levelMap[type]?.[level] || '';
  },

  // 计算BMI分类
  getBMICategory(bmi) {
    if (bmi < 18.5) return '偏瘦';
    if (bmi < 24) return '正常';
    if (bmi < 28) return '超重';
    return '肥胖';
  }
};

/**
 * 饮食记录相关操作
 */
const MealRecordService = {
  // 保存饮食记录
  async saveMealRecord(user, imageFile, analysis = '', calories = 0) {
    try {
      const mealRecord = new AV.Object('MealRecord');
      mealRecord.set('user', user);
      mealRecord.set('image', imageFile);
      mealRecord.set('mealTime', new Date());
      mealRecord.set('analysis', analysis);
      mealRecord.set('calories', calories);
      
      // 使用当前用户身份进行保存
      const currentUser = AV.User.current();
      if (currentUser) {
        return await mealRecord.save(null, { sessionToken: currentUser.getSessionToken() });
      } else {
        return await mealRecord.save();
      }
    } catch (error) {
      console.error('保存饮食记录失败:', error);
      if (error.code === 403) {
        console.log('MealRecord表权限不足，请检查LeanCloud控制台权限设置');
      } else if (error.code === 401) {
        console.log('用户未登录或session过期');
      }
      throw error;
    }
  },

  // 获取用户饮食记录
  async getMealRecords(user, limit = 20) {
    try {
      const query = new AV.Query('MealRecord');
      query.equalTo('user', user);
      query.descending('createdAt');
      query.limit(limit);
      
      // 使用当前用户身份进行查询
      const currentUser = AV.User.current();
      if (currentUser) {
        return await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        return await query.find();
      }
    } catch (error) {
      console.error('获取饮食记录失败:', error);
      // 详细的错误处理
      if (error.code === 101) {
        console.log('MealRecord表不存在，将在首次创建数据时自动创建');
        return [];
      } else if (error.code === 403) {
        console.log('MealRecord表权限不足，请检查LeanCloud控制台权限设置');
        return [];
      } else if (error.code === 401) {
        console.log('用户未登录或session过期');
        return [];
      }
      return [];
    }
  },

  // 获取今日饮食记录
  async getTodayMealRecords(user) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const query = new AV.Query('MealRecord');
      query.equalTo('user', user);
      query.greaterThanOrEqualTo('mealTime', today);
      query.lessThan('mealTime', tomorrow);
      query.descending('mealTime');
      
      // 使用当前用户身份进行查询
      const currentUser = AV.User.current();
      if (currentUser) {
        return await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        return await query.find();
      }
    } catch (error) {
      console.error('获取今日饮食记录失败:', error);
      // 详细的错误处理
      if (error.code === 101) {
        console.log('MealRecord表不存在，将在首次创建数据时自动创建');
        return [];
      } else if (error.code === 403) {
        console.log('MealRecord表权限不足，请检查LeanCloud控制台权限设置');
        return [];
      } else if (error.code === 401) {
        console.log('用户未登录或session过期');
        return [];
      }
      return [];
    }
  },

  // 计算今日总卡路里
  async getTodayCalories(user) {
    try {
      const todayRecords = await this.getTodayMealRecords(user);
      return todayRecords.reduce((total, record) => {
        return total + (record.get('calories') || 0);
      }, 0);
    } catch (error) {
      console.error('计算今日卡路里失败:', error);
      return 0;
    }
  },

  // 删除饮食记录
  async deleteMealRecord(recordId) {
    try {
      const record = AV.Object.createWithoutData('MealRecord', recordId);
      return await record.destroy();
    } catch (error) {
      console.error('删除饮食记录失败:', error);
      throw error;
    }
  }
};

/**
 * 图片上传相关操作
 */
const FileService = {
  // 上传图片到LeanCloud
  async uploadImage(imagePath, fileName = 'meal_image.jpg') {
    try {
      const file = new AV.File(fileName, {
        blob: {
          uri: imagePath,
        },
      });
      
      return await file.save();
    } catch (error) {
      console.error('上传图片失败:', error);
      throw error;
    }
  },

  // 压缩图片（如果需要）
  async compressImage(imagePath, quality = 0.8) {
    return new Promise((resolve, reject) => {
      // 这里可以使用wx.compressImage API来压缩图片
      // 目前先返回原图片路径
      resolve(imagePath);
    });
  }
};

/**
 * 数据统计相关操作
 */
const StatisticsService = {
  // 获取用户饮食统计数据
  async getUserMealStatistics(user, days = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const query = new AV.Query('MealRecord');
      query.equalTo('user', user);
      query.greaterThanOrEqualTo('mealTime', startDate);
      query.lessThanOrEqualTo('mealTime', endDate);
      
      // 使用当前用户身份进行查询
      let records;
      const currentUser = AV.User.current();
      if (currentUser) {
        records = await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        records = await query.find();
      }
      
      const totalRecords = records.length;
      const totalCalories = records.reduce((sum, record) => sum + (record.get('calories') || 0), 0);
      const avgCaloriesPerDay = totalRecords > 0 ? Math.round(totalCalories / days) : 0;
      
      return {
        totalRecords,
        totalCalories,
        avgCaloriesPerDay,
        days
      };
    } catch (error) {
      console.error('获取用户饮食统计失败:', error);
      // 详细的错误处理
      if (error.code === 101) {
        console.log('MealRecord表不存在，返回默认统计数据');
      } else if (error.code === 403) {
        console.log('MealRecord表权限不足，返回默认统计数据');
      } else if (error.code === 401) {
        console.log('用户未登录或session过期，返回默认统计数据');
      }
      return {
        totalRecords: 0,
        totalCalories: 0,
        avgCaloriesPerDay: 0,
        days
      };
    }
  }
};

/**
 * 健康建议生成工具
 */
const HealthAdviceService = {
  // 根据用户资料生成健康建议
  generateHealthAdvice(userProfile, todayCalories, mealRecords) {
    const advice = [];
    
    if (!userProfile) {
      advice.push('建议完善个人资料，以获得更准确的健康建议。');
      return advice;
    }
    
    const bmi = userProfile.get('bmi');
    const age = userProfile.get('age');
    const gender = userProfile.get('gender');
    
    // BMI建议
    if (bmi < 18.5) {
      advice.push('您的BMI偏低，建议增加营养摄入，多吃富含蛋白质的食物。');
    } else if (bmi > 24) {
      advice.push('您的BMI偏高，建议控制热量摄入，增加运动量。');
    } else {
      advice.push('您的BMI在正常范围内，继续保持健康的饮食习惯。');
    }
    
    // 卡路里建议
    const recommendedCalories = this.calculateRecommendedCalories(age, gender, bmi);
    if (todayCalories > recommendedCalories * 1.2) {
      advice.push('今日热量摄入较高，建议适当控制。');
    } else if (todayCalories < recommendedCalories * 0.8) {
      advice.push('今日热量摄入较低，注意营养充足。');
    }
    
    // 饮食频率建议
    if (mealRecords.length < 2) {
      advice.push('建议规律进食，每日至少三餐。');
    }
    
    return advice;
  },
  
  // 计算推荐每日热量
  calculateRecommendedCalories(age, gender, bmi) {
    // 简单的热量计算公式，实际应用中可以更复杂
    let baseCalories = 1500;
    
    if (gender === '男') {
      baseCalories = 1800;
    }
    
    // 年龄调整
    if (age > 50) {
      baseCalories -= 200;
    } else if (age < 25) {
      baseCalories += 200;
    }
    
    // BMI调整
    if (bmi > 24) {
      baseCalories -= 300;
    } else if (bmi < 18.5) {
      baseCalories += 300;
    }
    
    return baseCalories;
  }
};

/**
 * 情绪分析Agent调用服务
 */
const EmotionAnalysisService = {
  // 调用情绪分析Agent
  async analyzeEmotionAndFood(userMessage, nutritionData = null, userProfile = null) {
    try {
      console.log('🧠 开始情绪分析服务...');
      
      // 检查情绪Agent配置
      if (!API_CONFIG.EMOTION_AGENT_BOT_ID) {
        console.warn('情绪分析Agent未配置，使用模拟响应');
        return await this.mockEmotionAnalysis(userMessage, nutritionData);
      }

      // 构建情绪分析请求数据
      const requestData = {
        user_message: userMessage,
        user_profile: userProfile ? {
          age: userProfile.get('age'),
          gender: userProfile.get('gender'),
          health_condition: userProfile.get('healthcondition')
        } : null,
        nutrition_data: nutritionData,
        request_type: 'emotion_food_analysis'
      };

      console.log('📤 发送情绪分析请求:', JSON.stringify(requestData, null, 2));

      return await this.callEmotionAgentAPI(JSON.stringify(requestData));
    } catch (error) {
      console.error('❌ 情绪分析失败:', error);
      // 降级到模拟分析
      return await this.mockEmotionAnalysis(userMessage, nutritionData);
    }
  },

  // 调用Coze情绪分析Agent API
  callEmotionAgentAPI(message) {
    return new Promise((resolve, reject) => {
      try {
        console.log('🚀 开始调用Coze情绪分析Agent...');
        
        const requestMessages = [
          {
            content: message,
            content_type: "text",
            role: "user",
            type: "question"
          }
        ];

        const requestData = {
          bot_id: API_CONFIG.EMOTION_AGENT_BOT_ID,
          user_id: `emotion_${Date.now()}`,
          stream: false,
          additional_messages: requestMessages
        };

        console.log('📤 发送给情绪分析Agent的请求');
        
        wx.request({
          url: API_CONFIG.BASE_URL,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
            'Accept': 'application/json'
          },
          data: requestData,
          timeout: API_CONFIG.TIMEOUT,
          success: (res) => {
            console.log('📨 情绪分析Agent响应状态:', res.statusCode);
            
            if (res.statusCode === 200) {
              try {
                const responseData = res.data;
                console.log('🔍 情绪分析响应数据:', JSON.stringify(responseData, null, 2));
                
                if (responseData.code === 0 && responseData.data) {
                  const messages = responseData.data.messages || [];
                  const assistantMessages = messages.filter(msg => msg.role === 'assistant');
                  
                  if (assistantMessages.length > 0) {
                    const lastMessage = assistantMessages[assistantMessages.length - 1];
                    console.log('🤖 情绪分析Agent回复内容:', lastMessage.content.substring(0, 200));
                    
                    // 尝试解析JSON响应
                    let analysisResult;
                    try {
                      analysisResult = JSON.parse(lastMessage.content);
                      console.log('✅ 成功解析情绪分析JSON结构');
                    } catch (parseError) {
                      console.warn('⚠️ 情绪分析返回的不是标准JSON，使用文本解析');
                      analysisResult = this.parseEmotionTextResponse(lastMessage.content);
                    }
                    
                    const validatedResult = this.validateEmotionResult(analysisResult);
                    resolve(validatedResult);
                  } else {
                    console.warn('⚠️ 没有情绪分析assistant消息');
                    reject(new Error('情绪分析Agent无响应消息'));
                  }
                } else {
                  console.error('❌ 情绪分析Agent调用失败:', responseData.msg);
                  reject(new Error(responseData.msg || `情绪分析调用失败，错误代码: ${responseData.code}`));
                }
              } catch (error) {
                console.error('❌ 解析情绪分析响应时出错:', error);
                reject(new Error('解析情绪分析响应失败: ' + error.message));
              }
            } else {
              console.error('❌ 情绪分析HTTP请求失败，状态码:', res.statusCode);
              reject(new Error(`情绪分析请求失败，HTTP状态码: ${res.statusCode}`));
            }
          },
          fail: (error) => {
            console.error('❌ 情绪分析网络请求失败:', error);
            reject(new Error('情绪分析网络请求失败: ' + error.errMsg));
          }
        });
      } catch (error) {
        console.error('❌ 构建情绪分析请求时出错:', error);
        reject(new Error('构建情绪分析请求失败: ' + error.message));
      }
    });
  },

  // 解析情绪分析文本响应
  parseEmotionTextResponse(textContent) {
    try {
      console.log('🔤 尝试从文本中解析情绪分析结果...');
      
      // 检测是否包含情绪相关关键词
      const emotionKeywords = ['情绪', '心情', '压力', '焦虑', '沮丧', '开心', '伤心', '愤怒'];
      const isEmotionRelated = emotionKeywords.some(keyword => textContent.includes(keyword));
      
      // 检测情绪状态
      let emotionState = 'normal';
      if (textContent.includes('压力') || textContent.includes('紧张')) {
        emotionState = 'stressed';
      } else if (textContent.includes('焦虑') || textContent.includes('担心')) {
        emotionState = 'anxious';
      } else if (textContent.includes('沮丧') || textContent.includes('难过') || textContent.includes('伤心')) {
        emotionState = 'sad';
      } else if (textContent.includes('开心') || textContent.includes('愉快')) {
        emotionState = 'happy';
      }

      return {
        type: 'emotion_analysis',
        is_emotion_related: isEmotionRelated,
        emotion_state: emotionState,
        care_message: textContent.substring(0, 200) + '...',
        emotion_suggestions: this.extractSuggestions(textContent),
        food_therapy: '根据您的情况，建议选择温和平补的食物',
        fallback_nutrition: null
      };
    } catch (error) {
      console.error('❌ 解析情绪分析文本响应失败:', error);
      return this.getDefaultEmotionAnalysis();
    }
  },

  // 提取建议内容
  extractSuggestions(textContent) {
    const suggestionKeywords = ['建议', '推荐', '可以尝试', '不妨', '建议您'];
    const lines = textContent.split(/[。！？\n]/);
    const suggestions = [];
    
    for (const line of lines) {
      if (suggestionKeywords.some(keyword => line.includes(keyword)) && line.length > 5 && line.length < 100) {
        suggestions.push(line.trim());
      }
    }
    
    return suggestions.length > 0 ? suggestions.slice(0, 3) : [
      '深呼吸几分钟，帮助放松身心',
      '选择温和的食物，避免过于刺激的口味',
      '适当运动有助于调节情绪'
    ];
  },

  // 验证情绪分析结果
  validateEmotionResult(result) {
    if (!result || typeof result !== 'object') {
      console.warn('⚠️ 情绪分析结果为空或格式错误，使用默认值');
      return this.getDefaultEmotionAnalysis();
    }

    return {
      type: result.type || 'emotion_analysis',
      is_emotion_related: typeof result.is_emotion_related === 'boolean' ? result.is_emotion_related : false,
      emotion_state: typeof result.emotion_state === 'string' ? result.emotion_state : 'normal',
      care_message: typeof result.care_message === 'string' ? result.care_message : '我理解您的感受，情绪波动是很正常的。',
      emotion_suggestions: Array.isArray(result.emotion_suggestions) ? result.emotion_suggestions : [
        '深呼吸几分钟，帮助放松身心',
        '选择温和的食物，避免过于刺激的口味'
      ],
      food_therapy: typeof result.food_therapy === 'string' ? result.food_therapy : '建议选择温和平补的食物',
      fallback_nutrition: result.fallback_nutrition || null
    };
  },

  // 获取默认情绪分析结果
  getDefaultEmotionAnalysis() {
    return {
      type: 'emotion_analysis',
      is_emotion_related: false,
      emotion_state: 'normal',
      care_message: '我理解您的感受，让我们一起分析一下您的饮食情况。',
      emotion_suggestions: [
        '保持规律的作息和饮食',
        '适当运动有助于调节心情',
        '如感到压力过大，建议寻求专业帮助'
      ],
      food_therapy: '建议选择营养均衡、温和的食物',
      fallback_nutrition: null
    };
  },

  // 模拟情绪分析
  async mockEmotionAnalysis(userMessage, nutritionData = null) {
    return new Promise((resolve) => {
      console.log('🎭 使用模拟情绪分析...');
      
      setTimeout(() => {
        // 简单的关键词检测来模拟情绪分析
        const emotionKeywords = ['压力', '难过', '焦虑', '沮丧', '烦躁', '不开心', '情绪', '心情不好'];
        const isEmotionRelated = emotionKeywords.some(keyword => userMessage.includes(keyword));
        
        if (isEmotionRelated) {
          // 情绪相关的回复
          resolve({
            type: 'emotion_analysis',
            is_emotion_related: true,
            emotion_state: 'stressed',
            care_message: '我理解您现在的感受。情绪确实会影响我们的饮食选择，这很正常。每个人都会有情绪低落的时候，重要的是学会温和地对待自己。',
            emotion_suggestions: [
              '尝试做几个深呼吸，让身体放松下来',
              '可以听听舒缓的音乐或做一些轻柔的伸展运动',
              '选择一些温和的食物，比如温粥、蒸蛋或新鲜水果',
              '如果情绪持续困扰，建议寻求专业的心理健康支持'
            ],
            food_therapy: '根据中医理论，情志不畅时适合食用平性温和的食物，如小米粥配红枣，或者银耳莲子汤，既能滋养身体，又有安神的作用。',
            fallback_nutrition: null
          });
        } else {
          // 非情绪相关，返回营养分析
          // 如果有传入的nutritionData，直接使用；否则使用默认分析
          let fallbackNutrition = nutritionData;
          
          if (!nutritionData) {
            // 创建与多模态agent格式匹配的默认数据
            fallbackNutrition = {
              health_score: 60,
              is_healthy: false,
              analysis: {
                nutrition_balance: '这顿饮食的营养搭配有待改善，蛋白质、蔬菜和碳水化合物的比例不够理想。',
                calorie_assessment: '热量摄入需要控制，建议选择低热量高营养的食物。',
                ingredient_quality: '食材质量中等，建议增加新鲜蔬菜和优质蛋白质的摄入。',
                portion_size: '分量适中，但营养密度有待提升。'
              },
              suggestions: [
                '增加绿叶蔬菜的摄入',
                '选择优质蛋白质如鱼类、豆制品',
                '控制油脂和盐分的摄入量'
              ],
              personalized_advice: '建议下一餐选择更均衡的食物搭配，包含蛋白质、碳水化合物、维生素和膳食纤维。',
              next_meal_recommendation: '推荐下餐选择蒸煮类食物，搭配新鲜蔬菜和适量主食。'
            };
          }
          
          resolve({
            type: 'emotion_analysis',
            is_emotion_related: false,
            emotion_state: 'normal',
            care_message: '了解了，看起来不是情绪方面的原因。让我为您分析一下这次饮食的营养情况。',
            emotion_suggestions: [],
            food_therapy: '',
            fallback_nutrition: fallbackNutrition
          });
        }
      }, 1200);
    });
  }
};

/**
 * 健康评估Agent调用服务
 */
const HealthEvaluationService = {
  // 调用健康评估Agent（支持多模态图片分析）
  async evaluateHealthyMeal(userProfile, mealRecord, imageFile) {
    try {
      // 检查配置
      if (!checkHealthAgentConfig()) {
        console.warn('健康评估Agent配置不完整，使用模拟响应');
        return await this.mockHealthEvaluation();
      }

      // 构建Agent输入数据 - 严格按照提供的JSON格式
      const inputData = {
        user_profile: {
          age: userProfile.get('age') || 25,
          gender: userProfile.get('gender') || '男',
          height: userProfile.get('height') || 170,
          weight: userProfile.get('weight') || 65,
          bmi: userProfile.get('bmi') || 22.5,
          health_condition: userProfile.get('healthcondition') || '体质正常',
          spice_preference: userProfile.get('spicefood') || '适中',
          sweet_preference: userProfile.get('sweetfood') || '适中',
          temperature_preference: userProfile.get('foodtemperature') || '温热',
          meat_vegetable_preference: userProfile.get('meatandvegetable') || '荤素均衡'
        },
        meal_info: {
          meal_time: (mealRecord.get('mealTime') || new Date()).toISOString().replace('T', ' ').substring(0, 19),
          image_description: '请分析这张饮食照片，识别其中包含的食材种类、烹饪方式、分量大小，并结合我的个人体质进行健康评估'
        },
        evaluation_request: '请基于我的个人资料分析这顿饮食是否健康，并给出打卡建议。'
      };

      console.log('🍎 发送给健康评估Agent的数据:', JSON.stringify(inputData, null, 2));

      // 尝试调用真实的 Coze Agent（带重试机制处理异步任务）
      try {
        // 🧪 先用超简单的测试检查Agent是否正常工作
        console.log('🧪 测试Agent是否能处理最简单的请求...');
        try {
          const ultraSimpleTest = await this.testAgentUltraSimple();
          console.log('✅ 超简单测试通过，Agent基本正常');
        } catch (ultraError) {
          console.warn('❌ 超简单测试失败，Agent配置可能有问题:', ultraError.message);
        }
        
        return await this.callHealthAgentAPIWithRetry(JSON.stringify(inputData), imageFile);
      } catch (apiError) {
        console.warn('🔄 Coze API 调用失败，自动降级到模拟分析:', apiError.message);
        
        // 如果是请求格式错误，记录详细信息用于调试
        if (apiError.message.includes('json') || apiError.message.includes('request')) {
          console.error('📝 API 格式错误详情:', {
            错误信息: apiError.message,
            输入数据长度: JSON.stringify(inputData).length,
            是否有图片: !!(imageFile && imageFile.get && imageFile.get('url')),
            图片URL: imageFile && imageFile.get ? imageFile.get('url') : 'none'
          });
        }
        
        // 降级到模拟分析
        return await this.mockHealthEvaluation(inputData);
      }
    } catch (error) {
      console.error('❌ 健康评估整体失败:', error);
      // 失败时返回模拟评估结果，确保用户体验
      return await this.mockHealthEvaluation();
    }
  },

  // 调用Coze健康评估Agent API（支持多模态）
  callHealthAgentAPI(message, imageFile = null) {
    return new Promise((resolve, reject) => {
      try {
        console.log('🚀 开始调用Coze健康评估Agent...');
        
        // 构建符合 Coze API v3 规范的消息
        
        // 回到最基础的格式，严格按照curl示例
        let messageContent;
        
        if (imageFile && imageFile.get && imageFile.get('url')) {
          const imageUrl = imageFile.get('url');
          console.log('📷 准备图片分析请求');
          console.log('🔗 图片URL:', imageUrl);
          
          // 使用简单的文本格式，在内容中包含图片信息
          messageContent = `${message}\n\n[图片分析]: ${imageUrl}`;
          console.log('📝 使用文本+图片URL格式');
        } else {
          // 纯文本模式
          messageContent = message;
          console.log('📝 使用纯文本格式');
        }

        // 严格按照curl示例的格式 
        const requestMessages = [
          {
            content: messageContent,
            content_type: "text",
            role: "user",
            type: "question"
          }
        ];

        // 直接执行API请求
        this.executeAPIRequest(requestMessages, resolve, reject);
      } catch (error) {
        console.error('❌ 构建请求时出错:', error);
        reject(new Error('构建API请求失败: ' + error.message));
      }
    });
  },

  // 执行API请求的核心方法
  executeAPIRequest(additional_messages, resolve, reject) {
    // 使用简单的用户ID，类似curl示例
    const userId = `${Date.now()}`;
    
    // 严格按照curl示例的请求格式
        const requestData = {
          bot_id: API_CONFIG.HEALTH_AGENT_BOT_ID,
      user_id: userId,
          stream: false,
      additional_messages: additional_messages
        };

        console.log('📤 发送给Coze Agent的请求数据:', {
          bot_id: requestData.bot_id,
          user_id: requestData.user_id,
          content_type: requestData.additional_messages[0].content_type,
      messages_count: requestData.additional_messages.length,
      message_length: JSON.stringify(requestData.additional_messages).length
        });

        // 添加请求体验证
        try {
          JSON.stringify(requestData);
          console.log('✅ 请求体 JSON 格式验证通过');
        } catch (jsonError) {
          console.error('❌ 请求体 JSON 格式错误:', jsonError);
      reject(new Error('请求数据格式错误'));
      return;
        }

        // 为了调试，我们先记录完整的请求数据
        console.log('🔍 完整请求数据:', JSON.stringify(requestData, null, 2));
        
        wx.request({
          url: API_CONFIG.BASE_URL,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
            'Accept': 'application/json'
          },
          data: requestData,
          timeout: API_CONFIG.TIMEOUT,
          success: (res) => {
            console.log('📨 Coze Agent HTTP响应状态:', res.statusCode);
            
            if (res.statusCode === 200) {
              try {
                const responseData = res.data;
                console.log('📄 Agent响应数据结构:', {
                  code: responseData.code,
                  msg: responseData.msg,
                  has_data: !!responseData.data,
                  messages_count: responseData.data?.messages?.length || 0
                });
            
            // 详细调试响应结构
            console.log('🔍 完整响应数据:');
            console.log(JSON.stringify(responseData, null, 2));
            
            // 如果有消息，记录每条消息的原始内容
            if (responseData.data && responseData.data.messages) {
              console.log('📝 原始消息内容详情:');
              responseData.data.messages.forEach((msg, index) => {
                console.log(`消息${index + 1} (${msg.role}):`, msg.content);
              });
            }
                
                if (responseData.code === 0 && responseData.data) {
              // 检查是否为异步处理状态
              if (responseData.data.status === 'in_progress') {
                console.log('🔄 Agent正在异步处理，状态:', responseData.data.status);
                console.log('📝 对话ID:', responseData.data.conversation_id);
                
                // 抛出特殊错误，包含conversation_id，让重试机制处理
                const error = new Error('AGENT_IN_PROGRESS');
                error.conversationId = responseData.data.conversation_id;
                reject(error);
                return;
              }
              
                  const messages = responseData.data.messages || [];
              console.log('📨 所有消息详情:', messages.map(msg => ({
                role: msg.role,
                content_length: msg.content?.length || 0,
                content_preview: msg.content?.substring(0, 100) || 'none'
              })));
              
                  const assistantMessages = messages.filter(msg => msg.role === 'assistant');
                  
                  if (assistantMessages.length > 0) {
                    const lastMessage = assistantMessages[assistantMessages.length - 1];
                    console.log('🤖 Agent最后回复内容（前200字符）:', lastMessage.content.substring(0, 200));
                    
                    // 尝试解析JSON响应
                    let evaluationResult;
                    try {
                      // 先尝试直接解析
                      evaluationResult = JSON.parse(lastMessage.content);
                      console.log('✅ 成功解析Agent返回的JSON结构');
                    } catch (parseError) {
                      console.warn('⚠️ Agent返回的不是标准JSON，尝试文本解析...');
                      evaluationResult = this.parseTextResponse(lastMessage.content);
                    }
                    
                    // 验证返回结果的完整性
                    const validatedResult = this.validateEvaluationResult(evaluationResult);
                    console.log('📊 验证后的评估结果:', {
                      health_score: validatedResult.health_score,
                      is_healthy: validatedResult.is_healthy,
                      can_check_in: validatedResult.can_check_in,
                      has_analysis: !!validatedResult.analysis,
                      suggestions_count: validatedResult.suggestions?.length || 0
                    });
                    
                    resolve(validatedResult);
                  } else {
                // 如果没有assistant消息，检查是否有其他角色的消息或者是异步响应
                console.warn('⚠️ 没有assistant消息，检查其他消息类型...');
                
                if (messages.length > 0) {
                  // 尝试处理其他角色的消息
                  const lastMessage = messages[messages.length - 1];
                  console.log('📝 使用最后一条消息:', {
                    role: lastMessage.role,
                    content_length: lastMessage.content?.length || 0
                  });
                  
                  if (lastMessage.content) {
                    let evaluationResult;
                    try {
                      evaluationResult = JSON.parse(lastMessage.content);
                      console.log('✅ 从非assistant消息解析JSON成功');
                    } catch (parseError) {
                      evaluationResult = this.parseTextResponse(lastMessage.content);
                      console.log('📝 从非assistant消息解析文本');
                    }
                    
                    const validatedResult = this.validateEvaluationResult(evaluationResult);
                    resolve(validatedResult);
                  } else {
                    console.error('❌ 消息内容为空，可能是异步处理中...');
                    // 对于异步响应，返回默认结果并提示用户稍后查看
                    const defaultResult = this.getDefaultEvaluation();
                    defaultResult.analysis = {
                      nutrition_balance: "AI正在分析中，请稍后刷新查看详细结果",
                      calorie_assessment: "热量评估处理中，请稍后查看",
                      ingredient_quality: "食材分析中，请稍后查看详细结果",
                      portion_size: "分量评估中，请稍后查看结果"
                    };
                    defaultResult.personalized_advice = "AI分析处理中，请稍后刷新获取个性化建议";
                    resolve(defaultResult);
                  }
                } else {
                  // 对于空消息响应，抛出特殊错误，让重试机制处理
                  console.warn('⚠️ Agent返回空消息，可能正在处理复杂分析任务');
                  reject(new Error('AGENT_PROCESSING')); // 特殊错误标识
                }
                  }
                } else {
                  console.error('❌ Agent调用失败:', responseData.msg || responseData.code);
                  reject(new Error(responseData.msg || `Agent调用失败，错误代码: ${responseData.code}`));
                }
              } catch (error) {
                console.error('❌ 解析Agent响应时出错:', error);
                reject(new Error('解析Agent响应失败: ' + error.message));
              }
            } else if (res.statusCode === 401) {
              console.error('❌ API认证失败，请检查API_KEY是否正确');
              reject(new Error('API认证失败，请检查API密钥配置'));
            } else if (res.statusCode === 404) {
              console.error('❌ Bot ID不存在，请检查HEALTH_AGENT_BOT_ID');
              reject(new Error('健康评估Bot不存在，请检查Bot ID配置'));
            } else {
              console.error('❌ HTTP请求失败，状态码:', res.statusCode);
              reject(new Error(`请求失败，HTTP状态码: ${res.statusCode}`));
            }
          },
          fail: (error) => {
            console.error('❌ 网络请求失败:', error);
            if (error.errMsg.includes('timeout')) {
              reject(new Error('请求超时，AI分析时间较长，请稍后重试'));
            } else if (error.errMsg.includes('network')) {
              reject(new Error('网络连接失败，请检查网络状态'));
            } else {
              reject(new Error('网络请求失败: ' + error.errMsg));
            }
          }
        });
  },

  // 超简单测试（检查Agent基本响应能力）
  async testAgentUltraSimple() {
    console.log('🧪 发送超简单测试请求到Agent...');
    
    // 最简单的请求，没有复杂JSON结构
    const simpleMessage = "你好，请回复一个简单的健康评估JSON格式的测试数据。";
    
    return new Promise((resolve, reject) => {
      const requestData = {
        bot_id: API_CONFIG.HEALTH_AGENT_BOT_ID,
        user_id: `test_${Date.now()}`,
        stream: false,
        additional_messages: [{
          content: simpleMessage,
          content_type: "text",
          role: "user",
          type: "question"
        }]
      };

      console.log('📤 发送超简单测试请求');
      
      wx.request({
        url: API_CONFIG.BASE_URL,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_CONFIG.API_KEY}`
        },
        data: requestData,
        timeout: 15000, // 较短超时
        success: (res) => {
          console.log('📨 超简单测试响应:', res.statusCode);
          
          if (res.statusCode === 200) {
            const responseData = res.data;
            console.log('🔍 超简单测试结果:', {
              code: responseData.code,
              status: responseData.data?.status,
              has_messages: !!(responseData.data?.messages?.length > 0)
            });
            
            if (responseData.code === 0) {
              if (responseData.data?.status === 'in_progress') {
                reject(new Error('Agent处理超简单请求也需要异步处理，可能配置过于复杂'));
              } else if (responseData.data?.messages?.length > 0) {
                resolve('Agent能正常响应简单请求');
              } else {
                reject(new Error('Agent接受请求但无响应消息'));
              }
            } else {
              reject(new Error(`Agent返回错误: ${responseData.msg}`));
            }
          } else {
            reject(new Error(`HTTP错误: ${res.statusCode}`));
          }
        },
        fail: (error) => {
          console.error('❌ 超简单测试网络失败:', error);
          reject(new Error(`网络错误: ${error.errMsg}`));
        }
      });
    });
  },

  // 测试Agent基本功能（发送简单请求验证Agent是否正常工作）
  async testAgentBasicFunction() {
    const testMessage = {
      "user_profile": {
        "age": 25,
        "gender": "男",
        "height": 170,
        "weight": 65,
        "bmi": 22.5,
        "health_condition": "健康",
        "spice_preference": "适中",
        "sweet_preference": "适中",
        "temperature_preference": "温热",
        "meat_vegetable_preference": "荤素均衡"
      },
      "meal_info": {
        "meal_time": "2025-01-25 12:00:00",
        "image_description": "测试：一碗米饭、一份青菜、一块鸡肉"
      },
      "evaluation_request": "这是一个简单的测试请求，请给出健康评估。"
    };

    console.log('🧪 发送Agent基本功能测试请求');
    return await this.callHealthAgentAPI(JSON.stringify(testMessage), null);
  },

  // 带重试机制的Agent API调用（处理复杂异步分析任务）
  async callHealthAgentAPIWithRetry(message, imageFile = null, maxRetries = 5) {
    let lastError = null;
    let lastResult = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 第${attempt}次尝试调用Health Agent API...`);
        
        const result = await this.callHealthAgentAPI(message, imageFile);
        lastResult = result;
        
        // 详细记录每次尝试的结果
        console.log(`📊 第${attempt}次尝试结果:`, {
          has_result: !!result,
          has_analysis: !!(result && result.analysis),
          nutrition_balance_preview: result?.analysis?.nutrition_balance?.substring(0, 50),
          health_score: result?.health_score,
          is_processing: result?.analysis?.nutrition_balance?.includes('正在') || result?.analysis?.nutrition_balance?.includes('🧠')
        });
        
        // 检查是否获得了真正的AI分析结果（不是我们构造的处理中状态）
        if (result && result.analysis && result.analysis.nutrition_balance) {
          const isProcessingState = result.analysis.nutrition_balance.includes('🧠') || 
                                  result.analysis.nutrition_balance.includes('正在') ||
                                  result.analysis.nutrition_balance.includes('AI正在');
          
          if (!isProcessingState) {
            console.log('✅ 成功获取到AI真实分析结果');
            return result;
          }
        }
        
        // 如果不是最后一次尝试，等待后重试
        if (attempt < maxRetries) {
          // 使用更长的等待时间，适应复杂AI分析任务
          const waitTime = Math.min(attempt * 5000, 20000); // 5秒、10秒、15秒、20秒、20秒
          console.log(`⏳ 第${attempt}次获得处理中状态，${waitTime/1000}秒后进行第${attempt + 1}次尝试...`);
          await this.delay(waitTime);
          continue;
        }
        
        // 最后一次尝试，如果仍是处理中状态，返回带有提示的结果
        console.log('📝 达到最大重试次数，Agent可能需要更长处理时间');
        if (lastResult) {
          // 修改处理中状态的提示，让用户知道可以手动刷新
          lastResult.analysis = {
            ...lastResult.analysis,
            nutrition_balance: "🤖 AI中医营养师分析耗时较长，建议您手动刷新页面查看最新分析结果",
            calorie_assessment: "⏰ 复杂的个性化分析需要更多时间，请稍后手动刷新", 
            ingredient_quality: "🔄 图像识别和中医体质分析正在进行中，请手动刷新查看",
            portion_size: "📱 建议手动刷新页面获取最新的分析结果"
          };
          lastResult.personalized_advice = "🔄 AI分析时间超出预期，请手动刷新页面查看完整的中医营养分析结果";
        }
        return lastResult;
        
      } catch (error) {
        console.warn(`❌ 第${attempt}次调用失败:`, error.message);
        lastError = error;
        
        // 特殊处理Agent正在异步处理的情况
        if (error.message === 'AGENT_IN_PROGRESS') {
          console.log(`🔄 Agent正在异步处理分析任务，对话ID: ${error.conversationId}`);
          
          if (attempt < maxRetries) {
            // 对于异步处理，使用更长的等待时间，然后查询对话结果
            const waitTime = Math.min(attempt * 10000, 45000); // 10秒、20秒、30秒、45秒、45秒
            console.log(`⏳ 等待Agent完成异步分析，${waitTime/1000}秒后查询结果...`);
            await this.delay(waitTime);
            
            // 使用对话ID查询结果，而不是重新发送请求
            try {
              const conversationResult = await this.queryConversationResult(error.conversationId);
              console.log('✅ 成功查询到对话分析结果');
              return conversationResult;
            } catch (queryError) {
              console.warn(`第${attempt}次查询对话结果失败:`, queryError.message);
              // 如果查询失败，继续重试
              continue;
            }
          } else {
            // 最后一次尝试时，返回用户友好的处理中状态
            console.log('📝 Agent异步分析耗时超出预期，返回处理中提示');
            const processingResult = this.getDefaultEvaluation();
            processingResult.analysis = {
              nutrition_balance: "🤖 AI中医营养师正在进行深度异步分析，建议您手动刷新页面查看最新结果",
              calorie_assessment: "⏰ 个性化热量分析正在后台处理，请稍后手动刷新页面", 
              ingredient_quality: "🔍 食材识别和中医体质分析正在异步进行中，请手动刷新查看",
              portion_size: "📱 分量评估和体质适配分析中，建议手动刷新页面获取结果"
            };
            processingResult.personalized_advice = `🔄 AI异步分析时间超出预期，请手动刷新页面查看结果。对话ID: ${error.conversationId}`;
            processingResult.suggestions = [
              "建议手动刷新页面获取最新分析结果", 
              "复杂的中医体质异步分析需要更多处理时间"
            ];
            processingResult.health_score = 75;
            processingResult.can_check_in = true;
            // 保存conversation_id供后续查询使用
            processingResult.conversation_id = error.conversationId;
            return processingResult;
          }
        }
        
        // 处理旧的AGENT_PROCESSING错误（兼容）
        if (error.message === 'AGENT_PROCESSING') {
          console.log(`🤖 Agent正在处理复杂分析任务...`);
          
          if (attempt < maxRetries) {
            const waitTime = Math.min(attempt * 8000, 30000);
            console.log(`⏳ Agent正在进行复杂分析，${waitTime/1000}秒后进行第${attempt + 1}次尝试...`);
            await this.delay(waitTime);
            continue;
          } else {
            const processingResult = this.getDefaultEvaluation();
            processingResult.analysis = {
              nutrition_balance: "🤖 AI中医营养师正在进行深度分析，建议您手动刷新页面查看最新结果",
              calorie_assessment: "⏰ 个性化热量分析耗时较长，请稍后手动刷新页面", 
              ingredient_quality: "🔍 食材识别和中医体质分析正在进行中，请手动刷新查看",
              portion_size: "📱 分量评估和体质适配分析中，建议手动刷新页面"
            };
            processingResult.personalized_advice = "🔄 AI分析时间超出预期，请手动刷新页面查看完整的中医营养分析结果";
            processingResult.suggestions = [
              "建议手动刷新页面获取最新分析结果",
              "复杂的中医体质分析需要更多处理时间"
            ];
            processingResult.health_score = 75;
            processingResult.can_check_in = true;
            return processingResult;
          }
        }
        
        // 处理其他类型的错误
        if (attempt === maxRetries) {
          throw lastError;
        }
        
        // 普通错误使用较短的重试间隔
        const waitTime = attempt * 3000;
        console.log(`⏳ ${waitTime/1000}秒后进行第${attempt + 1}次尝试...`);
        await this.delay(waitTime);
      }
    }
    
    // 如果所有尝试都失败，抛出最后一个错误
    throw lastError || new Error('Health Agent API调用失败');
  },

  // 延迟工具函数
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // 验证图片URL是否可访问
  async validateImageUrl(imageUrl) {
    return new Promise((resolve, reject) => {
      console.log('🔍 验证图片URL可访问性:', imageUrl);
      
      wx.request({
        url: imageUrl,
        method: 'HEAD',
        timeout: 10000,
        success: (res) => {
          console.log('📷 图片URL验证结果:', {
            statusCode: res.statusCode,
            contentType: res.header['content-type'] || res.header['Content-Type'],
            contentLength: res.header['content-length'] || res.header['Content-Length']
          });
          
          if (res.statusCode === 200) {
            const contentType = res.header['content-type'] || res.header['Content-Type'] || '';
            if (contentType.startsWith('image/')) {
              console.log('✅ 图片URL验证通过');
              resolve();
            } else {
              console.warn('⚠️ URL内容不是图片格式:', contentType);
              reject(new Error('URL内容不是图片格式'));
            }
          } else {
            console.error('❌ 图片URL无法访问，状态码:', res.statusCode);
            reject(new Error(`图片URL无法访问，状态码: ${res.statusCode}`));
          }
        },
        fail: (error) => {
          console.error('❌ 图片URL验证失败:', error);
          reject(new Error(`图片URL验证失败: ${error.errMsg}`));
        }
      });
    });
  },

  // 查询对话结果（异步任务专用）
  async queryConversationResult(conversationId) {
    try {
      console.log('🔍 查询对话异步处理结果，conversation_id:', conversationId);
      
      // 使用Coze的对话查询API
      const queryUrl = `${API_CONFIG.BASE_URL.replace('/v3/chat', '')}/v1/conversation/message/list`;
      
      return new Promise((resolve, reject) => {
        wx.request({
          url: queryUrl,
          method: 'GET',
          header: {
            'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
            'Accept': 'application/json'
          },
          data: {
            conversation_id: conversationId,
            order: 'desc',
            limit: 10
          },
          timeout: API_CONFIG.TIMEOUT,
          success: (res) => {
            console.log('📨 对话查询响应状态:', res.statusCode);
            
            if (res.statusCode === 200) {
              try {
                const responseData = res.data;
                console.log('🔍 对话查询结果:', JSON.stringify(responseData, null, 2));
                
                if (responseData.code === 0 && responseData.data) {
                  const messages = responseData.data || [];
                  const assistantMessages = messages.filter(msg => msg.role === 'assistant' && msg.content);
                  
                  if (assistantMessages.length > 0) {
                    const latestMessage = assistantMessages[0]; // 最新的assistant消息
                    console.log('🎯 获取到对话中的Agent分析结果');
                    console.log('📄 结果内容预览:', latestMessage.content.substring(0, 200));
                    
                    // 尝试解析结果
                    let evaluationResult;
                    try {
                      evaluationResult = JSON.parse(latestMessage.content);
                      console.log('✅ 成功解析对话中的JSON结果');
                    } catch (parseError) {
                      console.warn('⚠️ 对话结果不是JSON格式，尝试文本解析');
                      evaluationResult = this.parseTextResponse(latestMessage.content);
                    }
                    
                    const validatedResult = this.validateEvaluationResult(evaluationResult);
                    resolve(validatedResult);
                  } else {
                    console.warn('⚠️ 对话中仍无assistant消息，任务可能还在处理');
                    reject(new Error('对话分析任务仍在处理中'));
                  }
                } else {
                  reject(new Error(responseData.msg || '对话查询失败'));
                }
              } catch (error) {
                reject(new Error('解析对话查询结果失败: ' + error.message));
              }
            } else {
              reject(new Error(`对话查询请求失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (error) => {
            console.error('❌ 对话查询请求失败:', error);
            reject(new Error('对话查询网络失败: ' + error.errMsg));
          }
        });
      });
    } catch (error) {
      console.error('❌ 查询对话结果失败:', error);
      throw error;
    }
  },

  // 手动查询Agent分析结果（用于获取之前提交的分析任务结果）
  async queryHealthAnalysisResult(conversationId) {
    try {
      console.log('🔍 查询Agent分析结果，会话ID:', conversationId);
      
      const requestData = {
        bot_id: API_CONFIG.HEALTH_AGENT_BOT_ID,
        user_id: conversationId,
        stream: false,
        auto_save_history: true,
        additional_messages: [{
          role: "user",
          content: "请提供我刚才提交的饮食分析结果",
          content_type: "text",
          type: "question"
        }]
      };

      return new Promise((resolve, reject) => {
        wx.request({
          url: API_CONFIG.BASE_URL,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
            'Accept': 'application/json'
          },
          data: requestData,
          timeout: API_CONFIG.TIMEOUT,
          success: (res) => {
            console.log('📨 查询响应状态:', res.statusCode);
            
            if (res.statusCode === 200) {
              try {
                const responseData = res.data;
                console.log('🔍 查询结果:', JSON.stringify(responseData, null, 2));
                
                if (responseData.code === 0 && responseData.data) {
                  const messages = responseData.data.messages || [];
                  const assistantMessages = messages.filter(msg => msg.role === 'assistant');
                  
                  if (assistantMessages.length > 0) {
                    const lastMessage = assistantMessages[assistantMessages.length - 1];
                    console.log('🎯 获取到Agent历史分析结果');
                    
                    // 尝试解析结果
                    let evaluationResult;
                    try {
                      evaluationResult = JSON.parse(lastMessage.content);
                    } catch (parseError) {
                      evaluationResult = this.parseTextResponse(lastMessage.content);
                    }
                    
                    const validatedResult = this.validateEvaluationResult(evaluationResult);
                    resolve(validatedResult);
                  } else {
                    console.warn('⚠️ 查询时仍无assistant消息');
                    reject(new Error('分析任务可能仍在处理中'));
                  }
                } else {
                  reject(new Error(responseData.msg || '查询失败'));
                }
              } catch (error) {
                reject(new Error('解析查询结果失败: ' + error.message));
              }
            } else {
              reject(new Error(`查询请求失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (error) => {
            console.error('❌ 查询请求失败:', error);
            reject(new Error('网络查询失败: ' + error.errMsg));
          }
        });
      });
    } catch (error) {
      console.error('❌ 查询分析结果失败:', error);
      throw error;
    }
  },

  // 验证评估结果的完整性
  validateEvaluationResult(result) {
    if (!result || typeof result !== 'object') {
      console.warn('⚠️ 评估结果为空或格式错误，使用默认值');
      return this.getDefaultEvaluation();
    }

    // 确保所有必需字段存在并有正确的类型
    const validatedResult = {
      health_score: this.validateNumber(result.health_score, 70, 0, 100),
      is_healthy: this.validateBoolean(result.is_healthy, true),
      can_check_in: this.validateBoolean(result.can_check_in, true),
      analysis: {
        nutrition_balance: this.validateString(result.analysis?.nutrition_balance, '正在分析营养均衡度...'),
        calorie_assessment: this.validateString(result.analysis?.calorie_assessment, '正在评估热量摄入...'),
        ingredient_quality: this.validateString(result.analysis?.ingredient_quality, '正在分析食材质量...'),
        portion_size: this.validateString(result.analysis?.portion_size, '正在评估分量大小...')
      },
      suggestions: Array.isArray(result.suggestions) ? result.suggestions.filter(s => typeof s === 'string' && s.trim()) : ['建议保持营养均衡', '注意适量运动'],
      personalized_advice: this.validateString(result.personalized_advice, '正在为您生成个性化建议...'),
      next_meal_recommendation: this.validateString(result.next_meal_recommendation, '下一餐建议选择营养均衡的食物')
    };

    console.log('🔍 字段验证结果:', {
      health_score_valid: validatedResult.health_score !== 70,
      analysis_complete: Object.values(validatedResult.analysis).every(v => v && !v.includes('正在分析')),
      suggestions_count: validatedResult.suggestions.length,
      has_personalized_advice: !validatedResult.personalized_advice.includes('正在为您生成')
    });

    return validatedResult;
  },

  // 工具方法：验证数字
  validateNumber(value, defaultValue, min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER) {
    const num = Number(value);
    return (isNaN(num) || num < min || num > max) ? defaultValue : num;
  },

  // 工具方法：验证布尔值
  validateBoolean(value, defaultValue) {
    return typeof value === 'boolean' ? value : defaultValue;
  },

  // 工具方法：验证字符串
  validateString(value, defaultValue) {
    return (typeof value === 'string' && value.trim()) ? value.trim() : defaultValue;
  },

  // 解析文本响应（如果Agent没有返回标准JSON）
  parseTextResponse(textContent) {
    try {
      console.log('🔤 尝试从文本中解析评估结果...');
      
      // 方法1: 尝试提取完整的JSON对象
      const jsonMatch = textContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          console.log('✅ 从文本中成功提取JSON对象');
          return parsed;
        } catch (jsonError) {
          console.warn('⚠️ 提取的JSON格式有误:', jsonError.message);
        }
      }

      // 方法2: 尝试提取健康分数等关键信息
      const healthScoreMatch = textContent.match(/health_score[\":\s]*(\d+)/i);
      const isHealthyMatch = textContent.match(/is_healthy[\":\s]*(true|false)/i);
      const canCheckInMatch = textContent.match(/can_check_in[\":\s]*(true|false)/i);
      
      let extractedScore = healthScoreMatch ? parseInt(healthScoreMatch[1]) : null;
      let extractedHealthy = isHealthyMatch ? isHealthyMatch[1] === 'true' : null;
      let extractedCanCheckIn = canCheckInMatch ? canCheckInMatch[1] === 'true' : null;

      // 方法3: 基于文本内容推断健康程度
      if (extractedScore === null) {
        if (textContent.includes('健康') || textContent.includes('营养均衡') || textContent.includes('良好')) {
          extractedScore = 80;
        } else if (textContent.includes('不健康') || textContent.includes('不均衡') || textContent.includes('问题')) {
          extractedScore = 50;
        } else {
          extractedScore = 70;
        }
      }

      console.log('🧠 从文本推断的健康信息:', {
        score: extractedScore,
        healthy: extractedHealthy,
        canCheckIn: extractedCanCheckIn,
        textLength: textContent.length
      });
      
      // 构建解析结果
      return {
        health_score: extractedScore || 70,
        is_healthy: extractedHealthy !== null ? extractedHealthy : extractedScore >= 60,
        can_check_in: extractedCanCheckIn !== null ? extractedCanCheckIn : extractedScore >= 60,
        analysis: {
          nutrition_balance: "基于文本分析的营养均衡评估",
          calorie_assessment: "基于文本分析的热量评估", 
          ingredient_quality: "基于文本分析的食材质量评估",
          portion_size: "基于文本分析的分量评估"
        },
        suggestions: this.extractSuggestions(textContent),
        personalized_advice: textContent.length > 50 ? textContent.substring(0, 200) + "..." : "正在为您生成个性化建议...",
        next_meal_recommendation: "下一餐建议选择营养均衡的食物"
      };
    } catch (error) {
      console.error('❌ 解析文本响应失败:', error);
      return this.getDefaultEvaluation();
    }
  },

  // 从文本中提取建议
  extractSuggestions(textContent) {
    try {
      const suggestions = [];
      
      // 查找常见的建议关键词
      const suggestionKeywords = ['建议', '推荐', '应该', '可以', '注意', '避免', '增加', '减少'];
      const lines = textContent.split(/[。！？\n]/);
      
      for (const line of lines) {
        if (suggestionKeywords.some(keyword => line.includes(keyword)) && line.length > 5 && line.length < 100) {
          suggestions.push(line.trim());
        }
      }
      
      // 如果没有找到建议，返回默认建议
      if (suggestions.length === 0) {
        return ['建议保持营养均衡', '注意适量运动'];
      }
      
      return suggestions.slice(0, 3); // 最多返回3条建议
    } catch (error) {
      console.error('提取建议失败:', error);
      return ['建议保持营养均衡', '注意适量运动'];
    }
  },

  // 获取默认评估结果
  getDefaultEvaluation() {
    return {
      health_score: 70,
      is_healthy: true,
      can_check_in: true,
      analysis: {
        nutrition_balance: "营养分析中，请稍后查看详细结果",
        calorie_assessment: "热量评估中，请稍后查看详细结果",
        ingredient_quality: "食材质量分析中，请稍后查看详细结果",
        portion_size: "分量评估中，请稍后查看详细结果"
      },
      suggestions: [
        "建议保持规律饮食",
        "注意营养搭配"
      ],
      personalized_advice: "正在为您生成个性化建议...",
      next_meal_recommendation: "下一餐建议选择营养均衡的食物"
    };
  },

  // 模拟健康评估响应（中医营养学风格）
  async mockHealthEvaluation(inputData = {}) {
    return new Promise((resolve) => {
      console.log('🎭 使用模拟中医营养分析...');
      
      setTimeout(() => {
        const userProfile = inputData?.user_profile || {};
        const age = userProfile.age || 25;
        const healthCondition = userProfile.health_condition || '体质正常';
        const spicePreference = userProfile.spice_preference || '适中';
        
        const mockResponses = [
          {
            health_score: 85,
            is_healthy: true,
            can_check_in: true,
            analysis: {
              nutrition_balance: `营养搭配较为均衡，蛋白质、碳水化合物、维生素搭配合理。从中医角度看，食材性味平和，温热性食物与寒凉食材搭配得当，符合"药食同源"的理念。`,
              calorie_assessment: `热量摄入适中，约480-580大卡，符合您年龄${age}岁的基础代谢需求。从中医角度，食量适中有助于保养脾胃。`,
              ingredient_quality: `食材新鲜，烹调方式健康，多采用蒸、煮等"性平"烹饪法，保留了食物的天然营养与药性，避免了燥热之害。`,
              portion_size: `分量适宜，遵循"七分饱"的养生原则，不会增加脾胃负担，有利于气血生化。`
            },
            suggestions: [
              "建议增加绿叶蔬菜如菠菜、芹菜等，性味甘凉，有助清热解毒、养血滋阴",
              "可适当添加温性调料如生姜、陈皮，有助温中散寒、理气健脾"
            ],
            personalized_advice: `根据您"${healthCondition}"的体质特点，建议多食用性温的食物如红枣、桂圆、山药等健脾益气之品，少食寒凉生冷，以养护脾胃元气。`,
            next_meal_recommendation: `下一餐建议选择温补脾胃的食材，如小米山药粥配蒸蛋，既能健脾胃又能补益气血，适合您的体质调养。`
          },
          {
            health_score: 72,
            is_healthy: true,
            can_check_in: true,
            analysis: {
              nutrition_balance: `营养基本均衡，但蛋白质摄入略显不足。从中医食疗角度，缺少补血养阴的食材，建议增加黑色食物以入肾。`,
              calorie_assessment: `热量适中偏低，约420-480大卡。中医认为"胃以喜为补"，适量进食有助脾胃运化。`,
              ingredient_quality: `食材质量良好，但烹调略显单一。建议运用"五味调和"原则，增加食物的层次感。`,
              portion_size: `分量合理，符合"食饮有节"的养生要求，有利于消化吸收。`
            },
            suggestions: [
              "建议增加黑豆、黑芝麻等黑色食物，中医认为'黑色入肾'，有助补肾益精",
              `考虑您喜欢"${spicePreference}"口味，可适量使用花椒、肉桂等温性香料，既调味又温中`
            ],
            personalized_advice: `您的饮食习惯基本健康，建议根据季节变化调整食物搭配。春季可多食绿色蔬菜疏肝理气，夏季选择清热食材，秋冬则重温润养阴。`,
            next_meal_recommendation: `下餐建议搭配一些养血的食材，如当归炖汤、红枣银耳羹等，既美味又符合食疗养生之道。`
          },
          {
            health_score: 58,
            is_healthy: false,
            can_check_in: false,
            analysis: {
              nutrition_balance: `营养搭配失衡，碳水化合物过多，蔬菜不足。从中医角度，过食甘腻易生痰湿，不利脾胃运化。`,
              calorie_assessment: `热量偏高，约680-750大卡，超出建议范围。中医认为"饮食自倍，肠胃乃伤"，过量进食损伤脾胃。`,
              ingredient_quality: `部分食材过于油腻厚味，多为温热性质，易助火生热，不利于体内阴阳平衡。`,
              portion_size: `分量过大，违背"食饮有节"的原则，容易造成脾胃负担过重。`
            },
            suggestions: [
              "减少油炸、煎炒食物，多选择清蒸、白煮等清淡烹调方式，以清热化湿",
              "增加冬瓜、薏米、赤豆等食材，性味甘淡，有助健脾利湿、消食导滞",
              "适量饮用山楂茶或陈皮水，有助消食化积、理气和胃"
            ],
            personalized_advice: `鉴于此餐偏于厚腻，建议您近期饮食以清淡为主，多食性平食材如白萝卜、莲藕等，以调和脾胃，化湿消积。同时注意细嚼慢咽，有助消化。`,
            next_meal_recommendation: `下一餐强烈建议选择清粥小菜，如白粥配咸菜，或者蔬菜汤面，让脾胃得到休息调养。`
          }
        ];
        
        // 根据用户体质情况选择合适的响应
        let selectedResponse;
        if (healthCondition.includes('虚') || healthCondition.includes('疲劳')) {
          selectedResponse = mockResponses[0]; // 温补建议
        } else if (healthCondition.includes('热') || healthCondition.includes('上火')) {
          selectedResponse = mockResponses[2]; // 清淡建议
        } else {
          selectedResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
        }
        
        console.log('🏥 生成模拟评估结果，健康分数:', selectedResponse.health_score);
        resolve(selectedResponse);
      }, 1500 + Math.random() * 1000); // 模拟AI思考时间
    });
  }
};

/**
 * 健康打卡服务
 */
const HealthCheckInService = {
  // 创建健康打卡记录（支持21条记录限制和自动清理）
  async createHealthCheckIn(user, userProfile, mealRecord, evaluationResult) {
    try {
      // 先检查当前用户的HealthCheckin记录数量
      const currentRecords = await this.getUserHealthCheckIns(user, 100); // 获取足够多的记录用于检查
      console.log(`📊 用户当前HealthCheckin记录数量: ${currentRecords.length}`);

      // 如果记录数量达到或超过21条，需要删除最早的3条记录并重置WeeklyChallenge
      if (currentRecords.length >= 21) {
        console.log('⚠️ HealthCheckin记录已达到21条限制，开始清理最早的3条记录...');
        
        // 获取按时间排序的所有记录（最早的在前）
        const sortedRecords = currentRecords.sort((a, b) => a.createdAt - b.createdAt);
        
        // 删除最早的3条记录
        const recordsToDelete = sortedRecords.slice(0, 3);
        for (const recordToDelete of recordsToDelete) {
          try {
            const currentUser = AV.User.current();
            if (currentUser) {
              await recordToDelete.destroy({ sessionToken: currentUser.getSessionToken() });
            } else {
              await recordToDelete.destroy();
            }
            console.log('🗑️ 删除早期记录:', recordToDelete.id);
          } catch (deleteError) {
            console.error('删除记录失败:', deleteError);
          }
        }
        
        // 重置WeeklyChallenge
        console.log('🔄 HealthCheckin记录超限，重置WeeklyChallenge...');
        await this.resetWeeklyChallengeForNewCycle(user, userProfile);
      }

      // 创建新的健康打卡记录
      const healthCheckIn = new AV.Object('HealthCheckin');
      healthCheckIn.set('user', user);
      healthCheckIn.set('userProfile', userProfile);
      healthCheckIn.set('mealRecord', mealRecord);
      healthCheckIn.set('healthScore', evaluationResult.health_score || 0);
      // 为了兼容schema中的重复字段，同时设置两个字段
      healthCheckIn.set('canCheckIn', evaluationResult.can_check_in || false);
      healthCheckIn.set('canCheckin', evaluationResult.can_check_in || false);  // 兼容schema中的字段
      healthCheckIn.set('checkedIn', evaluationResult.can_check_in || false);
      healthCheckIn.set('analysis', evaluationResult.analysis || {});
      healthCheckIn.set('suggestions', evaluationResult.suggestions || []);
      // 同时设置正确拼写和错误拼写的字段，兼容schema
      healthCheckIn.set('personalizedAdvice', evaluationResult.personalized_advice || '');
      healthCheckIn.set('persionalizedAdvice', evaluationResult.personalized_advice || '');  // 兼容schema中的拼写错误
      healthCheckIn.set('nextmealAdvice', evaluationResult.next_meal_recommendation || '');

      const currentUser = AV.User.current();
      if (currentUser) {
        return await healthCheckIn.save(null, { sessionToken: currentUser.getSessionToken() });
      } else {
        return await healthCheckIn.save();
      }
    } catch (error) {
      console.error('创建健康打卡记录失败:', error);
      throw error;
    }
  },

  // 重置WeeklyChallenge为新周期（HealthCheckin记录满21条时使用）
  async resetWeeklyChallengeForNewCycle(user, userProfile) {
    try {
      console.log('🔄 为新的21餐周期重置WeeklyChallenge...');
      
      // 查找当前的WeeklyChallenge记录
      const query = new AV.Query('WeeklyChallenge');
      query.equalTo('user', user);
      query.descending('createdAt');
      query.limit(1);

      const currentUser = AV.User.current();
      let challenges;
      if (currentUser) {
        challenges = await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        challenges = await query.find();
      }

      // 如果存在当前挑战，将其标记为已完成或删除
      if (challenges.length > 0) {
        const currentChallenge = challenges[0];
        try {
          // 保存最终统计数据到历史记录（可选）
          const finalCompleteMeals = currentChallenge.get('completeMeals') || 0;
          const finalSuccessRate = currentChallenge.get('successRate') || 0;
          console.log(`📈 上个周期完成情况: ${finalCompleteMeals}/21餐, 成功率: ${finalSuccessRate}%`);
          
          // 删除或标记为完成
          if (currentUser) {
            await currentChallenge.destroy({ sessionToken: currentUser.getSessionToken() });
          } else {
            await currentChallenge.destroy();
          }
          console.log('✅ 已清除旧的WeeklyChallenge记录');
        } catch (cleanupError) {
          console.error('清理旧WeeklyChallenge记录失败:', cleanupError);
        }
      }

      // 创建新的WeeklyChallenge
      const newWeeklyChallenge = new AV.Object('WeeklyChallenge');
      newWeeklyChallenge.set('user', user);
      newWeeklyChallenge.set('userProfile', userProfile);
      newWeeklyChallenge.set('targetMeals', 21); // 新的21餐目标
      newWeeklyChallenge.set('completeMeals', 0); // 重置为0
      newWeeklyChallenge.set('successRate', 0); // 重置成功率

      if (currentUser) {
        await newWeeklyChallenge.save(null, { sessionToken: currentUser.getSessionToken() });
      } else {
        await newWeeklyChallenge.save();
      }
      
      console.log('🎯 新的21餐WeeklyChallenge已创建');
      return newWeeklyChallenge;
    } catch (error) {
      console.error('重置WeeklyChallenge失败:', error);
      throw error;
    }
  },

  // 获取用户的健康打卡记录
  async getUserHealthCheckIns(user, limit = 20) {
    try {
      const query = new AV.Query('HealthCheckin');
      query.equalTo('user', user);
      query.descending('createdAt');
      query.limit(limit);
      query.include('mealRecord');

      const currentUser = AV.User.current();
      if (currentUser) {
        return await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        return await query.find();
      }
    } catch (error) {
      console.error('获取健康打卡记录失败:', error);
      return [];
    }
  },

  // 获取今日健康打卡记录
  async getTodayHealthCheckIns(user) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const query = new AV.Query('HealthCheckin');
      query.equalTo('user', user);
      query.greaterThanOrEqualTo('createdAt', today);
      query.lessThan('createdAt', tomorrow);
      query.descending('createdAt');
      query.include('mealRecord');

      const currentUser = AV.User.current();
      if (currentUser) {
        return await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        return await query.find();
      }
    } catch (error) {
      console.error('获取今日健康打卡记录失败:', error);
      return [];
    }
  }
};

/**
 * 7天挑战服务
 */
const WeeklyChallengeService = {
  // 获取或创建当前周挑战
  async getCurrentWeeklyChallenge(user, userProfile) {
    try {
      // 先查找正在进行中的挑战
      const query = new AV.Query('WeeklyChallenge');
      query.equalTo('user', user);
      query.descending('createdAt');
      query.limit(1);

      const currentUser = AV.User.current();
      let challenges;
      if (currentUser) {
        challenges = await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        challenges = await query.find();
      }

      if (challenges.length > 0) {
        const currentChallenge = challenges[0];
        const createdAt = currentChallenge.createdAt;
        const now = new Date();
        const daysDiff = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));

        // 如果挑战在7天内，返回当前挑战
        if (daysDiff < 7) {
          return currentChallenge;
        }
      }

      // 如果没有正在进行的挑战，创建新的
      return await this.createNewWeeklyChallenge(user, userProfile);
    } catch (error) {
      console.error('获取周挑战失败:', error);
      return await this.createNewWeeklyChallenge(user, userProfile);
    }
  },

  // 创建新的7天挑战
  async createNewWeeklyChallenge(user, userProfile) {
    try {
      const weeklyChallenge = new AV.Object('WeeklyChallenge');
      weeklyChallenge.set('user', user);
      weeklyChallenge.set('userProfile', userProfile);
      weeklyChallenge.set('targetMeals', 21); // 7天 * 3餐
      weeklyChallenge.set('completeMeals', 0);
      weeklyChallenge.set('successRate', 0);

      const currentUser = AV.User.current();
      if (currentUser) {
        return await weeklyChallenge.save(null, { sessionToken: currentUser.getSessionToken() });
      } else {
        return await weeklyChallenge.save();
      }
    } catch (error) {
      console.error('创建周挑战失败:', error);
      throw error;
    }
  },

  // 更新挑战进度（支持21餐周期管理）
  async updateChallengeProgress(user, healthCheckInResult, userProfile = null) {
    try {
      let currentChallenge = await this.getCurrentWeeklyChallenge(user, userProfile);
      
      if (currentChallenge && healthCheckInResult.can_check_in) {
        const currentCompleteMeals = currentChallenge.get('completeMeals') || 0;
        const newCompleteMeals = currentCompleteMeals + 1;
        const targetMeals = currentChallenge.get('targetMeals') || 21;
        
        // 检查是否完成了21餐周期
        if (newCompleteMeals >= targetMeals) {
          console.log('🎉 完成21餐周期！准备开始新周期...');
          // 注意：HealthCheckInService会在创建新记录时自动处理重置
          // 这里只需要更新当前挑战到最终状态
          currentChallenge.set('completeMeals', targetMeals);
          currentChallenge.set('successRate', 100);
        } else {
          const newSuccessRate = Math.round((newCompleteMeals / targetMeals) * 100);
          currentChallenge.set('completeMeals', newCompleteMeals);
          currentChallenge.set('successRate', newSuccessRate);
        }

        const currentUser = AV.User.current();
        if (currentUser) {
          return await currentChallenge.save(null, { sessionToken: currentUser.getSessionToken() });
        } else {
          return await currentChallenge.save();
        }
      }

      return currentChallenge;
    } catch (error) {
      console.error('更新挑战进度失败:', error);
      throw error;
    }
  },

  // 获取挑战统计数据
  async getChallengeStats(user) {
    try {
      const currentChallenge = await this.getCurrentWeeklyChallenge(user);
      
      if (!currentChallenge) {
        return {
          currentDay: 1,
          completeMeals: 0,
          targetMeals: 21,
          successRate: 0,
          daysRemaining: 7
        };
      }

      const createdAt = currentChallenge.createdAt;
      const now = new Date();
      const daysPassed = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24)) + 1;
      const daysRemaining = Math.max(0, 7 - daysPassed + 1);

      return {
        currentDay: daysPassed,
        completeMeals: currentChallenge.get('completeMeals') || 0,
        targetMeals: currentChallenge.get('targetMeals') || 21,
        successRate: currentChallenge.get('successRate') || 0,
        daysRemaining: daysRemaining,
        challengeActive: daysRemaining > 0
      };
    } catch (error) {
      console.error('获取挑战统计失败:', error);
      return {
        currentDay: 1,
        completeMeals: 0,
        targetMeals: 21,
        successRate: 0,
        daysRemaining: 7,
        challengeActive: true
      };
    }
  }
};

/**
 * 健康问答助手服务
 */
const HealthQAAssistantService = {
  // 获取用户所有HealthCheckin记录的analysis内容
  async getUserHealthAnalyses(user) {
    try {
      console.log('📊 获取用户所有健康分析记录...');
      
      const query = new AV.Query('HealthCheckin');
      query.equalTo('user', user);
      query.descending('createdAt');
      query.limit(1000); // 获取足够多的记录
      
      const currentUser = AV.User.current();
      let records;
      if (currentUser) {
        records = await query.find({ sessionToken: currentUser.getSessionToken() });
      } else {
        records = await query.find();
      }
      
      console.log(`📈 找到 ${records.length} 条健康打卡记录`);
      
      // 提取所有analysis内容
      const analyses = [];
      records.forEach((record, index) => {
        const analysis = record.get('analysis');
        const healthScore = record.get('healthScore');
        const createdAt = record.createdAt;
        
        if (analysis) {
          analyses.push({
            recordIndex: index + 1,
            date: createdAt.toISOString().split('T')[0],
            healthScore: healthScore || 0,
            analysis: analysis
          });
        }
      });
      
      console.log(`🔍 提取到 ${analyses.length} 条有效分析记录`);
      return analyses;
    } catch (error) {
      console.error('获取健康分析记录失败:', error);
      return [];
    }
  },

  // 格式化分析数据为Agent可理解的格式
  formatAnalysesForAgent(analyses) {
    if (!analyses || analyses.length === 0) {
      return '暂无饮食分析记录，请先进行一些健康打卡后再同步。';
    }

    let formattedData = `用户饮食分析记录总结（共${analyses.length}餐）：\n\n`;
    
    analyses.forEach((item, index) => {
      formattedData += `【第${index + 1}餐 - ${item.date}】\n`;
      formattedData += `健康分数：${item.healthScore}/100\n`;
      
      if (item.analysis.nutrition_balance) {
        formattedData += `营养均衡度：${item.analysis.nutrition_balance}\n`;
      }
      if (item.analysis.calorie_assessment) {
        formattedData += `热量评估：${item.analysis.calorie_assessment}\n`;
      }
      if (item.analysis.ingredient_quality) {
        formattedData += `食材质量：${item.analysis.ingredient_quality}\n`;
      }
      if (item.analysis.portion_size) {
        formattedData += `分量评估：${item.analysis.portion_size}\n`;
      }
      formattedData += '\n';
    });

    // 添加综合分析请求
    formattedData += '请基于以上饮食记录，从中医养生角度分析我的饮食习惯，并给出个性化的养生建议。';
    
    return formattedData;
  },

  // 调用健康问答助手Agent
  async callHealthQAAgent(message, syncDietRecords = false, user = null) {
    try {
      console.log('🤖 调用健康问答助手Agent...');
      
      // 检查配置
      if (!API_CONFIG.HEALTH_QA_AGENT_BOT_ID) {
        console.warn('健康问答助手Agent未配置，使用模拟响应');
        return await this.mockHealthQAResponse(message, syncDietRecords);
      }

      let finalMessage = message;

      // 如果需要同步饮食记录
      if (syncDietRecords && user) {
        console.log('📋 正在同步用户饮食记录...');
        const analyses = await this.getUserHealthAnalyses(user);
        const formattedAnalyses = this.formatAnalysesForAgent(analyses);
        
        finalMessage = `${formattedAnalyses}\n\n用户当前问题：${message}`;
        console.log('📊 已同步饮食记录到对话中');
      }

      return await this.callHealthQAAgentAPI(finalMessage);
    } catch (error) {
      console.error('健康问答助手调用失败:', error);
      return await this.mockHealthQAResponse(message, syncDietRecords);
    }
  },

  // 调用Coze健康问答助手Agent API
  callHealthQAAgentAPI(message) {
    return new Promise((resolve, reject) => {
      try {
        console.log('🚀 发送请求到健康问答助手Agent...');
        
        const requestData = {
          bot_id: API_CONFIG.HEALTH_QA_AGENT_BOT_ID,
          user_id: `health_qa_${Date.now()}`,
          stream: false,
          additional_messages: [{
            content: message,
            content_type: "text",
            role: "user",
            type: "question"
          }]
        };

        console.log('📤 发送健康问答请求');
        
        wx.request({
          url: API_CONFIG.BASE_URL,
          method: 'POST',
          header: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_CONFIG.API_KEY}`,
            'Accept': 'application/json'
          },
          data: requestData,
          timeout: API_CONFIG.TIMEOUT,
          success: (res) => {
            console.log('📨 健康问答Agent响应状态:', res.statusCode);
            
            if (res.statusCode === 200) {
              try {
                const responseData = res.data;
                console.log('🔍 健康问答响应结构:', {
                  code: responseData.code,
                  has_data: !!responseData.data,
                  messages_count: responseData.data?.messages?.length || 0
                });
                
                if (responseData.code === 0 && responseData.data) {
                  const messages = responseData.data.messages || [];
                  const assistantMessages = messages.filter(msg => msg.role === 'assistant');
                  
                  if (assistantMessages.length > 0) {
                    const lastMessage = assistantMessages[assistantMessages.length - 1];
                    console.log('🤖 健康问答助手回复:', lastMessage.content.substring(0, 200));
                    resolve(lastMessage.content);
                  } else {
                    reject(new Error('健康问答助手无响应消息'));
                  }
                } else {
                  reject(new Error(responseData.msg || '健康问答助手调用失败'));
                }
              } catch (error) {
                reject(new Error('解析健康问答响应失败: ' + error.message));
              }
            } else {
              reject(new Error(`健康问答请求失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (error) => {
            console.error('❌ 健康问答网络请求失败:', error);
            reject(new Error('网络请求失败: ' + error.errMsg));
          }
        });
      } catch (error) {
        reject(new Error('构建健康问答请求失败: ' + error.message));
      }
    });
  },

  // 模拟健康问答响应
  async mockHealthQAResponse(message, hasSyncData = false) {
    return new Promise((resolve) => {
      console.log('🎭 使用模拟健康问答响应...');
      
      setTimeout(() => {
        if (hasSyncData) {
          // 有同步数据的回复
          const responses = [
            '根据您的饮食记录分析，您的整体饮食习惯还算不错。从中医角度来看，建议您：\n\n1. 继续保持营养均衡的饮食搭配\n2. 根据您的体质特点，可以适当增加一些温补食材\n3. 注意饮食的规律性，建议定时定量\n4. 根据季节变化调整食物选择，春夏清淡，秋冬温补\n\n有什么具体的养生问题想要咨询吗？',
            
            '通过分析您最近的饮食记录，发现几个需要注意的地方：\n\n✅ 优点：营养搭配相对均衡，食材选择多样化\n⚠️ 建议改进：\n- 适当控制高热量食物的摄入\n- 增加绿叶蔬菜的比例\n- 注意荤素搭配的平衡\n\n从中医养生角度，建议您多食用性平的食物，如山药、莲子、百合等，有助于调和脾胃。您还有什么健康方面的疑问吗？',
            
            '综合您的饮食分析记录，整体表现良好！从中医食疗的角度给您几点建议：\n\n🌿 体质调养：\n- 根据个人体质选择合适的食材\n- 注意食物的性味归经\n- 遵循"药食同源"的理念\n\n⏰ 饮食时间：\n- 早餐宜清淡有营养\n- 午餐可丰富一些\n- 晚餐要适量且易消化\n\n请问您想了解哪方面的养生知识？'
          ];
          resolve(responses[Math.floor(Math.random() * responses.length)]);
        } else {
          // 普通对话回复
          const responses = [
            '您好！我是您的健康问答助手。我可以为您提供中医养生、营养搭配、食疗建议等方面的咨询。如果您勾选"同步饮食记录"，我还能根据您的饮食习惯给出更个性化的建议。请问有什么健康问题想要咨询吗？',
            
            '作为您的养生助手，我很乐意为您解答健康相关的问题。无论是饮食调理、生活习惯、还是季节养生，都可以随时向我咨询。请告诉我您想了解什么内容？',
            
            '欢迎使用健康问答助手！我擅长中医养生理论和现代营养学结合的健康指导。您可以询问关于食疗、体质调养、四季养生等任何健康话题。有什么问题尽管问我吧！'
          ];
          resolve(responses[Math.floor(Math.random() * responses.length)]);
        }
      }, 1000 + Math.random() * 1000);
    });
  }
};

// 导出API配置和函数
module.exports = {
  // 配置和工具
  API_CONFIG,
  checkHealthAgentConfig,
  
  // 通用API调用
  callAgentAPI,
  callCozeAPI,
  mockAPICall,
  
  // 业务服务
  UserService,
  UserProfileService,
  MealRecordService,
  FileService,
  StatisticsService,
  HealthAdviceService,
  HealthEvaluationService,
  EmotionAnalysisService,
  HealthCheckInService,
  WeeklyChallengeService,
  HealthQAAssistantService
};

