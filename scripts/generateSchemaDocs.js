// scripts/generateSchemaDocs.js
// 基于手动创建的schema生成文档

const fs = require('fs');
const path = require('path');

// 读取schema文件
const schemaPath = path.join(__dirname, '..', 'leancloud_schema_export.json');
const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

// 生成Markdown格式的schema文档
function generateMarkdownSchema(schema) {
  let markdown = `# LeanCloud Schema 文档\n\n`;
  markdown += `**导出时间**: ${schema.exportTime}\n`;
  markdown += `**应用ID**: ${schema.appId}\n\n`;
  
  markdown += `## 📊 数据表概览\n\n`;
  markdown += `| 表名 | 记录数 | 描述 |\n`;
  markdown += `|------|--------|------|\n`;
  
  for (const [className, classInfo] of Object.entries(schema.classes)) {
    if (classInfo.recordCount > 0) {
      markdown += `| ${className} | ${classInfo.recordCount} | ${classInfo.description} |\n`;
    }
  }
  
  markdown += `\n## 📋 详细表结构\n\n`;
  
  for (const [className, classInfo] of Object.entries(schema.classes)) {
    if (classInfo.recordCount > 0) {
      markdown += `### ${className}\n\n`;
      markdown += `**描述**: ${classInfo.description}\n`;
      markdown += `**记录数**: ${classInfo.recordCount}\n`;
      markdown += `**字段数**: ${Object.keys(classInfo.fields).length}\n\n`;
      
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
  
  // 添加统计信息
  if (schema.summary) {
    markdown += `## 📈 统计信息\n\n`;
    markdown += `- **总表数**: ${schema.summary.totalClasses}\n`;
    markdown += `- **总记录数**: ${schema.summary.totalRecords}\n`;
    markdown += `- **活跃表数**: ${schema.summary.activeClasses}\n`;
    markdown += `- **系统表数**: ${schema.summary.systemClasses}\n`;
    markdown += `- **自定义表数**: ${schema.summary.customClasses}\n\n`;
  }
  
  // 添加使用建议
  markdown += `## 💡 使用建议\n\n`;
  markdown += `### 消息功能相关表\n`;
  markdown += `- **ForumPost**: 论坛帖子，用于消息页面的帖子动态\n`;
  markdown += `- **UserProfile**: 用户资料，用于显示用户信息\n`;
  markdown += `- **_User**: 系统用户表，用于用户认证\n\n`;
  
  markdown += `### 需要创建的表\n`;
  markdown += `根据消息页面功能需求，还需要创建以下表：\n`;
  markdown += `- **Message**: 消息通知表\n`;
  markdown += `- **PostFollow**: 帖子关注表\n\n`;
  
  markdown += `### 索引建议\n`;
  markdown += `- ForumPost表：author + createdAt (复合索引)\n`;
  markdown += `- Message表：recipient + type + createdAt (复合索引)\n`;
  markdown += `- PostFollow表：user + post (唯一索引)\n\n`;
  
  return markdown;
}

// 生成简化的schema文件
function generateSimplifiedSchema() {
  const simplified = {
    exportTime: schema.exportTime,
    appId: schema.appId,
    activeClasses: {}
  };
  
  for (const [className, classInfo] of Object.entries(schema.classes)) {
    if (classInfo.recordCount > 0) {
      simplified.activeClasses[className] = {
        recordCount: classInfo.recordCount,
        description: classInfo.description,
        fields: classInfo.fields
      };
    }
  }
  
  return simplified;
}

// 主函数
function main() {
  try {
    console.log('开始生成schema文档...\n');
    
    // 生成Markdown文档
    const markdown = generateMarkdownSchema(schema);
    const markdownPath = path.join(__dirname, '..', 'leancloud_schema_documentation.md');
    fs.writeFileSync(markdownPath, markdown, 'utf8');
    
    // 生成简化schema
    const simplified = generateSimplifiedSchema();
    const simplifiedPath = path.join(__dirname, '..', 'leancloud_schema_simplified.json');
    fs.writeFileSync(simplifiedPath, JSON.stringify(simplified, null, 2), 'utf8');
    
    console.log('✅ 文档生成完成！');
    console.log(`📄 Markdown文档：${markdownPath}`);
    console.log(`📄 简化Schema：${simplifiedPath}`);
    
    // 显示统计信息
    console.log('\n=== 生成统计 ===');
    let totalRecords = 0;
    let activeClasses = 0;
    
    for (const [className, classInfo] of Object.entries(schema.classes)) {
      if (classInfo.recordCount > 0) {
        console.log(`${className}: ${classInfo.recordCount} 条记录`);
        totalRecords += classInfo.recordCount;
        activeClasses++;
      }
    }
    
    console.log(`\n总计: ${activeClasses} 个活跃表, ${totalRecords} 条记录`);
    console.log('\n🎉 现在你可以查看生成的文档来了解LeanCloud的数据结构了！');
    
  } catch (error) {
    console.error('生成失败：', error);
  }
}

// 如果直接运行此脚本
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    generateMarkdownSchema,
    generateSimplifiedSchema,
    main
  };
}

// 在Node.js环境中运行
if (typeof window === 'undefined') {
  main();
}
