// scripts/exportLeanCloudSchema.js
// 导出LeanCloud现有表的schema结构

const fs = require('fs');
const path = require('path');
const https = require('https');

// LeanCloud配置
const config = {
  appId: 'jgtT3GyCqPeWTIDfNKaNsLyO-gzGzoHsz',
  masterKey: 'Gb90nk1jivZby9yxxl023fPN',
  serverURL: 'jgtT3GyCqPeWTIDfNKaNsLyO.lc-cn-n1-shared.com'
};

// 发送HTTP请求
function makeRequest(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: config.serverURL,
      port: 443,
      path: `/1.1${path}`,
      method: method,
      headers: {
        'X-LC-Id': config.appId,
        'X-LC-Key': config.masterKey,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          resolve({ error: data });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.end();
  });
}

// 查询表的数据结构
async function getClassSchema(className) {
  try {
    console.log(`查询 ${className} 表结构...`);
    
    // 查询表数据来了解结构
    const response = await makeRequest(`/classes/${className}?limit=5`);
    
    if (response.results && response.results.length > 0) {
      const sample = response.results[0];
      
      // 分析字段类型
      const fields = {};
      for (const [key, value] of Object.entries(sample)) {
        if (key === 'objectId' || key === 'createdAt' || key === 'updatedAt') {
          fields[key] = {
            type: 'system',
            description: '系统字段'
          };
        } else if (value && typeof value === 'object' && value.__type) {
          fields[key] = {
            type: 'pointer',
            targetClass: value.className || 'Unknown',
            description: '关联对象'
          };
        } else if (Array.isArray(value)) {
          fields[key] = {
            type: 'array',
            description: '数组类型'
          };
        } else {
          fields[key] = {
            type: typeof value,
            description: '数据字段'
          };
        }
      }
      
      return {
        className,
        recordCount: response.count || response.results.length,
        fields,
        sampleData: sample
      };
    } else {
      return {
        className,
        recordCount: 0,
        fields: {},
        sampleData: null
      };
    }
    
  } catch (error) {
    console.log(`${className} 表查询失败：`, error.message);
    return {
      className,
      recordCount: 0,
      fields: {},
      sampleData: null,
      error: error.message
    };
  }
}

// 导出schema到JSON文件
async function exportSchema() {
  try {
    console.log('开始导出LeanCloud schema...\n');
    
    // 已知的表列表（从你的控制台截图看到的）
    const knownClasses = [
      '_Conversation',
      '_File', 
      '_Followee',
      '_Follower',
      '_FriendshipRequest',
      '_Installation',
      '_Role',
      '_User',
      'EmotionRecord',
      'ForumPost',
      'HealthCheckin',
      'MealRecord',
      'UserProfile',
      'WeeklyChallenge'
    ];
    
    const schema = {
      exportTime: new Date().toISOString(),
      appId: config.appId,
      masterKey: config.masterKey,
      serverURL: config.serverURL,
      classes: {}
    };
    
    // 查询每个表的结构
    for (const className of knownClasses) {
      const classSchema = await getClassSchema(className);
      schema.classes[className] = classSchema;
    }
    
    // 保存到文件
    const outputPath = path.join(__dirname, '..', 'leancloud_schema_export.json');
    fs.writeFileSync(outputPath, JSON.stringify(schema, null, 2), 'utf8');
    
    console.log(`\n✅ Schema导出完成！`);
    console.log(`文件保存到：${outputPath}`);
    
    // 显示统计信息
    console.log('\n=== 导出统计 ===');
    let totalRecords = 0;
    let totalFields = 0;
    
    for (const [className, classInfo] of Object.entries(schema.classes)) {
      if (classInfo.recordCount > 0) {
        console.log(`${className}: ${classInfo.recordCount} 条记录, ${Object.keys(classInfo.fields).length} 个字段`);
        totalRecords += classInfo.recordCount;
        totalFields += Object.keys(classInfo.fields).length;
      }
    }
    
    console.log(`总计: ${totalRecords} 条记录, ${totalFields} 个字段`);
    
    return schema;
    
  } catch (error) {
    console.error('导出失败：', error);
    return null;
  }
}

// 生成Markdown格式的schema文档
function generateMarkdownSchema(schema) {
  let markdown = `# LeanCloud Schema 文档\n\n`;
  markdown += `**导出时间**: ${schema.exportTime}\n`;
  markdown += `**应用ID**: ${schema.appId}\n\n`;
  
  markdown += `## 数据表概览\n\n`;
  
  for (const [className, classInfo] of Object.entries(schema.classes)) {
    if (classInfo.recordCount > 0) {
      markdown += `### ${className}\n\n`;
      markdown += `- **记录数**: ${classInfo.recordCount}\n`;
      markdown += `- **字段数**: ${Object.keys(classInfo.fields).length}\n\n`;
      
      if (Object.keys(classInfo.fields).length > 0) {
        markdown += `#### 字段结构\n\n`;
        markdown += `| 字段名 | 类型 | 描述 |\n`;
        markdown += `|--------|------|------|\n`;
        
        for (const [fieldName, fieldInfo] of Object.entries(classInfo.fields)) {
          const type = fieldInfo.type === 'pointer' ? `Pointer<${fieldInfo.targetClass}>` : fieldInfo.type;
          markdown += `| ${fieldName} | ${type} | ${fieldInfo.description} |\n`;
        }
        markdown += `\n`;
      }
      
      if (classInfo.sampleData) {
        markdown += `#### 示例数据\n\n`;
        markdown += `\`\`\`json\n${JSON.stringify(classInfo.sampleData, null, 2)}\n\`\`\`\n\n`;
      }
    }
  }
  
  return markdown;
}

// 主函数
async function main() {
  try {
    const schema = await exportSchema();
    
    if (schema) {
      // 生成Markdown文档
      const markdown = generateMarkdownSchema(schema);
      const markdownPath = path.join(__dirname, '..', 'leancloud_schema_documentation.md');
      fs.writeFileSync(markdownPath, markdown, 'utf8');
      
      console.log(`\n📄 Markdown文档已生成：${markdownPath}`);
      console.log('\n🎉 导出完成！你现在有了：');
      console.log('1. JSON格式的完整schema文件');
      console.log('2. Markdown格式的文档');
      console.log('3. 所有表的字段结构和示例数据');
    }
    
  } catch (error) {
    console.error('执行失败：', error);
  }
}

// 如果直接运行此脚本
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    getClassSchema,
    exportSchema,
    generateMarkdownSchema,
    main
  };
}

// 在Node.js环境中运行
if (typeof window === 'undefined') {
  main();
}
