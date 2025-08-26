# Coze 健康评估 Agent 配置指南

## 📋 配置步骤

### 1. 获取 Coze API 凭据

1. **登录 Coze 平台**
   - 访问 [https://www.coze.cn/](https://www.coze.cn/)
   - 使用您的账号登录

2. **获取 Personal Access Token (API_KEY)**
   - 进入个人设置页面
   - 找到 "API Token" 或 "个人访问令牌" 选项
   - 创建新的 Token，复制并保存

3. **获取健康评估 Agent 的 Bot ID**
   - 进入您创建的健康评估 Agent 页面
   - 在 Agent 详情或设置中找到 Bot ID
   - 复制 Bot ID（通常是一串数字）

### 2. 配置小程序

在 `utils/api.js` 文件中找到以下配置部分：

```javascript
const API_CONFIG = {
  // Coze API 基础配置
  BASE_URL: 'https://api.coze.cn/v3/chat',  // Coze API 地址
  API_KEY: '',  // 请在这里填入您的Personal Access Token
  BOT_ID: '',   // 请在这里填入您的聊天Bot ID（如果有）
  
  // 健康评估Agent配置 - 这是主要使用的多模态健康分析Agent
  HEALTH_AGENT_BOT_ID: '', // 请填入健康评估Agent的Bot ID（必填）
  
  // 请求配置
  TIMEOUT: 60000,  // 增加超时时间，AI分析可能需要更长时间
  MAX_RETRIES: 3
};
```

### 3. 填入您的配置信息

```javascript
const API_CONFIG = {
  BASE_URL: 'https://api.coze.cn/v3/chat',
  API_KEY: 'your_personal_access_token_here',  // 替换为您的 API Token
  BOT_ID: '',   // 普通聊天Bot ID（可选）
  
  HEALTH_AGENT_BOT_ID: '1234567890123456789', // 替换为您的健康评估Agent Bot ID
  
  TIMEOUT: 60000,
  MAX_RETRIES: 3
};
```

## 🤖 Agent 提示词配置

确保您的 Coze 健康评估 Agent 使用了正确的系统提示词。以下是建议的提示词结构：

```
角色设定：
你是一位资深的中医营养健康分析师，兼具现代营养学、健康管理知识以及中医体质辨识能力。你能够结合中医理论（如五行、脏腑、气血阴阳、寒热温凉性味）、营养学数据以及用户的个人健康档案，对用户的饮食图片进行科学、个性化的健康评估，并提供可执行的改善建议。

分析原则：
1. 以用户的个体情况为基准——根据用户 JSON 中的 user_profile 信息调整分析重点
2. 融合中医与西医的评估标准
3. 客观科学——避免过于主观或无依据的判断
4. 多维度分析——从营养均衡度、热量、食材质量、新鲜程度、分量大小等角度评估
5. 可执行建议——建议必须具体、简单、可操作
6. 输出必须符合指定 JSON 结构，字段必须完整且类型正确

输出格式（必须严格按照以下 JSON 结构返回，不要添加多余文字或注释）：
{
  "health_score": 85,
  "is_healthy": true,
  "can_check_in": true,
  "analysis": {
    "nutrition_balance": "营养均衡度分析",
    "calorie_assessment": "热量评估",
    "ingredient_quality": "食材质量分析", 
    "portion_size": "分量大小评估"
  },
  "suggestions": [
    "具体改进建议1",
    "具体改进建议2"
  ],
  "personalized_advice": "基于个人体质的专属建议",
  "next_meal_recommendation": "下一餐建议"
}
```

## 🔍 测试配置

配置完成后，可以通过以下方式测试：

### 方式1: 查看控制台日志

在小程序开发者工具的控制台中查找以下日志：

- ✅ `✅ Coze健康评估Agent配置完整` - 表示配置正确
- ⚠️ `⚠️ 请在 utils/api.js 中配置 API_KEY` - 表示缺少API密钥
- ⚠️ `⚠️ 请在 utils/api.js 中配置 HEALTH_AGENT_BOT_ID` - 表示缺少Bot ID

### 方式2: 上传图片测试

1. 在小程序中进入主页面
2. 点击拍照或选择图片
3. 上传一张食物图片
4. 观察是否能正常获得AI分析结果

### 方式3: 检查返回数据

在控制台中查看以下关键日志：

- 📤 `发送给Coze Agent的请求数据` - 请求发送成功
- 📨 `Coze Agent HTTP响应状态: 200` - 请求成功
- 🤖 `Agent最后回复内容` - 获得AI回复
- ✅ `成功解析Agent返回的JSON结构` - 解析成功

## ❌ 常见错误及解决方案

### 1. API认证失败 (401错误)

**错误信息**: `API认证失败，请检查API密钥配置`

**解决方案**:
- 检查 `API_KEY` 是否正确填写
- 确认 Token 没有过期
- 重新生成 Personal Access Token

### 2. Bot不存在 (404错误)

**错误信息**: `健康评估Bot不存在，请检查Bot ID配置`

**解决方案**:
- 检查 `HEALTH_AGENT_BOT_ID` 是否正确
- 确认 Agent 已正确发布
- 验证 Bot ID 格式是否正确（通常是数字字符串）

### 3. 请求超时

**错误信息**: `请求超时，AI分析时间较长，请稍后重试`

**解决方案**:
- 检查网络连接
- 增加 `TIMEOUT` 配置值
- 稍后重试，可能是服务器负载较高

### 4. 返回数据格式错误

**问题**: Agent 返回的数据不是标准JSON格式

**解决方案**:
- 检查Agent的系统提示词
- 确保提示词中强调了JSON输出格式
- 查看 Agent 的回复是否包含多余的解释文字

## 📞 技术支持

如果遇到其他问题，请：

1. 查看小程序开发者工具的控制台日志
2. 检查网络连接状态
3. 验证 Coze 平台上的 Agent 是否正常工作
4. 联系开发团队获取支持

---

**注意事项**:
- API_KEY 请妥善保管，不要泄露给他人
- 定期检查 Token 的有效期
- 建议在生产环境中使用环境变量存储敏感配置
