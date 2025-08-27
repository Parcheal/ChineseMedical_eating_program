// pages/forum/forum.js
const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    currentUser: null,
    userProfile: null,
    posts: [], // 帖子列表
    categories: ['全部', '美食', '心得', '技巧'], // 分类标签
    selectedCategory: '全部',
    loading: false,
    loadingMore: false,
    hasMore: true,
    page: 0,
    pageSize: 10,
    showPostModal: false,
    newPost: {
      content: '',
      images: [],
      category: '美食'
    },
    isPublishing: false
  },

  onLoad(options) {
    // 检查用户登录状态
    const currentUser = AV.User.current();
    if (!currentUser) {
      wx.redirectTo({
        url: '/pages/index/index'
      });
      return;
    }

    this.setData({
      currentUser: currentUser
    });

    // 检查是否从分享进入，需要定位到特定帖子
    if (options.postId) {
      this.targetPostId = options.postId;
      console.log('📍 通过分享进入，目标帖子ID:', options.postId);
    }

    // 加载用户资料和帖子列表
    this.loadUserProfile();
    this.loadPosts();
  },

  onShow() {
    // 页面显示时刷新数据
    if (this.data.currentUser) {
      this.refreshPosts();
    }
  },

  // 加载用户资料
  async loadUserProfile() {
    try {
      const query = new AV.Query('UserProfile');
      query.equalTo('user', this.data.currentUser);
      const profile = await query.first();
      
      this.setData({
        userProfile: profile
      });
    } catch (error) {
      console.error('加载用户资料失败:', error);
    }
  },

  // 加载帖子列表
  async loadPosts(reset = false) {
    if (this.data.loading || (this.data.loadingMore && !reset)) {
      return;
    }

    const isFirstLoad = reset || this.data.page === 0;
    
    this.setData({
      loading: isFirstLoad,
      loadingMore: !isFirstLoad
    });

    try {
      const query = new AV.Query('ForumPost');
      
      // 分类筛选
      if (this.data.selectedCategory !== '全部') {
        query.equalTo('category', this.data.selectedCategory);
      }
      
      query.include('author');
      query.descending('createdAt');
      query.limit(this.data.pageSize);
      
      if (!reset) {
        query.skip(this.data.page * this.data.pageSize);
      }
      
      const posts = await query.find();
      const formattedPosts = posts.map(post => {
        try {
          return this.formatPost(post);
        } catch (formatError) {
          console.error('❌ 格式化帖子失败:', post.id, formatError);
          // 返回一个基本的帖子结构，确保不会中断整个列表
          return {
            id: post.id || 'unknown',
            content: post.get('content') || '内容加载失败',
            images: [],
            imageGridClass: '',
            category: post.get('category') || '未知',
            likeCount: post.get('likeCount') || 0,
            commentCount: post.get('commentCount') || 0,
            isLiked: false,
            createdAt: post.createdAt || new Date(),
            timeAgo: '未知时间',
            author: {
              id: '',
              nickname: '匿名用户',
              avatarUrl: '',
              constitution: ''
            }
          };
        }
      }).filter(post => post !== null); // 过滤掉null值
      
      let newPosts;
      let newPage;
      
      if (reset) {
        newPosts = formattedPosts;
        newPage = 1;
      } else {
        newPosts = this.data.posts.concat(formattedPosts);
        newPage = this.data.page + 1;
      }

      this.setData({
        posts: newPosts,
        page: newPage,
        hasMore: posts.length === this.data.pageSize,
        loading: false,
        loadingMore: false
      });

    } catch (error) {
      console.error('加载帖子失败:', error);
      
      // 如果是表不存在的错误（404）或其他数据库相关错误，设为空数组
      if (error.code === 101 || error.message.includes("doesn't exists") || error.message.includes('404')) {
        console.log('📝 ForumPost表不存在或为空，显示空状态');
        this.setData({
          posts: [],
          hasMore: false,
          loading: false,
          loadingMore: false
        });
      } else {
        // 其他网络错误才显示错误提示
        console.warn('🌐 网络或其他错误:', error);
        
        // 如果是因为图片处理错误，不影响帖子显示，只记录日志
        if (error.message && error.message.includes('图片')) {
          console.log('📸 图片处理错误，但继续显示帖子');
          // 不显示错误提示，让用户可以看到文字内容
        } else {
          wx.showToast({
            title: '加载失败，请稍后重试',
            icon: 'none'
          });
        }
      }
      
      // 确保总是重置加载状态
      this.setData({
        loading: false,
        loadingMore: false
      });
    }
  },

  // 格式化帖子数据
  formatPost(post) {
    const author = post.get('author');
    const rawImages = post.get('images') || [];
    
    // 处理图片URL，确保使用HTTPS（简化验证逻辑）
    const images = rawImages
      .filter(imageUrl => imageUrl && typeof imageUrl === 'string' && imageUrl.trim())
      .map(imageUrl => {
        let processedUrl = imageUrl.trim();
        
        // 确保使用HTTPS
        if (processedUrl.startsWith('http://')) {
          processedUrl = processedUrl.replace('http://', 'https://');
        }
        
        // 简化验证：只要是http开头的URL就认为有效
        if (processedUrl.startsWith('http://') || processedUrl.startsWith('https://')) {
          return processedUrl;
        } else {
          console.error('❌ 图片URL格式无效:', processedUrl);
          return null;
        }
      })
      .filter(url => url !== null);
    
    // 调试日志
    if (rawImages.length > 0 && images.length === 0) {
      console.warn(`⚠️ 帖子 ${post.id}: ${rawImages.length}张原始图片处理后为空`);
    }
    
    // 根据图片数量确定网格类名
    let imageGridClass = '';
    if (images.length === 1) {
      imageGridClass = 'single-image';
    } else if (images.length === 2) {
      imageGridClass = 'two-images';
    } else if (images.length === 3) {
      imageGridClass = 'three-images';
    } else if (images.length > 3) {
      imageGridClass = 'multi-images'; // 超过3张图片的样式
    }
    
    // 获取作者头像，确保使用HTTPS
    let authorAvatarUrl = '';
    if (author && author.get('user') && author.get('user').get('avatarUrl')) {
      const rawAvatarUrl = author.get('user').get('avatarUrl');
      if (rawAvatarUrl && typeof rawAvatarUrl === 'string') {
        authorAvatarUrl = rawAvatarUrl.replace('http://', 'https://');
        // 使用正则表达式验证头像URL（微信小程序兼容）
        const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
        if (!urlPattern.test(authorAvatarUrl)) {
          console.warn('⚠️ 无效的头像URL格式:', rawAvatarUrl);
          authorAvatarUrl = ''; // 设为空，使用默认头像
        }
      }
    }
    
    return {
      id: post.id,
      content: post.get('content') || '',
      images: images,
      imageGridClass: imageGridClass,
      category: post.get('category') || '美食',
      likeCount: post.get('likeCount') || 0,
      commentCount: post.get('commentCount') || 0,
      isLiked: false, // TODO: 检查当前用户是否已点赞
      createdAt: post.createdAt,
      timeAgo: this.formatTimeAgo(post.createdAt),
      author: {
        id: author ? author.id : '',
        nickname: author ? (author.get('nickname') || '匿名用户') : '匿名用户',
        avatarUrl: authorAvatarUrl || '',
        constitution: author ? author.get('constitution') : ''
      }
    };
  },

  // 刷新帖子列表
  async refreshPosts() {
    console.log('🔄 开始刷新帖子列表...');
    
    this.setData({
      page: 0,
      posts: [],
      hasMore: true,
      loading: true
    });
    
    try {
      await this.loadPosts(true);
      console.log('✅ 帖子列表刷新完成');
    } catch (error) {
      console.error('❌ 刷新帖子列表失败:', error);
      // 刷新失败时不显示错误提示，静默处理
      // 用户通常期望刷新是快速且无感知的
    }
  },

  // 切换分类
  switchCategory(e) {
    const { category } = e.currentTarget.dataset;
    if (category === this.data.selectedCategory) {
      return;
    }

    this.setData({
      selectedCategory: category,
      page: 0,
      posts: [],
      hasMore: true
    });

    this.loadPosts(true);
  },

  // 显示发帖模态框
  showPublishModal() {
    if (!this.data.userProfile) {
      wx.showModal({
        title: '提示',
        content: '请先完善个人资料后再发帖',
        showCancel: false,
        success: () => {
          wx.switchTab({
            url: '/pages/user-info/user-info'
          });
        }
      });
      return;
    }

    this.setData({
      showPostModal: true,
      newPost: {
        content: '',
        images: [],
        category: '美食'
      }
    });
  },

  // 关闭发帖模态框
  closePublishModal() {
    this.setData({
      showPostModal: false
    });
  },

  // 输入帖子内容
  handlePostInput(e) {
    this.setData({
      'newPost.content': e.detail.value
    });
  },

  // 选择帖子分类
  selectPostCategory(e) {
    const { category } = e.currentTarget.dataset;
    this.setData({
      'newPost.category': category
    });
  },

  // 选择图片
  chooseImages() {
    const maxImages = 9;
    const currentImages = this.data.newPost.images.length;
    
    if (currentImages >= maxImages) {
      wx.showToast({
        title: `最多选择${maxImages}张图片`,
        icon: 'none'
      });
      return;
    }

    wx.chooseMedia({
      count: maxImages - currentImages,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = res.tempFiles.map(file => file.tempFilePath);
        this.setData({
          'newPost.images': this.data.newPost.images.concat(newImages)
        });
      }
    });
  },

  // 删除图片
  removeImage(e) {
    const { index } = e.currentTarget.dataset;
    const images = this.data.newPost.images.slice();
    images.splice(index, 1);
    this.setData({
      'newPost.images': images
    });
  },

  // 预览图片
  previewImage(e) {
    const { url, index } = e.currentTarget.dataset;
    const urls = e.currentTarget.dataset.urls || [url];
    
    wx.previewImage({
      current: url,
      urls: urls
    });
  },

  // 发布帖子
  async publishPost() {
    const { content, images, category } = this.data.newPost;
    
    if (!content.trim() && images.length === 0) {
      wx.showToast({
        title: '请输入内容或选择图片',
        icon: 'none'
      });
      return;
    }

    if (this.data.isPublishing) {
      return;
    }

    this.setData({
      isPublishing: true
    });

    wx.showLoading({
      title: '发布中...'
    });

    try {
      // 上传图片，确保每个图片有唯一的文件名
      const uploadedImages = [];
      for (let i = 0; i < images.length; i++) {
        const imagePath = images[i];
        // 生成唯一的文件名，包含时间戳和随机数
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substr(2, 9);
        const fileName = `forum_${timestamp}_${i}_${randomSuffix}.jpg`;
        
        console.log(`📸 正在上传第${i + 1}张图片:`, fileName);
        
        const file = new AV.File(fileName, {
          blob: {
            uri: imagePath,
          },
        });
        
        try {
          const uploadedFile = await file.save();
          const imageUrl = uploadedFile.get('url');
          
          // 确保URL是HTTPS格式
          const httpsUrl = imageUrl.replace('http://', 'https://');
          uploadedImages.push(httpsUrl);
          
          console.log(`✅ 第${i + 1}张图片上传成功:`, httpsUrl);
        } catch (uploadError) {
          console.error(`❌ 第${i + 1}张图片上传失败:`, uploadError);
          // 如果某张图片上传失败，继续上传其他图片
          continue;
        }
      }

      console.log(`📸 成功上传 ${uploadedImages.length}/${images.length} 张图片`);

      // 创建帖子
      const ForumPost = AV.Object.extend('ForumPost');
      const post = new ForumPost();
      
      post.set('content', content.trim());
      post.set('images', uploadedImages); // 使用上传成功的图片URL数组
      post.set('category', category);
      post.set('author', this.data.userProfile);
      post.set('likeCount', 0);
      post.set('commentCount', 0);

      const savedPost = await post.save();
      console.log('📝 帖子保存成功:', savedPost.id);

      wx.hideLoading();
      wx.showToast({
        title: '发布成功！',
        icon: 'success'
      });

      // 关闭模态框并刷新列表
      this.setData({
        showPostModal: false,
        newPost: {
          content: '',
          images: [],
          category: '美食'
        }
      });

      // 刷新帖子列表，确保新发布的内容能立即显示
      await this.refreshPosts();
      console.log('🔄 帖子列表已刷新');

    } catch (error) {
      wx.hideLoading();
      console.error('发布帖子失败:', error);
      
      let errorMessage = '发布失败，请稍后重试';
      if (error.code === 413) {
        errorMessage = '图片文件过大，请选择小于5MB的图片';
      } else if (error.code === 141) {
        errorMessage = '网络连接失败，请检查网络后重试';
      } else if (error.message && error.message.includes('图片上传')) {
        errorMessage = '图片上传失败，请重试';
      }
      
      wx.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 3000
      });
    } finally {
      this.setData({
        isPublishing: false
      });
    }
  },

  // 点赞/取消点赞
  async toggleLike(e) {
    const { postId } = e.currentTarget.dataset;
    
    if (!this.data.currentUser || !this.data.userProfile) {
      wx.showToast({
        title: '请先完善个人资料',
        icon: 'none'
      });
      return;
    }

    try {
      // 查找帖子
      const query = new AV.Query('ForumPost');
      const post = await query.get(postId);
      
      if (!post) {
        wx.showToast({
          title: '帖子不存在',
          icon: 'none'
        });
        return;
      }

      // 获取当前点赞数
      const currentLikeCount = post.get('likeCount') || 0;
      
      // 检查是否已点赞（这里简化处理，实际应该维护点赞关系表）
      const posts = this.data.posts;
      const postIndex = posts.findIndex(p => p.id === postId);
      
      if (postIndex === -1) return;
      
      const currentPost = posts[postIndex];
      const isLiked = currentPost.isLiked;
      
      // 更新点赞状态
      const newLikeCount = isLiked ? Math.max(0, currentLikeCount - 1) : currentLikeCount + 1;
      
      // 更新数据库
      post.set('likeCount', newLikeCount);
      await post.save();
      
      // 更新本地状态
      const updatedPosts = posts.slice();
      updatedPosts[postIndex] = Object.assign({}, currentPost, {
        isLiked: !isLiked,
        likeCount: newLikeCount
      });
      
      this.setData({
        posts: updatedPosts
      });
      
      wx.showToast({
        title: isLiked ? '取消点赞' : '点赞成功',
        icon: 'success',
        duration: 1000
      });
      
    } catch (error) {
      console.error('点赞操作失败:', error);
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      });
    }
  },

  // 评论帖子
  commentPost(e) {
    const { postId } = e.currentTarget.dataset;
    
    if (!this.data.currentUser || !this.data.userProfile) {
      wx.showToast({
        title: '请先完善个人资料',
        icon: 'none'
      });
      return;
    }
    
    // 显示评论输入框
    wx.showModal({
      title: '发表评论',
      placeholderText: '说点什么吧...',
      editable: true,
      success: async (res) => {
        if (res.confirm && res.content && res.content.trim()) {
          await this.addComment(postId, res.content.trim());
        }
      }
    });
  },

  // 添加评论
  async addComment(postId, content) {
    try {
      wx.showLoading({
        title: '发布中...'
      });

      // 查找帖子
      const query = new AV.Query('ForumPost');
      const post = await query.get(postId);
      
      if (!post) {
        wx.showToast({
          title: '帖子不存在',
          icon: 'none'
        });
        return;
      }

      // 创建评论记录（这里简化，实际应该创建Comment表）
      const currentCommentCount = post.get('commentCount') || 0;
      post.set('commentCount', currentCommentCount + 1);
      await post.save();

      // 更新本地状态
      const posts = this.data.posts;
      const postIndex = posts.findIndex(p => p.id === postId);
      
      if (postIndex !== -1) {
        const updatedPosts = posts.slice();
        updatedPosts[postIndex] = Object.assign({}, updatedPosts[postIndex], {
          commentCount: currentCommentCount + 1
        });
        
        this.setData({
          posts: updatedPosts
        });
      }

      wx.hideLoading();
      wx.showToast({
        title: '评论成功',
        icon: 'success'
      });

    } catch (error) {
      wx.hideLoading();
      console.error('评论失败:', error);
      wx.showToast({
        title: '评论失败',
        icon: 'none'
      });
    }
  },

  // 分享帖子
  sharePost(e) {
    const { postId } = e.currentTarget.dataset;
    
    // 找到对应的帖子
    const post = this.data.posts.find(p => p.id === postId);
    if (!post) {
      wx.showToast({
        title: '帖子不存在',
        icon: 'none'
      });
      return;
    }

    // 设置分享信息
    this.sharePostData = {
      title: post.content ? `${post.author.nickname}的分享：${post.content.substring(0, 20)}...` : `${post.author.nickname}在养生圈分享了动态`,
      path: `/pages/forum/forum?postId=${postId}`,
      imageUrl: post.images.length > 0 ? post.images[0] : ''
    };

    // 显示分享选项
    wx.showActionSheet({
      itemList: ['分享给微信好友', '复制内容'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 分享给朋友 - 提示用户使用右上角分享
          wx.showModal({
            title: '分享到微信',
            content: '请点击右上角的"..."按钮，选择"转发"来分享这个帖子给朋友',
            showCancel: false,
            confirmText: '知道了'
          });
        } else if (res.tapIndex === 1) {
          // 复制链接
          wx.setClipboardData({
            data: `养生圈精彩内容：${post.content}`,
            success: () => {
              wx.showToast({
                title: '已复制到剪贴板',
                icon: 'success'
              });
            }
          });
        }
      }
    });
  },

  // 格式化时间显示
  formatTimeAgo(date) {
    if (!date) return '';
    
    const now = new Date();
    const diff = now - new Date(date);
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      if (days === 1) return '昨天';
      if (days < 7) return `${days}天前`;
      return new Date(date).toLocaleDateString('zh-CN', { 
        month: 'short', 
        day: 'numeric' 
      });
    } else if (hours > 0) {
      return `${hours}小时前`;
    } else if (minutes > 0) {
      return `${minutes}分钟前`;
    } else {
      return '刚刚';
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.refreshPosts();
    wx.stopPullDownRefresh();
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) {
      this.loadPosts();
    }
  },

  // 图片加载成功
  onImageLoad(e) {
    const imageUrl = e.currentTarget.dataset.url;
    console.log('✅ 图片加载成功:', imageUrl);
    
    // 可以在这里添加图片加载成功后的处理逻辑
    // 比如移除加载状态、统计等
  },

  // 图片加载错误处理
  onImageError(e) {
    const imageUrl = e.currentTarget.dataset.url;
    const imageDetail = e.detail;
    
    console.error('❌ 图片加载失败:', {
      url: imageUrl,
      detail: imageDetail,
      errMsg: imageDetail?.errMsg || '未知错误'
    });
    
    // 尝试修复常见的图片加载问题
    if (imageUrl) {
      // 检查是否是HTTPS问题
      if (imageUrl.startsWith('http://')) {
        console.log('🔄 尝试转换为HTTPS重新加载...');
        const httpsUrl = imageUrl.replace('http://', 'https://');
        
        // 更新当前图片的src为HTTPS版本
        const currentTarget = e.currentTarget;
        if (currentTarget && currentTarget.src !== httpsUrl) {
          currentTarget.src = httpsUrl;
          return;
        }
      }
      
      // 记录失败的图片URL，用于调试
      if (!this.failedImages) {
        this.failedImages = new Set();
      }
      this.failedImages.add(imageUrl);
      
      // 显示默认占位图或隐藏图片
      const currentTarget = e.currentTarget;
      if (currentTarget) {
        // 可以设置一个默认的占位图
        // currentTarget.src = '/images/image-placeholder.png';
        
        // 或者隐藏失败的图片
        currentTarget.style.display = 'none';
        
        // 在图片容器中显示错误信息
        const imageContainer = currentTarget.parentNode;
        if (imageContainer && !imageContainer.querySelector('.image-error-text')) {
          const errorText = document.createElement('div');
          errorText.className = 'image-error-text';
          errorText.textContent = '图片加载失败';
          errorText.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #999;
            font-size: 24rpx;
            text-align: center;
          `;
          imageContainer.appendChild(errorText);
        }
      }
    }
    
    // 提示用户网络可能有问题（仅在失败图片较多时）
    if (this.failedImages && this.failedImages.size >= 3) {
      wx.showToast({
        title: '图片加载较慢，请检查网络',
        icon: 'none',
        duration: 2000
      });
      // 重置计数器
      this.failedImages.clear();
    }
  },

  // 分享小程序
  onShareAppMessage() {
    // 如果有设置分享的帖子数据，使用帖子数据
    if (this.sharePostData) {
      const shareData = this.sharePostData;
      this.sharePostData = null; // 清除分享数据
      return shareData;
    }
    
    // 默认分享
    return {
      title: '养生圈 - 分享健康饮食心得',
      path: '/pages/forum/forum'
    };
  }
});
