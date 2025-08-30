// pages/message/message.js
const { initLeanCloud, getCurrentUser } = require('../../utils/leancloud.js');

Page({
  data: {
    activeTab: 0,
    tabText: ['评论', '点赞', '收藏'],
    messages: [],
    loading: false,
    hasMore: true,
    page: 0,
    pageSize: 20,
    // 用户信息
    userInfo: {},
    userPostCount: 0,
    userLikeCount: 0,
    userFavoriteCount: 0
  },

  onLoad: function (options) {
    this.loadUserInfo();
    this.loadMessages();
  },

  onShow: function () {
    // 页面显示时刷新数据
    this.loadUserInfo();
    this.refreshData();
  },

  // 切换标签
  switchTab: function (e) {
    const index = e.currentTarget.dataset.index;
    this.setData({
      activeTab: index,
      messages: [],
      page: 0,
      hasMore: true
    });
    this.loadMessages();
  },

  // 加载消息数据
  loadMessages: async function () {
    if (this.data.loading || !this.data.hasMore) return;

    this.setData({ loading: true });

    try {
      // 先尝试从LeanCloud获取数据
      const currentUser = getCurrentUser();
      if (currentUser) {
        const messages = await this.getMessagesByType(this.data.activeTab);
        
        this.setData({
          messages: this.data.page === 0 ? messages : [...this.data.messages, ...messages],
          page: this.data.page + 1,
          hasMore: messages.length === this.data.pageSize,
          loading: false
        });
      } else {
        // 如果没有用户登录，显示测试数据
        console.log('用户未登录，显示测试数据');
        const testMessages = this.getTestMessages();
        
        this.setData({
          messages: this.data.page === 0 ? testMessages : [...this.data.messages, ...testMessages],
          page: this.data.page + 1,
          hasMore: false,
          loading: false
        });
      }

    } catch (error) {
      console.error('加载消息失败:', error);
      // 如果LeanCloud加载失败，显示测试数据
      const testMessages = this.getTestMessages();
      
      this.setData({
        messages: this.data.page === 0 ? testMessages : [...this.data.messages, ...testMessages],
        page: this.data.page + 1,
        hasMore: false,
        loading: false
      });
    }
  },

  // 获取测试数据
  getTestMessages: function () {
    const testData = {
      0: [ // 评论消息
        {
          id: 'comment1',
          type: 'comment',
          title: '帖子收到新评论',
          content: '你的帖子很实用，感谢分享！',
          time: this.formatTime(new Date()),
          isRead: false,
          postId: 'test1',
          commentCount: 1
        },
        {
          id: 'comment2',
          type: 'comment',
          title: '帖子收到新评论',
          content: '这个观点很有道理，学习了！',
          time: this.formatTime(new Date(Date.now() - 300000)), // 5分钟前
          isRead: false,
          postId: 'test2',
          commentCount: 2
        }
      ],
      1: [ // 点赞消息
        {
          id: 'like1',
          type: 'like',
          title: '帖子收到新点赞',
          content: '有人点赞了你的帖子',
          time: this.formatTime(new Date()),
          isRead: false,
          postId: 'test1',
          likeCount: 4
        },
        {
          id: 'like2',
          type: 'like',
          title: '帖子收到新点赞',
          content: '你的帖子获得了更多关注',
          time: this.formatTime(new Date(Date.now() - 600000)), // 10分钟前
          isRead: false,
          postId: 'test2',
          likeCount: 5
        }
      ],
      2: [ // 收藏消息
        {
          id: 'favorite1',
          type: 'favorite',
          title: '情绪吃饭体检表 | 来自中医的5个灵魂拷问',
          content: '情绪吃饭体检表 | 来自中医的5个灵魂拷问，你中了几条？',
          time: this.formatTime(new Date(Date.now() - 86400000)), // 1天前
          isRead: true,
          postId: 'test1',
          favoriteCount: 1,
          // 详细帖子信息
          postTitle: '情绪吃饭体检表 | 来自中医的5个灵魂拷问',
          postContent: '是不是特别想吃某种特定口味？(比如：疯狂想吃辣→可能肝郁；只想吃甜的→可能脾虚) 是不是吃得很快，来不及细细品味？(情绪进食像完成任务，不是为了享受) 吃完之后是感到满足，还是更加后悔？',
          postImages: [],
          postTopics: ['#中医', '#情绪', '#饮食'],
          postLikeCount: 12,
          postCommentCount: 5,
          postAuthor: '赵医生',
          postCreatedAt: this.formatTime(new Date(Date.now() - 172800000))
        },
        {
          id: 'favorite2',
          type: 'favorite',
          title: '你不是饿，是心空了！中医解读',
          content: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
          time: this.formatTime(new Date(Date.now() - 172800000)), // 2天前
          isRead: true,
          postId: 'test2',
          favoriteCount: 1,
          // 详细帖子信息
          postTitle: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
          postContent: '愤怒伤肝，愤怒和压抑会导致"肝气郁结"，进而影响脾胃功能，让人本能地想通过辛辣、刺激、油腻的食物来"疏通"郁结，但反而加重了脾胃负担。',
          postImages: ['https://example.com/image1.jpg'],
          postTopics: ['#中医', '#情绪', '#养生'],
          postLikeCount: 8,
          postCommentCount: 3,
          postAuthor: '李医生',
          postCreatedAt: this.formatTime(new Date(Date.now() - 259200000))
        }
      ]
    };

    return testData[this.data.activeTab] || [];
  },

  // 根据类型获取消息
  getMessagesByType: async function (type) {
    const currentUser = getCurrentUser();
    const userProfile = await this.getUserProfile(currentUser.id);

    // 模拟不同类型的消息数据
    switch (type) {
      case 0: // 评论
        return await this.getCommentMessages(userProfile);
      case 1: // 点赞
        return await this.getLikeMessages(userProfile);
      case 2: // 收藏
        return await this.getFavoriteMessages(userProfile);
      default:
        return [];
    }
  },

  // 获取用户资料
  getUserProfile: async function (userId) {
    try {
      const AV = require('../../utils/leancloud.js').AV;
      const query = new AV.Query('UserProfile');
      query.equalTo('user', AV.Object.createWithoutData('_User', userId));
      const result = await query.first();
      return result ? result.toJSON() : null;
    } catch (error) {
      console.error('获取用户资料失败:', error);
      return null;
    }
  },

  // 获取评论消息
  getCommentMessages: async function (userProfile) {
    try {
      const AV = require('../../utils/leancloud.js').AV;
      const query = new AV.Query('ForumPost');
      query.equalTo('author', AV.Object.createWithoutData('UserProfile', userProfile.objectId));
      query.descending('createdAt');
      query.limit(this.data.pageSize);
      query.skip(this.data.page * this.data.pageSize);
      
      const posts = await query.find();
      
      return posts.map(post => {
        const postData = post.toJSON();
        return {
          id: postData.objectId,
          type: 'comment',
          title: `帖子收到新评论`,
          content: postData.content.length > 30 ? postData.content.substring(0, 30) + '...' : postData.content,
          time: this.formatTime(postData.createdAt),
          isRead: false,
          postId: postData.objectId,
          commentCount: postData.commentCount || 0,
          likeCount: postData.likeCount || 0
        };
      });
    } catch (error) {
      console.error('获取评论消息失败:', error);
      return [];
    }
  },

  // 获取点赞消息
  getLikeMessages: async function (userProfile) {
    try {
      const AV = require('../../utils/leancloud.js').AV;
      const query = new AV.Query('ForumPost');
      query.equalTo('author', AV.Object.createWithoutData('UserProfile', userProfile.objectId));
      query.greaterThan('likeCount', 0);
      query.descending('updatedAt');
      query.limit(this.data.pageSize);
      query.skip(this.data.page * this.data.pageSize);
      
      const posts = await query.find();
      
      return posts.map(post => {
        const postData = post.toJSON();
        return {
          id: postData.objectId,
          type: 'like',
          title: `帖子收到新点赞`,
          content: postData.content.length > 30 ? postData.content.substring(0, 30) + '...' : postData.content,
          time: this.formatTime(postData.updatedAt),
          isRead: false,
          postId: postData.objectId,
          likeCount: postData.likeCount || 0
        };
      });
    } catch (error) {
      console.error('获取点赞消息失败:', error);
      return [];
    }
  },

  // 获取收藏消息
  getFavoriteMessages: async function (userProfile) {
    try {
      const AV = require('../../utils/leancloud.js').AV;
      const currentUser = AV.User.current();
      
      if (!currentUser) {
        return [];
      }

      // 查询用户的收藏记录
      const query = new AV.Query('PostFavorite');
      query.equalTo('user', currentUser);
      query.include('post');
      query.descending('createdAt');
      query.limit(this.data.pageSize);
      query.skip(this.data.page * this.data.pageSize);
      
      const favorites = await query.find();
      
      return favorites.map(favorite => {
        const favoriteData = favorite.toJSON();
        const postData = favoriteData.post;
        
        return {
          id: favoriteData.objectId,
          type: 'favorite',
          title: postData.title || '我的收藏',
          content: postData.content || '无内容',
          time: this.formatTime(favoriteData.createdAt),
          isRead: true, // 收藏的帖子默认已读
          postId: postData.objectId,
          favoriteCount: 1,
          // 添加更多帖子信息
          postTitle: postData.title || '',
          postContent: postData.content || '',
          postImages: postData.images || [],
          postTopics: postData.topics || [],
          postLikeCount: postData.likeCount || 0,
          postCommentCount: postData.commentCount || 0,
          postAuthor: postData.author?.nickname || '匿名用户',
          postCreatedAt: this.formatTime(postData.createdAt)
        };
      });
    } catch (error) {
      console.error('获取收藏消息失败:', error);
      // 如果PostFavorite表不存在，返回空数组
      return [];
    }
  },

  // 格式化时间
  formatTime: function (dateString) {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
  },

  // 刷新数据
  refreshData: function () {
    this.setData({
      messages: [],
      page: 0,
      hasMore: true
    });
    this.loadMessages();
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.refreshData();
    wx.stopPullDownRefresh();
  },

  // 上拉加载更多
  onReachBottom: function () {
    this.loadMessages();
  },

  // 查看消息详情
  viewMessage: function (e) {
    const messageId = e.currentTarget.dataset.id;
    const message = this.data.messages.find(m => m.id === messageId);
    
    if (message && message.postId) {
      // 跳转到帖子详情页
      wx.navigateTo({
        url: `/pages/post-detail/post-detail?id=${message.postId}`
      });
    } else {
      wx.showToast({
        title: '消息详情',
        icon: 'none'
      });
    }
  },

  // 取消追踪帖子
  untrackPost: function (e) {
    const messageId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认取消追踪',
      content: '取消追踪后将不再收到该帖子的消息通知',
      success: (res) => {
        if (res.confirm) {
          // 从消息列表中移除
          const messages = this.data.messages.filter(m => m.id !== messageId);
          this.setData({ messages });
          
          wx.showToast({
            title: '已取消追踪',
            icon: 'success'
          });
        }
      }
    });
  },

  // 取消收藏
  removeFavorite: async function (e) {
    const messageId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认取消收藏',
      content: '取消收藏后该帖子将从收藏列表中移除',
      success: async (res) => {
        if (res.confirm) {
          try {
            // 从LeanCloud删除收藏记录
            const AV = require('../../utils/leancloud.js').AV;
            const currentUser = AV.User.current();
            
            if (currentUser) {
              const query = new AV.Query('PostFavorite');
              query.equalTo('objectId', messageId);
              const favorite = await query.first();
              
              if (favorite) {
                await favorite.destroy();
              }
            }
            
            // 从消息列表中移除
            const messages = this.data.messages.filter(m => m.id !== messageId);
            this.setData({ messages });
            
            wx.showToast({
              title: '已取消收藏',
              icon: 'success'
            });
            
            // 设置论坛页面刷新标记
            wx.setStorageSync('needRefreshForum', true);
          } catch (error) {
            console.error('取消收藏失败:', error);
            // 即使删除失败，也从列表中移除
            const messages = this.data.messages.filter(m => m.id !== messageId);
            this.setData({ messages });
            
            wx.showToast({
              title: '已取消收藏',
              icon: 'success'
            });
          }
        }
      }
    });
  },

  // 预览帖子图片
  previewPostImages: function (e) {
    const images = e.currentTarget.dataset.images;
    const index = e.currentTarget.dataset.index;
    
    if (images && images.length > 0) {
      wx.previewImage({
        current: images[index],
        urls: images
      });
    }
  },

  // 清空所有消息
  clearAllMessages: function () {
    wx.showModal({
      title: '确认清空',
      content: '清空后将无法恢复',
      success: (res) => {
        if (res.confirm) {
          this.setData({ messages: [] });
          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  // 加载用户信息
  loadUserInfo: async function () {
    try {
      const currentUser = getCurrentUser();
      if (!currentUser) {
        // 如果没有登录，显示默认信息
        this.setData({
          userInfo: { nickname: '游客', avatarChar: '游' },
          userPostCount: 0,
          userLikeCount: 0,
          userFavoriteCount: 0
        });
        return;
      }

      // 获取用户资料
      const userProfile = await this.getUserProfile(currentUser.id);
      
      if (userProfile) {
        // 计算头像字符
        const avatarChar = userProfile.nickname ? userProfile.nickname.charAt(0) : '用';
        
        this.setData({
          userInfo: {
            ...userProfile,
            avatarChar: avatarChar
          }
        });

        // 获取用户统计数据
        await this.loadUserStats(userProfile.objectId);
      } else {
        this.setData({
          userInfo: { nickname: '用户', avatarChar: '用' },
          userPostCount: 0,
          userLikeCount: 0,
          userFavoriteCount: 0
        });
      }
      
    } catch (error) {
      console.error('加载用户信息失败:', error);
      this.setData({
        userInfo: { nickname: '用户', avatarChar: '用' },
        userPostCount: 0,
        userLikeCount: 0,
        userFavoriteCount: 0
      });
    }
  },

  // 加载用户统计数据
  loadUserStats: async function (userProfileId) {
    try {
      const AV = require('../../utils/leancloud.js').AV;
      
      // 统计用户发帖数量
      const postQuery = new AV.Query('ForumPost');
      postQuery.equalTo('author', AV.Object.createWithoutData('UserProfile', userProfileId));
      const postCount = await postQuery.count();
      
      // 统计用户获得的点赞数
      const likeQuery = new AV.Query('PostLike');
      likeQuery.matchesQuery('post', new AV.Query('ForumPost').equalTo('author', AV.Object.createWithoutData('UserProfile', userProfileId)));
      const likeCount = await likeQuery.count();
      
      // 统计用户的收藏数
      const favoriteQuery = new AV.Query('PostFavorite');
      favoriteQuery.equalTo('user', AV.User.current());
      const favoriteCount = await favoriteQuery.count();
      
      this.setData({
        userPostCount: postCount,
        userLikeCount: likeCount,
        userFavoriteCount: favoriteCount
      });
      
    } catch (error) {
      console.error('加载用户统计失败:', error);
      // 使用默认值
      this.setData({
        userPostCount: 0,
        userLikeCount: 0,
        userFavoriteCount: 0
      });
    }
  },

  // 编辑个人资料
  editProfile: function () {
    wx.showModal({
      title: '编辑资料',
      content: '个人资料编辑功能正在开发中，敬请期待！',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 查看我的主页
  viewMyProfile: async function () {
    try {
      const currentUser = getCurrentUser();
      if (!currentUser) {
        wx.showToast({
          title: '请先登录',
          icon: 'error'
        });
        return;
      }

      const userProfile = await this.getUserProfile(currentUser.id);
      if (userProfile) {
        wx.navigateTo({
          url: `/pages/profile/profile?id=${userProfile.objectId}`
        });
      } else {
        wx.showToast({
          title: '用户信息不存在',
          icon: 'error'
        });
      }
    } catch (error) {
      console.error('跳转个人主页失败:', error);
      wx.showToast({
        title: '跳转失败',
        icon: 'error'
      });
    }
  }
});
