// pages/post/post.js
const { AV, getCurrentUser } = require('../../utils/leancloud.js');
const { FileService, UserProfileService } = require('../../utils/api.js');

Page({
  data: {
    title: '', // 帖子标题
    content: '', // 帖子正文
    images: [], // 图片列表
    topics: [], // 话题标签
    mentions: [], // @用户显示用昵称（带@）
    mentionUsers: [], // 被@的 _User.objectId 列表（用于保存指针）
    location: '', // 位置信息
    isSubmitting: false // 是否正在提交
  },

  onLoad(options) {
    console.log('发帖页面加载');
  },

  // 输入标题
  onTitleInput(e) {
    this.setData({
      title: e.detail.value
    });
  },

  // 输入正文
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    });
  },

  // 添加图片
  addImage() {
    wx.chooseMedia({
      count: 9 - this.data.images.length,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = res.tempFiles.map(file => ({
          path: file.tempFilePath,
          size: file.size
        }));
        
        this.setData({
          images: [...this.data.images, ...newImages]
        });
      }
    });
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images.filter((_, i) => i !== index);
    this.setData({ images });
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index;
    const urls = this.data.images.map(img => img.path);
    
    wx.previewImage({
      current: urls[index],
      urls: urls
    });
  },

  // 添加话题
  addTopic() {
    wx.showModal({
      title: '添加话题',
      content: '', // 强制每次为空，避免保留上次输入
      editable: true,
      placeholderText: '请输入话题标签（例如：健康生活）',
      confirmText: '添加',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          const raw = (res.content || '').trim();
          if (!raw) return;
          const topic = raw.startsWith('#') ? raw : `#${raw}`;
          const topics = [...this.data.topics, topic];
          this.setData({ topics });
        }
      }
    });
  },

  // 删除话题
  deleteTopic(e) {
    const index = e.currentTarget.dataset.index;
    const topics = this.data.topics.filter((_, i) => i !== index);
    this.setData({ topics });
  },

  // 搜索候选好友（按昵称关键字），返回 { userId, nickname }[]
  async searchFriendCandidates(keyword, limit = 8) {
    const user = getCurrentUser();
    if (!user || !keyword) return [];
    try {
      const pq = new AV.Query('UserProfile');
      pq.contains('nickname', keyword);
      pq.limit(limit);
      pq.select(['nickname', 'user']);
      const profiles = await pq.find({ sessionToken: user.getSessionToken() });
      const list = [];
      profiles.forEach(p => {
        const u = p.get('user');
        if (u && u.id !== user.id) {
          list.push({ userId: u.id, nickname: p.get('nickname') || '用户' });
        }
      });
      return list.slice(0, limit);
    } catch (e) {
      console.error('搜索好友失败:', e);
      return [];
    }
  },

  // 添加@用户：支持搜索联想并保存 _User 指针
  async addMention() {
    wx.showModal({
      title: '@好友',
      content: '',
      editable: true,
      placeholderText: '输入昵称关键字进行搜索',
      confirmText: '搜索',
      cancelText: '取消',
      success: async (res) => {
        if (!res.confirm) return;
        const keyword = (res.content || '').trim();
        if (!keyword) {
          wx.showToast({ title: '请输入关键字', icon: 'none' });
          return;
        }
        const candidates = await this.searchFriendCandidates(keyword, 8);
        if (!candidates.length) {
          wx.showToast({ title: '未找到匹配用户', icon: 'none' });
          return;
        }
        wx.showActionSheet({
          itemList: candidates.map(c => c.nickname),
          success: (sel) => {
            const picked = candidates[sel.tapIndex];
            if (!picked) return;
            const mentions = [...this.data.mentions, `@${picked.nickname}`];
            const mentionUsers = [...this.data.mentionUsers, picked.userId];
            this.setData({ mentions, mentionUsers });
          }
        });
      }
    });
  },

  // 删除@用户
  deleteMention(e) {
    const index = e.currentTarget.dataset.index;
    const mentions = this.data.mentions.filter((_, i) => i !== index);
    const mentionUsers = this.data.mentionUsers.filter((_, i) => i !== index);
    this.setData({ mentions, mentionUsers });
  },

  // 添加位置
  addLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          location: res.name
        });
      },
      fail: () => {
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        });
      }
    });
  },

  // 删除位置
  deleteLocation() {
    this.setData({ location: '' });
  },

  // 内部方法：确保存在用户资料（若不存在则最小化创建）
  async ensureUserProfile(currentUser) {
    try {
      let userProfile = await UserProfileService.getUserProfile(currentUser);
      if (!userProfile) {
        const profile = new AV.Object('UserProfile');
        profile.set('user', currentUser);
        profile.set('nickname', currentUser.get('username') || '微信用户');
        const saved = await profile.save(null, { sessionToken: currentUser.getSessionToken() });
        return saved;
      }
      return userProfile;
    } catch (error) {
      console.error('确保用户资料失败:', error);
      return null;
    }
  },

  // 内部方法：批量上传已选择的图片，返回URL数组
  async uploadSelectedImages() {
    if (!this.data.images || this.data.images.length === 0) return [];
    const uploadTasks = this.data.images.map((img, idx) => {
      const fileName = `forum_${Date.now()}_${idx}.jpg`;
      return FileService.uploadImage(img.path, fileName)
        .then(file => file && (file.get ? file.get('url') : (file.url ? file.url() : '')))
        .catch(err => {
          console.error('图片上传失败:', err);
          return '';
        });
    });
    const urls = await Promise.all(uploadTasks);
    return urls.filter(u => !!u);
  },

  // 发布帖子（集成 LeanCloud）
  async publishPost() {
    const title = (this.data.title || '').trim();
    const content = (this.data.content || '').trim();
    
    if (!title) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return;
    }
    
    if (!content && this.data.images.length === 0) {
      wx.showToast({ title: '请输入正文内容或上传图片', icon: 'none' });
      return;
    }

    const user = getCurrentUser();
    if (!user) {
      wx.showModal({
        title: '请先登录',
        content: '发布帖子需要登录账户，是否前往登录？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/auth-login/auth-login' });
          }
        }
      });
      return;
    }

    this.setData({ isSubmitting: true });

    try {
      // 确保用户资料
      const userProfile = await this.ensureUserProfile(user);

      // 上传图片
      const imageUrls = await this.uploadSelectedImages();

      // 构建并保存 ForumPost
      const post = new AV.Object('ForumPost');
      post.set('title', title);
      post.set('content', content);
      if (imageUrls.length > 0) post.set('images', imageUrls);
      post.set('likeCount', 0);
      post.set('commentCount', 0);
      post.set('category', '广场');
      if (userProfile) post.set('author', userProfile);

      // 允许新增可选字段（若权限允许）
      if (this.data.location) post.set('location', this.data.location);
      if (this.data.topics && this.data.topics.length) post.set('topics', this.data.topics);
      if (this.data.mentions && this.data.mentions.length) post.set('mentions', this.data.mentions);
      if (this.data.mentionUsers && this.data.mentionUsers.length) {
        const pointers = this.data.mentionUsers.map(id => AV.Object.createWithoutData('_User', id));
        post.set('mentionUsers', pointers);
      }

      const saved = await post.save(null, { sessionToken: user.getSessionToken() });
      console.log('帖子已保存:', saved && saved.id);

      wx.showToast({ title: '发布成功', icon: 'success', duration: 1500 });

      // 成功后返回
      setTimeout(() => {
        wx.navigateBack();
      }, 800);
    } catch (error) {
      console.error('发布失败:', error);
      wx.showToast({ title: '发布失败，请稍后重试', icon: 'none' });
    } finally {
      this.setData({ isSubmitting: false });
    }
  }
});
