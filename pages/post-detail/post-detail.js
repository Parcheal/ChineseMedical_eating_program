// pages/post-detail/post-detail.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    postId: '',
    post: null,
    newComment: '',
    isSubmittingComment: false,
    comments: [],
    loadingComments: false,
    isFavorited: false, // 收藏状态
    isLiked: false, // 点赞状态
    loadingPost: true, // 帖子加载状态
    error: null // 错误信息
  },

  async onLoad(options) {
    this.setData({ postId: options.id || '' });
    await this.loadPost();
    await this.loadComments();
  },

  // 加载帖子详情
  async loadPost() {
    this.setData({ loadingPost: true, error: null });
    
    try {
      // 如果postId是测试数据，直接使用测试数据
      if (this.data.postId === 'test_own_post') {
        const currentUser = AV.User.current();
        this.setData({
          post: {
            id: 'test_own_post',
            title: '测试帖子 - 这是我发布的帖子',
            content: '这是一个测试帖子，用来测试自己发布的帖子是否会显示关注按钮。应该不会显示关注按钮。',
            images: [],
            topics: ['#测试', '#自己发布'],
            mentions: [],
            location: '测试地点',
            likeCount: 0,
            commentCount: 0,
            authorName: '我自己',
            authorId: currentUser ? currentUser.id : 'test_user',
            authorProfileId: 'test_profile',
            createdAt: this.formatTime(new Date()),
            isOwnPost: true
          }
        });
        return;
      }

      const query = new AV.Query('ForumPost');
      query.include('author');
      const post = await query.get(this.data.postId);
      const data = post.toJSON();

      // 检查是否为当前用户发布的帖子
      const currentUser = AV.User.current();
      const isOwnPost = currentUser && data.author?.user?.objectId === currentUser.id;

      this.setData({
        post: {
          id: data.objectId,
          title: data.title || '',
          content: data.content || '',
          images: (data.images || []).map(url => typeof url === 'string' ? url.replace('http://', 'https://') : url),
          topics: data.topics || [],
          mentions: data.mentions || [],
          location: data.location || '',
          likeCount: data.likeCount || 0,
          commentCount: data.commentCount || 0,
          authorName: data.author?.nickname || '用户',
          authorId: data.author?.user?.objectId || '',
          authorProfileId: data.author?.objectId || '',
          createdAt: this.formatTime(data.createdAt),
          isOwnPost: isOwnPost
        }
      });
      
      // 检查收藏状态和点赞状态
      await this.checkFavoriteStatus();
      await this.checkLikeStatus();
      
      this.setData({ loadingPost: false });
    } catch (e) {
      console.error('加载帖子详情失败:', e);
      
      // 如果是网络或数据库错误，提供一个测试帖子
      console.log('使用测试数据作为fallback');
      const currentUser = AV.User.current();
      this.setData({
        post: {
          id: 'fallback_post',
          title: '测试帖子 - 数据库连接失败时的示例',
          content: '这是一个备用测试帖子，当数据库连接失败时显示。你可以测试评论功能。',
          images: [],
          topics: ['#测试', '#备用数据'],
          mentions: [],
          location: '本地',
          likeCount: 5,
          commentCount: 3,
          authorName: '其他用户',
          authorId: 'other_user_id',
          authorProfileId: 'other_profile',
          createdAt: new Date().toLocaleString(),
          isOwnPost: false
        }
      });
      
      // 检查收藏状态和点赞状态
      try {
        await this.checkFavoriteStatus();
        await this.checkLikeStatus();
      } catch (statusError) {
        console.error('检查状态失败:', statusError);
        // 继续执行，不影响主流程
      }
      
      this.setData({ loadingPost: false });
    }
  },

  // 加载评论列表
  async loadComments() {
    if (!this.data.postId || this.data.postId === 'test_own_post' || this.data.postId === 'fallback_post') {
      // 为测试帖子添加模拟评论
      const mockComments = [
        {
          id: 'comment1',
          content: '这个帖子很有用！',
          authorName: '健康达人',
          authorAvatar: '/images/default-avatar.svg',
          createdAt: '2小时前'
        },
        {
          id: 'comment2', 
          content: '学到了很多，谢谢分享',
          authorName: '养生小白',
          authorAvatar: '/images/default-avatar.svg',
          createdAt: '1小时前'
        }
      ];
      this.setData({ comments: mockComments });
      return;
    }

    this.setData({ loadingComments: true });
    try {
      // 先尝试从PostComment表加载评论
      try {
        const query = new AV.Query('PostComment');
        query.equalTo('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        query.include('author');
        query.descending('createdAt');
        query.limit(50);
        
        const comments = await query.find();
        
        const formattedComments = comments.map(comment => {
          const data = comment.toJSON();
          return {
            id: data.objectId,
            content: data.content,
            authorName: data.author?.nickname || '用户',
            authorAvatar: '/images/default-avatar.svg',
            createdAt: this.formatTime(data.createdAt),
            likeCount: data.likeCount || 0
          };
        });
        
        this.setData({ comments: formattedComments });
        console.log('从PostComment表加载评论成功，数量:', formattedComments.length);
        
      } catch (commentError) {
        console.log('PostComment表不存在，使用本地存储:', commentError);
        
        // 如果PostComment表不存在，使用本地存储的评论
        const localComments = wx.getStorageSync(`comments_${this.data.postId}`) || [];
        this.setData({ comments: localComments });
      }
    } catch (e) {
      console.error('加载评论失败:', e);
      this.setData({ comments: [] });
    } finally {
      this.setData({ loadingComments: false });
    }
  },

  // 格式化时间显示
  formatTime(timeString) {
    const date = new Date(timeString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}/${month}/${day} ${hours}:${minutes}`;
  },

  // 输入评论内容
  onCommentInput(e) {
    const value = e.detail.value;
    console.log('评论输入:', value, '长度:', value.length, '是否有内容:', !!value.trim());
    this.setData({ 
      newComment: value
    });
  },

  // 提交评论
  async submitComment() {
    const content = this.data.newComment.trim();
    if (!content) {
      wx.showToast({ title: '请输入评论内容', icon: 'none' });
      return;
    }

    const user = AV.User.current();
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    this.setData({ isSubmittingComment: true });

    try {
      // 获取当前用户的UserProfile
      const profileQuery = new AV.Query('UserProfile');
      profileQuery.equalTo('user', user);
      const userProfile = await profileQuery.first();

      if (!userProfile) {
        wx.showToast({ title: '用户信息不完整', icon: 'none' });
        return;
      }

      // 尝试创建PostComment记录
      try {
        const comment = new AV.Object('PostComment');
        comment.set('content', content);
        comment.set('author', userProfile);
        comment.set('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        comment.set('likeCount', 0);
        await comment.save();
        
        console.log('评论保存到PostComment表成功');
        
        // 添加新评论到显示列表
        const newComment = {
          id: comment.id,
          content: content,
          authorName: userProfile.get('nickname') || user.get('nickName') || '用户',
          authorAvatar: user.get('avatarUrl') || '/images/default-avatar.svg',
          createdAt: '刚刚'
        };

        const updatedComments = [newComment, ...this.data.comments];
        
        // 更新帖子评论数
        const post = AV.Object.createWithoutData('ForumPost', this.data.postId);
        post.increment('commentCount', 1);
        await post.save();
        
        // 更新本地显示
        this.setData({ 
          newComment: '',
          comments: updatedComments,
          'post.commentCount': this.data.post.commentCount + 1
        });

        wx.showToast({ title: '评论成功', icon: 'success' });
        wx.setStorageSync('needRefreshForum', true);
        
      } catch (commentError) {
        console.log('PostComment表不存在，使用本地存储:', commentError);
        
        // 如果PostComment表不存在，使用本地存储
        const newComment = {
          id: Date.now().toString(),
          content: content,
          authorName: userProfile.get('nickname') || user.get('nickName') || '用户',
          authorAvatar: user.get('avatarUrl') || '/images/default-avatar.svg',
          createdAt: '刚刚'
        };

        const updatedComments = [newComment, ...this.data.comments];
        
        // 保存到本地存储
        wx.setStorageSync(`comments_${this.data.postId}`, updatedComments);
        
        // 更新帖子评论数
        const post = AV.Object.createWithoutData('ForumPost', this.data.postId);
        post.increment('commentCount', 1);
        await post.save();
        
        // 更新本地显示
        this.setData({ 
          newComment: '',
          comments: updatedComments,
          'post.commentCount': this.data.post.commentCount + 1
        });

        wx.showToast({ title: '评论成功', icon: 'success' });
        wx.setStorageSync('needRefreshForum', true);
      }
    } catch (e) {
      console.error('提交评论失败:', e);
      wx.showToast({ title: '评论失败', icon: 'none' });
    } finally {
      this.setData({ isSubmittingComment: false });
    }
  },

  // 点赞/取消点赞
  async toggleLike() {
    const user = AV.User.current();
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    // 显示操作中状态
    wx.showLoading({ title: '操作中...' });

    try {
      // 检查是否已经点赞
      const likeQuery = new AV.Query('PostLike');
      likeQuery.equalTo('user', user);
      likeQuery.equalTo('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
      const existingLike = await likeQuery.first();

      const post = AV.Object.createWithoutData('ForumPost', this.data.postId);

      if (existingLike) {
        // 取消点赞
        await existingLike.destroy();
        post.increment('likeCount', -1);
        await post.save();
        
        this.setData({ 
          'post.likeCount': Math.max(0, this.data.post.likeCount - 1),
          isLiked: false
        });
        
        wx.hideLoading();
        wx.showToast({ title: '已取消点赞', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      } else {
        // 添加点赞
        const like = new AV.Object('PostLike');
        like.set('user', user);
        like.set('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        await like.save();
        
        post.increment('likeCount', 1);
        await post.save();
        
        this.setData({ 
          'post.likeCount': this.data.post.likeCount + 1,
          isLiked: true
        });
        
        wx.hideLoading();
        wx.showToast({ title: '点赞成功', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      }
    } catch (e) {
      console.error('点赞操作失败:', e);
      // 无论什么错误，都尝试直接创建点赞记录
      try {
        console.log('尝试创建新的点赞记录...');
        const like = new AV.Object('PostLike');
        like.set('user', user);
        like.set('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        await like.save();
        
        const post = AV.Object.createWithoutData('ForumPost', this.data.postId);
        post.increment('likeCount', 1);
        await post.save();
        
        this.setData({ 
          'post.likeCount': this.data.post.likeCount + 1,
          isLiked: true
        });
        
        wx.hideLoading();
        wx.showToast({ title: '点赞成功', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      } catch (createError) {
        console.error('创建点赞失败:', createError);
        wx.hideLoading();
        wx.showToast({ title: '操作失败，请重试', icon: 'none' });
      }
    }
  },

  // 收藏功能
  async toggleFavorite() {
    const user = AV.User.current();
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.showToast({ title: '收藏成功', icon: 'success' });
  },

  // 分享功能 - 直接提示用户使用右上角菜单
  sharePost() {
    wx.showModal({
      title: '分享帖子',
      content: '请点击右上角的"..."按钮，选择分享到微信好友或朋友圈',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 分享给好友
  onShareAppMessage() {
    return {
      title: this.data.post?.title || this.data.post?.content?.slice(0, 30) + '...' || '分享帖子',
      path: `/pages/post-detail/post-detail?id=${this.data.postId}`,
      imageUrl: this.data.post?.images?.[0] || ''
    };
  },

  // 分享到朋友圈
  onShareTimeline() {
    return {
      title: this.data.post?.title || this.data.post?.content?.slice(0, 30) + '...' || '分享帖子',
      imageUrl: this.data.post?.images?.[0] || ''
    };
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index;
    wx.previewImage({
      current: this.data.post.images[index],
      urls: this.data.post.images
    });
  },

  // 进入作者主页
  goAuthorProfile() {
    const pid = this.data.post?.authorProfileId;
    if (pid) {
      wx.navigateTo({ url: `/pages/profile/profile?id=${pid}` });
    }
  },

  // 收藏/取消收藏功能
  async toggleFavorite() {
    const user = AV.User.current();
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    // 显示操作中状态
    wx.showLoading({ title: '操作中...' });

    try {
      const query = new AV.Query('PostFavorite');
      query.equalTo('user', user);
      query.equalTo('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
      const existingFavorite = await query.first();

      if (existingFavorite) {
        // 取消收藏
        await existingFavorite.destroy();
        this.setData({ isFavorited: false });
        wx.hideLoading();
        wx.showToast({ title: '已取消收藏', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      } else {
        // 添加收藏
        const favorite = new AV.Object('PostFavorite');
        favorite.set('user', user);
        favorite.set('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        await favorite.save();
        this.setData({ isFavorited: true });
        wx.hideLoading();
        wx.showToast({ title: '收藏成功', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      }
    } catch (e) {
      console.error('收藏操作失败:', e);
      // 无论什么错误，都尝试直接创建收藏记录
      try {
        console.log('尝试创建新的收藏记录...');
        const favorite = new AV.Object('PostFavorite');
        favorite.set('user', user);
        favorite.set('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
        await favorite.save();
        this.setData({ isFavorited: true });
        wx.hideLoading();
        wx.showToast({ title: '收藏成功', icon: 'success' });
        // 设置论坛页面刷新标记
        wx.setStorageSync('needRefreshForum', true);
      } catch (createError) {
        console.error('创建收藏失败:', createError);
        wx.hideLoading();
        wx.showToast({ title: '操作失败，请重试', icon: 'none' });
      }
    }
  },

  // 检查收藏状态
  async checkFavoriteStatus() {
    try {
      const user = AV.User.current();
      if (!user) return;

      const query = new AV.Query('PostFavorite');
      query.equalTo('user', user);
      query.equalTo('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
      const existingFavorite = await query.first();

      this.setData({ isFavorited: !!existingFavorite });
    } catch (e) {
      if (e.code === 101) {
        // PostFavorite表不存在，默认为未收藏状态
        console.log('PostFavorite表不存在，将在首次收藏时创建');
        this.setData({ isFavorited: false });
      } else {
        console.error('检查收藏状态失败:', e);
        this.setData({ isFavorited: false });
      }
    }
  },

  // 检查点赞状态
  async checkLikeStatus() {
    try {
      const user = AV.User.current();
      if (!user) return;

      const query = new AV.Query('PostLike');
      query.equalTo('user', user);
      query.equalTo('post', AV.Object.createWithoutData('ForumPost', this.data.postId));
      const existingLike = await query.first();

      this.setData({ isLiked: !!existingLike });
    } catch (e) {
      if (e.code === 101) {
        // PostLike表不存在，默认为未点赞状态
        console.log('PostLike表不存在，将在首次点赞时创建');
        this.setData({ isLiked: false });
      } else {
        console.error('检查点赞状态失败:', e);
        this.setData({ isLiked: false });
      }
    }
  },

  // 查看我的收藏
  goToMyFavorites() {
    wx.navigateTo({ url: '/pages/my-favorites/my-favorites' });
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.post.images || [];
    
    if (images.length > 0) {
      wx.previewImage({
        current: images[index],
        urls: images
      });
    }
  },

  // 分享帖子
  sharePost() {
    wx.showActionSheet({
      itemList: ['分享给朋友', '分享到朋友圈'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showToast({ title: '准备分享给朋友', icon: 'none' });
        } else if (res.tapIndex === 1) {
          wx.showToast({ title: '准备分享到朋友圈', icon: 'none' });
        }
      }
    });
  },

  // 分享给朋友
  onShareAppMessage() {
    return {
      title: this.data.post?.title || this.data.post?.content?.slice(0, 30) + '...' || '分享帖子',
      path: `/pages/post-detail/post-detail?id=${this.data.postId}`,
      imageUrl: this.data.post?.images?.[0] || ''
    };
  },

  // 分享到朋友圈
  onShareTimeline() {
    return {
      title: this.data.post?.title || this.data.post?.content?.slice(0, 30) + '...' || '分享帖子',
      query: `id=${this.data.postId}`,
      imageUrl: this.data.post?.images?.[0] || ''
    };
  }
});