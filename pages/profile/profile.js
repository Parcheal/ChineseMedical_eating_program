// pages/profile/profile.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: { 
    profileId: '', 
    profile: null, 
    posts: [],
    isCurrentUser: false // 是否是当前用户自己的主页
  },

  async onLoad(options) {
    const profileId = options.id || '';
    const currentUser = AV.User.current();
    
    // 如果没有传入ID，视为查看自己的主页
    let targetProfileId = profileId;
    if (!profileId && currentUser) {
      try {
        const userProfile = await this.getCurrentUserProfile(currentUser.id);
        if (userProfile) {
          targetProfileId = userProfile.id;
        }
      } catch (error) {
        console.error('获取当前用户资料失败:', error);
      }
    }
    
    // 检查是否是当前用户自己的主页
    const isCurrentUser = currentUser ? await this.checkIsCurrentUser(targetProfileId, currentUser.id) : false;
    
    this.setData({ 
      profileId: targetProfileId,
      isCurrentUser: isCurrentUser
    });
    
    if (targetProfileId) {
      await this.loadProfile();
      await this.loadUserPosts();
    } else {
      wx.showToast({
        title: '用户信息不存在',
        icon: 'error'
      });
    }
  },

  // 获取当前用户的资料
  async getCurrentUserProfile(userId) {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', AV.Object.createWithoutData('_User', userId));
      const result = await query.first();
      return result ? result.toJSON() : null;
    } catch (error) {
      console.error('查询用户资料失败:', error);
      return null;
    }
  },

  // 检查是否是当前用户自己的主页
  async checkIsCurrentUser(profileId, currentUserId) {
    if (!profileId || !currentUserId) return false;
    
    try {
      const profile = await new AV.Query('UserProfile').get(profileId);
      const profileUserId = profile.get('user').id;
      return profileUserId === currentUserId;
    } catch (error) {
      console.error('检查用户身份失败:', error);
      return false;
    }
  },

  async loadProfile() {
    try {
      const p = await new AV.Query('UserProfile').get(this.data.profileId);
      const profileData = p.toJSON();
      
      // 计算头像字符
      const avatarChar = profileData.nickname ? profileData.nickname.charAt(0) : '用';
      
      this.setData({ 
        profile: {
          ...profileData,
          avatarChar: avatarChar
        }
      });
    } catch (e) { 
      console.error('加载用户资料失败', e); 
      wx.showToast({
        title: '加载用户信息失败',
        icon: 'error'
      });
    }
  },

  async loadUserPosts() {
    try {
      const profile = AV.Object.createWithoutData('UserProfile', this.data.profileId);
      const q = new AV.Query('ForumPost');
      q.equalTo('author', profile);
      q.descending('createdAt');
      q.limit(20);
      const list = await q.find();
      
      // 格式化帖子数据，使用论坛页面的格式
      const formattedPosts = list.map(post => this.formatPost(post));
      
      this.setData({ posts: formattedPosts });
    } catch (e) { 
      console.error('加载用户帖子失败', e);
      wx.showToast({
        title: '加载帖子失败',
        icon: 'error'
      });
    }
  },

  // 格式化帖子数据（与论坛页面保持一致的格式）
  formatPost(p) {
    const data = p.toJSON();
    const imgs = Array.isArray(data.images) ? data.images.map(u => (typeof u === 'string' ? u.replace('http://', 'https://') : u)) : [];
    
    return {
      id: data.objectId,
      author: data.author?.nickname || '用户',
      avatar: '/images/default-avatar.svg',
      time: this.formatTime(data.createdAt),
      title: data.title || (data.content || '').slice(0, 30) + '...',
      content: data.content || '',
      images: imgs,
      topics: data.topics || [],
      mentions: data.mentions || [],
      location: data.location || '',
      likes: data.likeCount || 0,
      comments: data.commentCount || 0,
      favorites: 0,
      isLiked: false,
      isFavorited: false
    };
  },

  // 格式化时间
  formatTime(dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
  },

  // 查看帖子详情
  viewPost(e) {
    const postId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${postId}`
    });
  },

  // 预览图片
  previewImage(e) {
    const current = e.currentTarget.dataset.src;
    const urls = e.currentTarget.dataset.urls;
    wx.previewImage({
      current,
      urls
    });
  },



  // 编辑个人资料（仅当前用户可见）
  editProfile() {
    if (this.data.isCurrentUser) {
      wx.showModal({
        title: '功能开发中',
        content: '个人资料编辑功能正在开发中，敬请期待！',
        showCancel: false
      });
    }
  },

  // 跳转到发布帖子页面
  goToPost() {
    wx.navigateTo({
      url: '/pages/post/post'
    });
  }
});


