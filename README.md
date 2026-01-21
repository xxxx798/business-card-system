# 社群名片系统

一个完整的电子名片管理系统，支持多用户、分销追踪、权限控制和二维码分享。

## 功能特性

### 核心功能
- **电子名片创建**：支持多种模板风格（简约、现代、经典）
- **二维码生成**：自动生成带分销信息的分享二维码
- **权限管理**：
  - 1级用户：只能查看同层级成员
  - 2级及以上：可查看所有层级成员
- **分销追踪**：记录分享链路，追踪佣金
- **访问统计**：记录名片访问数据

### 技术架构
- **前端**：React 18 + React Router + Axios
- **后端**：Node.js + Express
- **数据库**：Supabase (PostgreSQL)
- **二维码**：qrcode.react

## 项目结构

```
business-card-system/
├── backend/                 # 后端API服务
│   ├── server.js           # 主服务器文件
│   ├── package.json        # 依赖配置
│   └── .env.example        # 环境变量示例
│
├── frontend/               # 前端React应用
│   ├── public/
│   │   └── index.html      # HTML模板
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   │   └── BusinessCard.js    # 名片模板组件
│   │   ├── pages/          # 页面组件
│   │   │   ├── HomePage.js        # 首页/登录
│   │   │   ├── CreateCardPage.js  # 创建名片
│   │   │   ├── CardViewPage.js    # 查看名片
│   │   │   └── AdminPage.js       # 管理后台
│   │   ├── services/       # API服务
│   │   │   └── api.js      # API封装
│   │   ├── App.js          # 主应用
│   │   ├── index.js        # 入口文件
│   │   └── index.css       # 全局样式
│   ├── package.json
│   └── .env.example
│
└── database/
    └── schema.sql          # 数据库Schema设计
```

## 快速开始

### 1. 数据库设置

1. 创建Supabase项目：https://supabase.com
2. 在SQL编辑器中执行 `database/schema.sql`
3. 获取项目URL和anon key

### 2. 后端配置

```bash
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入Supabase配置

# 启动后端
npm start
```

### 3. 前端配置

```bash
cd frontend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入API地址

# 启动前端
npm start
```

### 4. 访问系统

- 前端：http://localhost:3000
- 后端API：http://localhost:3001/api

## API接口

### 用户管理
- `POST /api/users` - 创建/更新用户
- `GET /api/users/:id` - 获取用户信息
- `GET /api/users` - 获取用户列表（根据权限）

### 名片管理
- `POST /api/cards` - 创建/更新名片
- `GET /api/cards/:id` - 获取名片详情
- `POST /api/cards/:id/visit` - 记录访问
- `GET /api/cards/:id/stats` - 获取访问统计

### 分销管理
- `GET /api/distribute/:cardId` - 生成分享链接和二维码
- `GET /api/distribution/stats/:userId` - 获取分销统计

## 权限等级

| 等级 | 名称 | 权限 |
|------|------|------|
| 1 | 普通成员 | 查看同层级 |
| 2 | 小组长 | 查看所有层级 |
| 3 | 主管 | 查看所有层级 |
| 4 | 总监 | 查看所有层级 |
| 5 | 管理员 | 完全访问权限 |

## 分销机制

1. 用户A分享名片给用户B
2. 用户B通过链接注册/访问
3. 系统记录分销关系
4. 用户A获得佣金奖励（比例根据等级配置）

## 名片模板

### 默认风格（简约）
- 圆形头像居中
- 昵称+等级徽章
- 二维码展示区

### 现代风格
- 渐变色背景
- 头像悬浮效果
- 简洁设计

### 经典风格
- 方形头像
- 详细信息展示
- 传统商务风格

## 部署

### 前端部署
```bash
cd frontend
npm run build
# 部署 build 目录到静态托管服务
```

### 后端部署
```bash
cd backend
npm start
# 部署到Node.js托管服务（如Vercel、Railway等）
```

## 环境变量说明

### 后端 (.env)
```
PORT=3001                          # 服务端口
SUPABASE_URL=https://xxx.supabase.co  # Supabase项目URL
SUPABASE_KEY=your_anon_key         # Supabase anon key
FRONTEND_URL=http://localhost:3000  # 前端地址
```

### 前端 (.env)
```
REACT_APP_API_URL=http://localhost:3001/api  # 后端API地址
```

## 数据库Schema

### 主要表
- `users` - 用户信息
- `business_cards` - 名片配置
- `distribution_records` - 分销记录
- `card_visits` - 访问记录
- `permission_levels` - 权限配置
- `commission_config` - 佣金配置

### 视图
- `v_user_cards` - 用户名片视图

## 扩展建议

1. **小程序版本**：可将前端适配为微信小程序
2. **数据分析**：添加访问趋势、用户画像分析
3. **消息推送**：集成邮件/短信通知
4. **支付集成**：支持佣金提现
5. **数据导出**：支持导出用户数据报表

## License

MIT License
