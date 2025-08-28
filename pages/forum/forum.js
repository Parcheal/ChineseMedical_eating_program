// pages/forum/forum.js
Page({
  data: {
    activeTab: 'hot', // 当前选中的标签：hot 或 latest
    bannerImages: [
      // 轮播图片，这里使用占位图，你可以替换为真实图片
      'https://via.placeholder.com/750x400/f5f3ec/666666?text=养生圈轮播图1',
      'https://via.placeholder.com/750x400/e8f5e8/666666?text=养生圈轮播图2',
      'https://via.placeholder.com/750x400/f0f8ff/666666?text=养生圈轮播图3'
    ],
    posts: [
      {
        id: 1,
        author: '赵医生',
        avatar: 'https://via.placeholder.com/60x60/f0f0f0/999999?text=赵',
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
        favorites: 3
      },
      {
        id: 2,
        author: '李医生',
        avatar: 'https://via.placeholder.com/60x60/f0f0f0/999999?text=李',
        time: '7.18',
        score: '8.2',
        title: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
        content: '愤怒伤肝，愤怒和压抑会导致"肝气郁结"，进而影响脾胃功能，让人本能地想通过辛辣、刺激、油腻的食物来"疏通"郁结，但反而加重了脾胃负担。',
        checklist: [],
        likes: 5,
        comments: 8,
        favorites: 12
      },
      {
        id: 3,
        author: '赵医生',
        avatar: 'https://via.placeholder.com/60x60/f0f0f0/999999?text=赵',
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
        favorites: 3
      },
      {
        id: 4,
        author: '李医生',
        avatar: 'https://via.placeholder.com/60x60/f0f0f0/999999?text=李',
        time: '7.18',
        score: '8.2',
        title: '你不是饿，是心空了！中医解读：情绪如何"绑架"了你的胃',
        content: '愤怒伤肝，愤怒和压抑会导致"肝气郁结"，进而影响脾胃功能，让人本能地想通过辛辣、刺激、油腻的食物来"疏通"郁结，但反而加重了脾胃负担。',
        checklist: [],
        likes: 5,
        comments: 8,
        favorites: 12
      }
    ]
  },

  onLoad() {
    console.log('论坛页面加载');
  },

  onShow() {
    // 页面显示时的逻辑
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
    wx.showToast({
      title: '发帖功能开发中',
      icon: 'none'
    });
  },

  // 查看帖子详情
  viewPost(e) {
    const postId = e.currentTarget.dataset.id;
    wx.showToast({
      title: `查看帖子 ${postId}`,
      icon: 'none'
    });
  },

  // 加载热门帖子
  loadHotPosts() {
    // 这里可以调用API获取热门帖子
    console.log('加载热门帖子');
  },

  // 加载最新帖子
  loadLatestPosts() {
    // 这里可以调用API获取最新帖子
    console.log('加载最新帖子');
  },

  // 下拉刷新
  onPullDownRefresh() {
    // 刷新帖子列表
    setTimeout(() => {
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '刷新成功',
        icon: 'success'
      });
    }, 1000);
  },

  // 上拉加载更多
  onReachBottom() {
    // 加载更多帖子
    console.log('加载更多帖子');
  }
});
