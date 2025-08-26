# 智能诊疗助手 - 微信小程序

## 项目简介

这是一个基于微信小程序和LeanCloud后端的智能健康管理应用。用户可以通过微信授权注册，填写个人健康问卷，并通过拍照记录饮食来获得AI健康建议。

## 功能特性

### 🔐 用户系统
- 微信授权登录/注册
- 用户信息存储在LeanCloud的`_User`表中
- 自动登录状态检查和管理

### 📋 个人问卷
- 收集用户基本信息（年龄、性别、身高、体重）
- 健康状况描述、过敏史、用药情况等
- 数据存储在`UserProfile`表中，通过`user`字段关联`_User`
- 自动计算BMI指数

### 📸 饮食记录
- 支持拍照或从相册选择图片
- 图片上传到LeanCloud文件存储
- 记录保存在`MealRecord`表中，包含：
  - `image`: 上传的图片文件
  - `mealTime`: 用餐时间
  - `user`: 关联到UserProfile
  - `analysis`: AI分析结果（模拟）
  - `calories`: 估算卡路里

### 🤖 AI咨询
- 集成Coze AI Agent（可配置）
- 支持健康咨询和饮食建议
- 对话记录保存到数据库

### 📊 数据管理
- 饮食记录历史查看
- 今日卡路里统计
- 健康建议生成

## 技术架构

### 前端技术栈
- **微信小程序**：原生小程序开发
- **UI设计**：现代化渐变UI，响应式布局
- **状态管理**：全局数据管理（app.js）

### 后端服务
- **LeanCloud**：BaaS后端服务
- **数据存储**：
  - `_User`：用户基本信息
  - `UserProfile`：用户健康档案
  - `MealRecord`：饮食记录
  - `Conversation`：对话记录

### 数据关系
```
_User (微信用户)
  ↓ user字段关联
UserProfile (用户档案)
  ↓ user字段关联  
MealRecord (饮食记录)
```

## 项目结构

```
Bme_Miniprogram/
├── app.js                 # 全局应用逻辑
├── app.json              # 全局配置
├── app.wxss              # 全局样式
├── libs/                 # 第三方库
│   ├── av-core-min.js    # LeanCloud SDK
│   └── leancloud-adapters-weapp.js
├── pages/
│   ├── index/            # 用户注册页面
│   │   ├── index.js
│   │   ├── index.wxml
│   │   ├── index.wxss
│   │   └── index.json
│   ├── profile/          # 个人问卷页面
│   │   ├── profile.js
│   │   ├── profile.wxml
│   │   ├── profile.wxss
│   │   └── profile.json
│   ├── main/             # 主界面（拍照记录）
│   │   ├── main.js
│   │   ├── main.wxml
│   │   ├── main.wxss
│   │   └── main.json
│   ├── chat/             # AI咨询页面
│   └── settings/         # 设置页面
└── utils/
    ├── api.js            # API工具函数
    └── util.js           # 通用工具函数
```

## 使用流程

1. **首次使用**
   - 用户打开小程序
   - 点击"微信授权登录"
   - 系统创建用户记录

2. **完善资料**
   - 填写个人健康问卷
   - 包含必填和选填项
   - 系统计算BMI等健康指标

3. **主要功能**
   - 进入主界面
   - 点击"记录饮食"拍照
   - 查看饮食记录历史
   - 使用AI咨询功能

## 配置说明

### LeanCloud配置
在`app.js`中配置你的LeanCloud应用信息：
```javascript
AV.init({
  appId: '你的APP_ID',
  appKey: '你的APP_KEY', 
  serverURLs: '你的服务器地址'
});
```

### Coze AI配置（可选）
在`utils/api.js`中配置AI服务：
```javascript
const API_CONFIG = {
  BASE_URL: 'https://api.coze.cn/v3/chat',
  API_KEY: '你的API_KEY',
  BOT_ID: '你的BOT_ID'
};
```

## 小程序权限

项目需要以下小程序权限：
- `scope.userInfo`: 获取用户基本信息
- `scope.camera`: 拍照功能
- `scope.album`: 访问相册

## 开发部署

1. **开发环境**
   - 微信开发者工具
   - 注册小程序账号
   - 配置LeanCloud应用

2. **本地开发**
   ```bash
   # 使用微信开发者工具打开项目目录
   # 配置app.js中的LeanCloud信息
   # 运行调试
   ```

3. **发布部署**
   - 在开发者工具中点击"上传"
   - 在微信公众平台提交审核
   - 审核通过后发布

## 数据表设计

### _User表（LeanCloud内置）
- `username`: 用户名（格式：wx_openid）
- `openid`: 微信openid
- `nickName`: 微信昵称
- `avatarUrl`: 头像地址

### UserProfile表
- `user`: 关联_User对象
- `age`: 年龄
- `gender`: 性别
- `height`: 身高(cm)
- `weight`: 体重(kg)
- `bmi`: BMI指数
- `healthDesc`: 健康状况描述
- `allergies`: 过敏史
- `medications`: 用药情况
- `medicalHistory`: 病史

### MealRecord表
- `user`: 关联UserProfile对象
- `image`: 食物图片文件
- `mealTime`: 用餐时间
- `analysis`: AI分析结果
- `calories`: 估算卡路里

## 注意事项

1. **隐私保护**
   - 用户数据严格遵循隐私政策
   - 图片仅用于健康分析
   - 不会泄露个人信息

2. **医疗免责**
   - 本应用提供的建议仅供参考
   - 不能替代专业医疗诊断
   - 如有健康问题请咨询医生

3. **性能优化**
   - 图片会自动压缩上传
   - 记录列表支持分页加载
   - 接口请求有重试机制

## 版本信息

- **当前版本**: v1.0.0
- **开发环境**: 微信小程序基础库 2.0+
- **后端服务**: LeanCloud
- **开发时间**: 2024年

## 联系支持

如有问题或建议，请通过以下方式联系：
- 在小程序内使用反馈功能
- 或联系开发团队

---

**免责声明**: 本应用提供的健康建议仅供参考，不能替代专业医疗诊断和治疗。如有健康问题，请及时咨询专业医生。
