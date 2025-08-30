// pages/my-favorites/my-favorites.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    favorites: [],
    loading: false,
    noMore: false
  },

  onLoad() {
    this.loadFavorites();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadFavorites();
  },

  async loadFavorites() {
    const user = AV.User.current();
    if (!user) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const query = new AV.Query('PostFavorite');
      query.equalTo('user', user);
      query.include('post');
      query.include('post.author');
      query.descending('createdAt');
      query.limit(20);

      const favorites = await query.find();
      
      const formattedFavorites = favorites.map(favorite => {
        const favoriteData = favorite.toJSON();
        const post = favoriteData.post;
        
        return {
          favoriteId: favoriteData.objectId,
          postId: post.objectId,
          title: post.title || post.content?.substring(0, 30) + '...',
          content: post.content || '',
          authorName: post.author?.nickname || '用户',
          createdAt: new Date(post.createdAt).toLocaleDateString(),
          favoriteTime: new Date(favoriteData.createdAt).toLocaleDateString(),
          images: post.images || [],
          likeCount: post.likeCount || 0,
          commentCount: post.commentCount || 0
        };
      });

      this.setData({ 
        favorites: formattedFavorites,
        noMore: favorites.length < 20
      });

    } catch (e) {
      console.error('加载收藏失败:', e);
      if (e.code === 101) {
        // PostFavorite表不存在
        console.log('PostFavorite表不存在，显示空状态');
        this.setData({ favorites: [], noMore: true });
      } else {
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    } finally {
      this.setData({ loading: false });
    }
  },

  // 跳转到帖子详情
  goToPost(e) {
    const postId = e.currentTarget.dataset.postId;
    wx.navigateTo({
      url: `/pages/post-detail/post-detail?id=${postId}`
    });
  },

  // 取消收藏
  async removeFavorite(e) {
    const favoriteId = e.currentTarget.dataset.favoriteId;
    const index = e.currentTarget.dataset.index;

    wx.showModal({
      title: '确认操作',
      content: '确定要取消收藏这篇帖子吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const favorite = AV.Object.createWithoutData('PostFavorite', favoriteId);
            await favorite.destroy();
            
            // 从列表中移除
            const favorites = this.data.favorites;
            favorites.splice(index, 1);
            this.setData({ favorites });
            
            wx.showToast({ title: '已取消收藏', icon: 'success' });
          } catch (e) {
            console.error('取消收藏失败:', e);
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadFavorites().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 跳转到论坛
  goToForum() {
    wx.switchTab({ url: '/pages/forum/forum' });
  }
});
