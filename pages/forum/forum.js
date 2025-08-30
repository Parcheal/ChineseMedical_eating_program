// pages/forum/forum.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    activeTab: 'latest', // 当前选中的标签：hot 或 latest，默认显示最新
    activeSubNav: 'square',
    currentBanner: 0, // 当前轮播图索引
    showRankingModal: false,
    rankingList: [],
    loadingRanking: false,
    showBackToTop: false, // 显示回到顶部按钮
    bannerImages: [
      // 中医养生主题轮播图
      'https://img02.mockplus.cn/rp/image/2025-08-26/c8853c40-8243-11f0-8399-3b8510ebba2c.png',
      'https://img02.mockplus.cn/rp/image/2025-08-26/065eaba0-8244-11f0-a935-4b7f4ddb0a49.png',
      'https://img02.mockplus.cn/rp/image/2025-08-26/0c3a4de0-8244-11f0-8399-3b8510ebba2c.png'
    ],
    // 状态缓存
    userLikesCache: new Set(),
    userFavoritesCache: new Set(),
    lastCacheTime: 0,
    posts: [
      {
        id: 1,
        author: '赵医生',
        avatar: '/images/avatar-zhao.jpg',
        time: '7.8',
        score: '7.8',
        title: '情绪吃饭体检表 | 来自中医的5个灵魂拷问，你中了几条？',
        content: '',
        checklist: [
          '是不是特别想吃某种特定口味？(比如：疯狂想吃辣→可能肝郁；只想吃甜的→可能脾虚)',
          '是不是吃得很快，来不及细细品味？(情绪进食像完成任务，不是为了享受)',
          '吃完之后是感到满足，还是更加后悔'
        ],
        likes: 1,
        comments: 2,
        favorites: 3,
        isLiked: false,
        isFavorited: false
      },
      {
        id: 2,
        author: '李医生',
        avatar: '/images/avatar-li.jpg',
        time: '7.18',
        score: '8.2',
        title: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
        content: '愤怒伤肝，愤怒和压抑会导致"肝气郁结"，进而影响脾胃功能，让人本能地想通过辛辣、刺激、油腻的食物来"疏通"郁结，但反而加重了脾胃负担。',
        checklist: [],
        likes: 5,
        comments: 8,
        favorites: 12,
        isLiked: false,
        isFavorited: false
      },
      {
        id: 3,
        author: '赵医生',
        avatar: '/images/avatar-zhao.jpg',
        time: '7.8',
        score: '7.8',
        title: '情绪吃饭体检表 | 来自中医的5个灵魂拷问，你中了几条？',
        content: '',
        checklist: [
          '是不是特别想吃某种特定口味？(比如：疯狂想吃辣→可能肝郁；只想吃甜的→可能脾虚)',
          '是不是吃得很快，来不及细细品味？(情绪进食像完成任务，不是为了享受)',
          '吃完之后是感到满足，还是更加后悔'
        ],
        likes: 1,
        comments: 2,
        favorites: 3,
        isLiked: false,
        isFavorited: false
      },
      {
        id: 4,
        author: '李医生',
        avatar: '/images/avatar-li.jpg',
        time: '7.18',
        score: '8.2',
        title: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
        content: '愤怒伤肝，愤怒和压抑会导致"肝气郁结"，进而影响脾胃功能，让人本能地想通过辛辣、刺激、油腻的食物来"疏通"郁结，但反而加重了脾胃负担。',
        checklist: [],
        likes: 5,
        comments: 8,
        favorites: 12,
        isLiked: false,
        isFavorited: false
      },
      {
        id: 'test_own_post',
        author: '我自己',
        avatar: '/images/default-avatar.svg',
        time: '刚刚',
        score: '9.0',
        title: '测试帖子 - 这是我发布的帖子',
        content: '这是一个测试帖子，用来测试自己发布的帖子是否会显示关注按钮。应该不会显示关注按钮。',
        topics: ['#测试', '#自己发布'],
        mentions: [],
        location: '测试地点',
        checklist: [],
        likes: 0,
        comments: 0,
        favorites: 0,
        isLiked: false,
        isFavorited: false,
        isOwnPost: true
      }
    ]
  },

  async onLoad() {
    console.log('论坛页面加载');
    // 清空静态数据，显示加载状态
    this.setData({ posts: [] });
    // 先刷新用户状态缓存
    await this.refreshUserStatusCache();
    // 然后加载帖子
    await this.loadLatestPosts(true);
    console.log('论坛页面数据加载完成，帖子数量:', this.data.posts.length);
  },

  onShow() {
    // 页面显示时检查是否需要刷新数据
    console.log('论坛页面显示');
    
    // 检查是否需要刷新数据
    const needRefresh = wx.getStorageSync('needRefreshForum');
    if (needRefresh) {
      wx.removeStorageSync('needRefreshForum');
      console.log('检测到需要刷新，重新加载帖子数据');
      
      // 返回本页时刷新，确保点赞状态同步
      if (this.data.activeTab === 'hot') {
        this.loadHotPosts(true);
      } else {
        this.loadLatestPosts(true);
      }
    }
  },

  // 跳转到消息页面
  goToMessage() {
    wx.navigateTo({
      url: '/pages/message/message'
    });
  },

  // 显示排行榜
  async goToRank(){
    console.log('显示排行榜');
    this.setData({
      activeSubNav: 'rank',
      activeTab: 'hot',
      showRankingModal: true,
      loadingRanking: true
    });
    await this.loadRanking();
  },

  // 隐藏排行榜
  hideRanking() {
    this.setData({ showRankingModal: false });
  },

  // 跳转到用户个人主页或个人中心
  async goToUserProfile(e) {
    console.log('头像被点击，事件对象:', e);
    const authorId = e.currentTarget.dataset.author;
    console.log('提取的作者ID:', authorId);
    
    if (!authorId) {
      console.error('未获取到作者ID，检查数据绑定');
      wx.showToast({
        title: '用户信息不存在',
        icon: 'error'
      });
      return;
    }

    // 检查用户是否登录
    const currentUser = AV.User.current();
    if (!currentUser) {
      console.log('用户未登录，提示先登录');
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }

    console.log('用户已登录，跳转到个人主页:', authorId);
    
    // 直接跳转到个人主页
    wx.navigateTo({
      url: `/pages/profile/profile?id=${authorId}`,
      success: (res) => {
        console.log('跳转成功:', res);
      },
      fail: (err) => {
        console.error('跳转失败:', err);
        wx.showToast({
          title: '跳转失败，请重试',
          icon: 'none'
        });
      }
    });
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

  // 加载饮食打卡排行榜
  async loadRanking() {
    try {
      console.log('正在加载MealRecord数据统计排行榜...');
      
      // 查询所有饮食记录
      const query = new AV.Query('MealRecord');
      query.include('userProfile');
      query.limit(1000); // 获取更多数据用于统计
      
      const mealRecords = await query.find();
      
      // 统计每个用户的饮食打卡次数
      const userStats = {};
      
      for (const record of mealRecords) {
        const data = record.toJSON();
        
        // 通过image的metaData获取用户ID
        const ownerId = data.image?.metaData?.owner;
        
        if (ownerId) {
          if (!userStats[ownerId]) {
            userStats[ownerId] = {
              userId: ownerId,
              checkinCount: 0,
              nickname: null
            };
          }
          userStats[ownerId].checkinCount++;
        }
      }
      
      // 获取用户详细信息
      const userIds = Object.keys(userStats);
      const rankingArray = [];
      
      for (const userId of userIds) {
        try {
          // 查询用户Profile信息
          const profileQuery = new AV.Query('UserProfile');
          profileQuery.equalTo('user', AV.Object.createWithoutData('_User', userId));
          const userProfile = await profileQuery.first();
          
          if (userProfile) {
            const profileData = userProfile.toJSON();
            rankingArray.push({
              nickname: profileData.nickname || '用户',
              checkinCount: userStats[userId].checkinCount
            });
          }
        } catch (error) {
          console.log(`获取用户${userId}信息失败:`, error);
          // 如果获取用户信息失败，使用默认信息
          rankingArray.push({
            nickname: `用户${userId.substr(-4)}`,
            checkinCount: userStats[userId].checkinCount
          });
        }
      }
      
      // 合并相同昵称的用户打卡次数
      const mergedRanking = {};
      rankingArray.forEach(item => {
        if (mergedRanking[item.nickname]) {
          mergedRanking[item.nickname] += item.checkinCount;
        } else {
          mergedRanking[item.nickname] = item.checkinCount;
        }
      });
      
      // 转换为数组并按打卡次数排序，取前10名
      const sortedRanking = Object.entries(mergedRanking)
        .map(([nickname, checkinCount]) => ({ nickname, checkinCount }))
        .sort((a, b) => b.checkinCount - a.checkinCount)
        .slice(0, 10);
      
      console.log('排行榜数据:', sortedRanking);
      this.setData({ 
        rankingList: sortedRanking,
        loadingRanking: false
      });
      
    } catch (e) {
      console.error('加载排行榜失败:', e);
      // 如果查询失败，使用备用模拟数据
      const fallbackData = [
        { nickname: '宁宁', checkinCount: 3 },
        { nickname: 'pjx', checkinCount: 2 },
        { nickname: 'Athose', checkinCount: 1 }
      ];
      this.setData({ 
        rankingList: fallbackData,
        loadingRanking: false
      });
      wx.showToast({ title: '使用离线数据', icon: 'none' });
    }
  },

  // 轮播图切换事件
  onBannerChange(e) {
    this.setData({
      currentBanner: e.detail.current
    });
  },

  // 上一张图片
  prevBanner() {
    const current = this.data.currentBanner;
    const total = this.data.bannerImages.length;
    const prev = current === 0 ? total - 1 : current - 1;
    this.setData({
      currentBanner: prev
    });
  },

  // 下一张图片
  nextBanner() {
    const current = this.data.currentBanner;
    const total = this.data.bannerImages.length;
    const next = current === total - 1 ? 0 : current + 1;
    this.setData({
      currentBanner: next
    });
  },

  // 切换标签
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab
    });
    
    // 根据标签加载不同的数据
    if (tab === 'hot') {
      this.loadHotPosts();
    } else {
      this.loadLatestPosts();
    }
  },

  // 显示发帖界面
  showAddPost() {
    wx.navigateTo({
      url: '/pages/post/post'
    });
  },

  // 查看帖子详情
  viewPost(e) {
    const postId = e.currentTarget.dataset.id;
    console.log('查看帖子详情, ID:', postId);
    wx.navigateTo({ url: `/pages/post-detail/post-detail?id=${postId}` });
  },

  // 点赞功能 - 与数据库同步
  async toggleLike(e) {
    console.log('点赞按钮被点击，事件对象:', e);
    const postId = String(e.currentTarget.dataset.id);
    console.log('提取的帖子ID:', postId);
    
    const user = AV.User.current();
    
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    console.log('论坛页面点赞操作, 帖子ID:', postId);
    
    // 显示操作中状态
    wx.showLoading({ title: '操作中...' });

    try {
      // 检查是否已经点赞
      const likeQuery = new AV.Query('PostLike');
      likeQuery.equalTo('user', user);
      likeQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', postId));
      const existingLike = await likeQuery.first();

      const post = AV.Object.createWithoutData('ForumPost', postId);
      let newLikeCount;
      let isLiked;

      if (existingLike) {
        // 取消点赞
        await existingLike.destroy();
        post.increment('likeCount', -1);
        await post.save();
        isLiked = false;
        
        // 获取更新后的点赞数
        const updatedPost = await post.fetch();
        newLikeCount = Math.max(0, updatedPost.get('likeCount') || 0);
        
        wx.hideLoading();
        wx.showToast({ title: '已取消点赞', icon: 'success' });
      } else {
        // 添加点赞
        const like = new AV.Object('PostLike');
        like.set('user', user);
        like.set('post', AV.Object.createWithoutData('ForumPost', postId));
        await like.save();
        
        post.increment('likeCount', 1);
        await post.save();
        isLiked = true;
        
        // 获取更新后的点赞数
        const updatedPost = await post.fetch();
        newLikeCount = updatedPost.get('likeCount') || 1;
        
        wx.hideLoading();
        wx.showToast({ title: '点赞成功', icon: 'success' });
      }

      // 更新本地状态
      const posts = this.data.posts.map(p => {
        if (String(p.id) === postId) {
          return {
            ...p,
            isLiked: isLiked,
            likes: newLikeCount
          };
        }
        return p;
      });
      
      // 更新缓存
      const newLikesCache = new Set(this.data.userLikesCache);
      if (isLiked) {
        newLikesCache.add(postId);
      } else {
        newLikesCache.delete(postId);
      }
      
      this.setData({ 
        posts, 
        userLikesCache: newLikesCache 
      });
      
      // 设置论坛页面刷新标记
      wx.setStorageSync('needRefreshForum', true);
      
    } catch (e) {
      console.error('论坛页面点赞操作失败:', e);
      wx.hideLoading();
      
      // 如果是PostLike表不存在，尝试创建
      if (e.code === 101) {
        try {
          const like = new AV.Object('PostLike');
          like.set('user', user);
          like.set('post', AV.Object.createWithoutData('ForumPost', postId));
          await like.save();
          
          const post = AV.Object.createWithoutData('ForumPost', postId);
          post.increment('likeCount', 1);
          await post.save();
          
          // 获取更新后的点赞数
          const updatedPost = await post.fetch();
          const newLikeCount = updatedPost.get('likeCount') || 1;
          
          // 更新本地状态
          const posts = this.data.posts.map(p => {
            if (String(p.id) === postId) {
              return {
                ...p,
                isLiked: true,
                likes: newLikeCount
              };
            }
            return p;
          });
          
          this.setData({ posts });
          wx.showToast({ title: '点赞成功', icon: 'success' });
          
        } catch (createError) {
          console.error('创建点赞失败:', createError);
          wx.showToast({ title: '操作失败，请重试', icon: 'none' });
        }
      } else {
        wx.showToast({ title: '操作失败，请重试', icon: 'none' });
      }
    }
  },

  // 评论功能已移除 - 用户需要进入帖子详情页进行评论

  // 收藏功能 - 与数据库同步
  async toggleFavorite(e) {
    console.log('收藏按钮被点击，事件对象:', e);
    const postId = String(e.currentTarget.dataset.id);
    console.log('提取的帖子ID:', postId);
    
    const user = AV.User.current();
    
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    console.log('论坛页面收藏操作, 帖子ID:', postId);
    
    // 显示操作中状态
    wx.showLoading({ title: '操作中...' });

    try {
      // 检查是否已经收藏
      const favoriteQuery = new AV.Query('PostFavorite');
      favoriteQuery.equalTo('user', user);
      favoriteQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', postId));
      const existingFavorite = await favoriteQuery.first();

      let isFavorited;

      if (existingFavorite) {
        // 取消收藏
        await existingFavorite.destroy();
        isFavorited = false;
        
        wx.hideLoading();
        wx.showToast({ title: '已取消收藏', icon: 'success' });
      } else {
        // 添加收藏
        const favorite = new AV.Object('PostFavorite');
        favorite.set('user', user);
        favorite.set('post', AV.Object.createWithoutData('ForumPost', postId));
        await favorite.save();
        isFavorited = true;
        
        wx.hideLoading();
        wx.showToast({ title: '收藏成功', icon: 'success' });
      }

      // 更新本地状态
      const posts = this.data.posts.map(p => {
        if (String(p.id) === postId) {
          return {
            ...p,
            isFavorited: isFavorited,
            favorites: isFavorited ? p.favorites + 1 : Math.max(0, p.favorites - 1)
          };
        }
        return p;
      });
      
      // 更新缓存
      const newFavoritesCache = new Set(this.data.userFavoritesCache);
      if (isFavorited) {
        newFavoritesCache.add(postId);
      } else {
        newFavoritesCache.delete(postId);
      }
      
      this.setData({ 
        posts, 
        userFavoritesCache: newFavoritesCache 
      });
      
      // 设置论坛页面刷新标记
      wx.setStorageSync('needRefreshForum', true);
      
    } catch (e) {
      console.error('论坛页面收藏操作失败:', e);
      wx.hideLoading();
      
      // 如果是PostFavorite表不存在，尝试创建
      if (e.code === 101) {
        try {
          const favorite = new AV.Object('PostFavorite');
          favorite.set('user', user);
          favorite.set('post', AV.Object.createWithoutData('ForumPost', postId));
          await favorite.save();
          
          // 更新本地状态
          const posts = this.data.posts.map(p => {
            if (String(p.id) === postId) {
              return {
                ...p,
                isFavorited: true,
                favorites: p.favorites + 1
              };
            }
            return p;
          });
          
          this.setData({ posts });
          wx.showToast({ title: '收藏成功', icon: 'success' });
          
        } catch (createError) {
          console.error('创建收藏失败:', createError);
          wx.showToast({ title: '操作失败，请重试', icon: 'none' });
        }
      } else {
        wx.showToast({ title: '操作失败，请重试', icon: 'none' });
      }
    }
  },

  // 加载热门帖子（按 likeCount 排序）
  async loadHotPosts(reset = true) {
    try {
      const query = new AV.Query('ForumPost');
      query.descending('likeCount');
      query.limit(20);
      query.include('author');
      const list = await query.find();
      const posts = await this.formatPostsWithUserStatus(list);
      const merged = reset ? posts : [...this.data.posts, ...posts];
      // 去重，避免相同 id 重复导致 wx:key 警告
      const dedup = [];
      const seen = new Set();
      for (const it of merged) {
        const key = String(it.id);
        if (!seen.has(key)) { seen.add(key); dedup.push(it); }
      }
      this.setData({ posts: dedup });
    } catch (e) {
      console.error('加载热门帖子失败:', e);
    }
  },

  // 加载最新帖子（按 createdAt 排序）
  async loadLatestPosts(reset = true) {
    try {
      console.log('开始从数据库加载最新帖子...');
      const query = new AV.Query('ForumPost');
      query.descending('createdAt');
      query.limit(20);
      query.include('author');
      const list = await query.find();
      console.log(`从数据库获取到 ${list.length} 个帖子`);
      
      const posts = await this.formatPostsWithUserStatus(list);
      console.log('格式化后的帖子数据:', posts.map(p => ({ id: p.id, author: p.author, authorId: p.authorId })));
      
      const merged = reset ? posts : [...this.data.posts, ...posts];
      const dedup = [];
      const seen = new Set();
      for (const it of merged) {
        const key = String(it.id);
        if (!seen.has(key)) { seen.add(key); dedup.push(it); }
      }
      
      console.log(`最终设置 ${dedup.length} 个帖子到页面`);
      this.setData({ posts: dedup });
    } catch (e) {
      console.error('加载最新帖子失败:', e);
      console.log('数据库加载失败，使用静态数据作为备用');
      // 如果数据库加载失败，保持原有的静态数据
    }
  },

  // 批量处理帖子并获取用户状态（优化版，减少API请求）
  async formatPostsWithUserStatus(postList) {
    const user = AV.User.current();
    if (!user || !postList.length) {
      // 如果没有登录用户，直接格式化帖子，不查询状态
      return postList.map(p => this.formatPostBasic(p, false, false));
    }

    try {
      const postIds = postList.map(p => p.id);
      const now = Date.now();
      
      // 如果缓存超过5分钟，重新获取
      if (now - this.data.lastCacheTime > 5 * 60 * 1000) {
        await this.refreshUserStatusCache();
      }
      
      // 使用缓存的状态
      return postList.map(p => {
        const isLiked = this.data.userLikesCache.has(p.id);
        const isFavorited = this.data.userFavoritesCache.has(p.id);
        return this.formatPostBasic(p, isLiked, isFavorited);
      });
      
    } catch (error) {
      console.error('批量处理帖子状态失败:', error);
      // 如果批量查询失败，返回不含状态的帖子
      return postList.map(p => this.formatPostBasic(p, false, false));
    }
  },

  // 刷新用户状态缓存
  async refreshUserStatusCache() {
    const user = AV.User.current();
    if (!user) return;

    try {
      // 批量查询用户的点赞状态
      let userLikes = [];
      try {
        const likeQuery = new AV.Query('PostLike');
        likeQuery.equalTo('user', user);
        likeQuery.limit(1000);
        userLikes = await likeQuery.find();
      } catch (error) {
        console.log('刷新点赞状态缓存失败:', error);
      }
      
      // 批量查询用户的收藏状态
      let userFavorites = [];
      try {
        const favoriteQuery = new AV.Query('PostFavorite');
        favoriteQuery.equalTo('user', user);
        favoriteQuery.limit(1000);
        userFavorites = await favoriteQuery.find();
      } catch (error) {
        console.log('刷新收藏状态缓存失败:', error);
      }
      
      // 更新缓存
      const likedPostIds = new Set(userLikes.map(like => like.get('post').id));
      const favoritedPostIds = new Set(userFavorites.map(fav => fav.get('post').id));
      
      this.setData({
        userLikesCache: likedPostIds,
        userFavoritesCache: favoritedPostIds,
        lastCacheTime: Date.now()
      });
      
      console.log(`缓存刷新完成：点赞${likedPostIds.size}个，收藏${favoritedPostIds.size}个`);
      
    } catch (error) {
      console.error('刷新用户状态缓存失败:', error);
    }
  },

  // 格式化单个帖子的基本信息（不进行数据库查询）
  formatPostBasic(p, isLiked = false, isFavorited = false) {
    const data = p.toJSON();
    const imgs = Array.isArray(data.images) ? data.images.map(u => (typeof u === 'string' ? u.replace('http://', 'https://') : u)) : [];
    
    const formattedPost = {
      id: data.objectId,
      author: data.author?.nickname || '用户',
      authorId: data.author?.objectId || '', // 添加作者ID用于跳转
      avatar: '/images/default-avatar.svg',
      time: this.formatTime(data.createdAt),
      score: (data.likeCount || 0).toString(),
      title: data.title || (data.content || '').slice(0, 30) + '...',
      content: data.content || '',
      images: imgs,
      topics: data.topics || [],
      mentions: data.mentions || [],
      location: data.location || '',
      checklist: [],
      likes: data.likeCount || 0,
      comments: data.commentCount || 0,
      favorites: 0,
      isLiked: isLiked,
      isFavorited: isFavorited
    };
    
    console.log('格式化帖子:', { 
      id: formattedPost.id, 
      author: formattedPost.author, 
      authorId: formattedPost.authorId,
      originalAuthor: data.author 
    });
    
    return formattedPost;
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

  // 列表图片预览
  previewPostImage(e){
    const postIndex = e.currentTarget.dataset.postIndex;
    const imgIndex = e.currentTarget.dataset.imgIndex;
    const post = this.data.posts[postIndex];
    if (!post || !post.images || !post.images.length) return;
    wx.previewImage({ current: post.images[imgIndex], urls: post.images });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadLatestPosts(true).finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 页面滚动监听
  onPageScroll(e) {
    const scrollTop = e.scrollTop;
    const showBackToTop = scrollTop > 500; // 滚动超过500px显示按钮
    
    if (showBackToTop !== this.data.showBackToTop) {
      this.setData({ showBackToTop });
    }
  },

  // 回到顶部
  backToTop() {
    wx.pageScrollTo({
      scrollTop: 0,
      duration: 300
    });
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.activeTab === 'hot') {
      this.loadHotPosts(false);
    } else {
      this.loadLatestPosts(false);
    }
  }
});
