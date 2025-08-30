// scripts/checkLeanCloudSchema.js
// 查询LeanCloud现有的数据结构

const AV = require('leancloud-storage');

// LeanCloud配置
const config = {
  appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
  appKey: 'uyZERsgcLRLRikQXbNXbIieo',
  masterKey: 'Gb90nk1jivZby9yxxl023fPN',
  serverURL: 'https://jgtt3gyc.lc-cn-n1-shared.com'
};

// 初始化LeanCloud
AV.init(config);

// 查询特定表的数据结构
async function getClassStructure(className) {
  try {
    console.log(`\n=== 查询 ${className} 表结构 ===`);
    
    // 尝试查询表数据来了解结构
    const query = new AV.Query(className);
    const results = await query.limit(1).find({ useMasterKey: true });
    
    if (results.length > 0) {
      const sample = results[0];
      const data = sample.toJSON();
      
      console.log(`${className} 表字段结构：`);
      console.log(JSON.stringify(data, null, 2));
      
      // 获取字段类型信息
      console.log(`\n${className} 表字段类型分析：`);
      for (const [key, value] of Object.entries(data)) {
        if (key === 'objectId' || key === 'createdAt' || key === 'updatedAt') {
          console.log(`- ${key}: ${typeof value} (系统字段)`);
        } else if (value && typeof value === 'object' && value.__type) {
          console.log(`- ${key}: ${value.__type} (Pointer类型)`);
        } else {
          console.log(`- ${key}: ${typeof value} (${Array.isArray(value) ? 'Array' : typeof value})`);
        }
      }
      
      return data;
    } else {
      console.log(`${className} 表存在但没有数据`);
      return null;
    }
    
  } catch (error) {
    if (error.code === 401) {
      console.log(`${className} 表需要MasterKey认证或不存在`);
    } else {
      console.log(`${className} 表查询失败：`, error.message);
    }
    return null;
  }
}

// 查询表数据统计
async function getClassStats(className) {
  try {
    console.log(`\n=== 查询 ${className} 数据统计 ===`);
    
    const query = new AV.Query(className);
    const count = await query.count({ useMasterKey: true });
    console.log(`${className} 表记录数：${count}`);
    
    if (count > 0) {
      // 获取前几条数据作为示例
      const results = await query.limit(3).find({ useMasterKey: true });
      console.log(`\n${className} 表前3条数据示例：`);
      results.forEach((item, index) => {
        const data = item.toJSON();
        console.log(`记录 ${index + 1}:`, JSON.stringify(data, null, 2));
      });
    }
    
    return count;
  } catch (error) {
    if (error.code === 401) {
      console.log(`${className} 表需要MasterKey认证或不存在`);
    } else {
      console.log(`${className} 表统计查询失败：`, error.message);
    }
    return 0;
  }
}

// 尝试创建测试数据来了解表结构
async function testCreateData(className) {
  try {
    console.log(`\n=== 测试创建 ${className} 数据 ===`);
    
    // 根据表名创建不同的测试数据
    let testData = {};
    
    switch (className) {
      case '_User':
        testData = {
          username: 'test_user',
          email: 'test@example.com',
          nickname: '测试用户'
        };
        break;
      case 'UserProfile':
        testData = {
          nickname: '测试用户',
          avatar: 'https://example.com/avatar.jpg',
          age: 25,
          gender: 'male'
        };
        break;
      case 'MealRecord':
        testData = {
          mealType: 'breakfast',
          foodItems: ['粥', '包子'],
          mood: 'happy',
          timestamp: new Date()
        };
        break;
      case 'ForumPost':
        testData = {
          content: '测试帖子内容',
          category: 'health',
          likeCount: 0,
          commentCount: 0
        };
        break;
      case 'Message':
        testData = {
          type: 'comment',
          content: '测试消息',
          isRead: false,
          count: 1
        };
        break;
      case 'PostFollow':
        testData = {
          // 这个表需要关联其他表的数据
        };
        break;
      default:
        testData = {
          testField: 'test_value'
        };
    }
    
    // 尝试创建对象来了解表结构
    const TestClass = AV.Object.extend(className);
    const testObject = new TestClass(testData);
    
    console.log(`尝试创建 ${className} 测试数据：`);
    console.log(JSON.stringify(testData, null, 2));
    
    // 注意：这里不会真正保存，只是测试结构
    console.log(`${className} 表结构测试完成`);
    
  } catch (error) {
    console.log(`${className} 表结构测试失败：`, error.message);
  }
}

// 主函数
async function main() {
  try {
    console.log('开始查询LeanCloud数据结构...\n');
    console.log('注意：如果出现认证错误，说明表不存在或需要权限');
    console.log('这是正常的，我们可以根据现有情况来创建需要的表\n');
    
    // 尝试查询已知的表
    const knownClasses = ['_User', 'UserProfile', 'MealRecord', 'ForumPost', 'HealthCheckin', 'EmotionRecord', 'WeeklyChallenge'];
    
    for (const className of knownClasses) {
      try {
        await getClassStructure(className);
        await getClassStats(className);
        await testCreateData(className);
      } catch (error) {
        console.log(`${className} 表查询失败：`, error.message);
      }
    }
    
    console.log('\n=== 查询完成 ===');
    console.log('\n根据查询结果，我们可以确定需要创建哪些表');
    console.log('如果大部分表都不存在，我们可以按照之前的指南来创建');
    
  } catch (error) {
    console.error('查询失败：', error);
  }
}

// 如果直接运行此脚本
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getClassStructure,
    getClassStats,
    testCreateData,
    main
  };
}

// 在Node.js环境中运行
if (typeof window === 'undefined') {
  main();
}
