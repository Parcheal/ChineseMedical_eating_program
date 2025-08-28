const AV = require('../../libs/av-core-min.js');

Page({
  data: {
    greetingText: '你好！',
    selectedMood: '',
    demo: {
      // 7天打卡完成度（0, 1/3, 2/3, 1）
      ringProgress: [1, 2/3, 1/3, 1, 0.8, 0.6, 0.5],
      // 折线图数据（0-100）
      mood: [10,60,30,45,55,65,52],
      diet: [20,25,50,45,30,70,80]
    }
  },

  onLoad() {
    this.initGreeting();
    this.loadSavedMood();
    this.initCanvases();
  },

  // 初始化欢迎语（优先 UserProfile.nickname 其次 _User.nickName）
  async initGreeting() {
    try {
      const currentUser = AV.User.current();
      let nick = '';
      if (currentUser) {
        // 取 _User 上的 nickName
        nick = currentUser.get('nickName') || '';

        // 再尝试从 UserProfile 中读取 nickname
        const query = new AV.Query('UserProfile');
        query.equalTo('user', currentUser);
        const profile = await query.first();
        if (profile && profile.get('nickname')) {
          nick = profile.get('nickname');
        }
      }
      this.setData({ greetingText: `你好！${nick || '用户'}` });
    } catch (e) {
      this.setData({ greetingText: '你好！用户' });
    }
  },

  // 读取本地已保存的心情
  loadSavedMood() {
    try {
      const value = wx.getStorageSync('home_selected_mood');
      if (value) this.setData({ selectedMood: value });
    } catch (e) {}
  },

  // 选择心情
  onSelectMood(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ selectedMood: value });
    try { wx.setStorageSync('home_selected_mood', value); } catch (e) {}
    wx.showToast({ title: '已记录心情', icon: 'success' });
  },

  // 记录上传入口（跳转到主页面已有上传逻辑）
  goRecord() {
    wx.switchTab({ url: '/pages/main/main' });
  },

  // 初始化并绘制两个画布
  async initCanvases() {
    // Rings
    const ringsQ = await wx.createSelectorQuery().select('#ringsCanvas').fields({ node: true, size: true }).exec();
    const ringsNode = ringsQ && ringsQ[0] && ringsQ[0].node;
    if (ringsNode) {
      const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      const ctx = ringsNode.getContext('2d');
      ringsNode.width = ringsQ[0].width * dpr;
      ringsNode.height = ringsQ[0].height * dpr;
      ctx.scale(dpr, dpr);
      this.drawRings(ctx, ringsQ[0].width, ringsQ[0].height, this.data.demo.ringProgress);
    }

    // Report
    const repQ = await wx.createSelectorQuery().select('#reportCanvas').fields({ node: true, size: true }).exec();
    const repNode = repQ && repQ[0] && repQ[0].node;
    if (repNode) {
      const dpr2 = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
      const ctx2 = repNode.getContext('2d');
      repNode.width = repQ[0].width * dpr2;
      repNode.height = repQ[0].height * dpr2;
      ctx2.scale(dpr2, dpr2);
      this.drawReport(ctx2, repQ[0].width, repQ[0].height, this.data.demo.mood, this.data.demo.diet);
    }
  },

  // 绘制 7 天同心圆进度
  drawRings(ctx, w, h, progressArr) {
    ctx.clearRect(0,0,w,h);
    const cx = w/2, cy = h/2, baseR = Math.min(w,h)/2 - 16;
    const days = 7;
    const samples = progressArr && progressArr.length===7 ? progressArr : [0,0,0,0,0,0,0];
    const colors = ['#0b4b3f','#145e52','#1b6f61','#2a8375','#3a9586','#5aa8a0','#9cc9c3'];
    ctx.lineCap = 'round';
    for (let i=0;i<days;i++) {
      const r = baseR - i* (baseR*0.12);
      // 底环
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(11,75,63,0.15)';
      ctx.lineWidth = 10;
      ctx.arc(cx, cy, r, 0, Math.PI*2);
      ctx.stroke();
      // 进度
      const p = Math.max(0, Math.min(1, samples[i]));
      ctx.beginPath();
      ctx.strokeStyle = colors[i%colors.length];
      ctx.lineWidth = 10;
      ctx.arc(cx, cy, r, -Math.PI/2, -Math.PI/2 + Math.PI*2*p);
      ctx.stroke();
    }
  },

  // 绘制一周心情/饮食折线图（示例数据）
  drawReport(ctx, w, h, mood, diet) {
    ctx.clearRect(0,0,w,h);
    const padding = 36;
    const chartW = w - padding*2;
    const chartH = h - padding*2 - 10;
    const ox = padding, oy = h - padding;
    // 0~100 范围
    mood = mood || [0,0,0,0,0,0,0];
    diet = diet || [0,0,0,0,0,0,0];

    // 网格
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    for (let i=0;i<=4;i++){
      const y = oy - chartH*i/4;
      ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox+chartW, y); ctx.stroke();
    }

    const drawSeries = (data, color) => {
      ctx.beginPath();
      data.forEach((v, idx)=>{
        const x = ox + chartW * idx / 6;
        const y = oy - chartH * (v/100);
        if (idx===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      // 圆点
      data.forEach((v, idx)=>{
        const x = ox + chartW * idx / 6;
        const y = oy - chartH * (v/100);
        ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.strokeStyle = color; ctx.arc(x,y,4,0,Math.PI*2); ctx.stroke();
      });
    };

    drawSeries(mood, '#0b4b3f');
    drawSeries(diet, '#d9718f');
  },

  // 刷新示例数据（随机生成），便于预览动效
  refreshDemo() {
    const rnd = () => Math.round(Math.random()*100);
    const mood = Array.from({length:7},rnd);
    const diet = Array.from({length:7},rnd);
    const ringProgress = Array.from({length:7}, () => [0, 1/3, 2/3, 1][Math.floor(Math.random()*4)]);
    this.setData({ 'demo.mood': mood, 'demo.diet': diet, 'demo.ringProgress': ringProgress }, () => {
      this.initCanvases();
    });
  }
});

