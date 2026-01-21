-- ============================================
-- 名片系统数据库初始化脚本
-- 请在 Supabase SQL编辑器 中执行此脚本
-- ============================================

-- 1. 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    nickname VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    bio TEXT,
    community_level INTEGER DEFAULT 1,
    referrer_id UUID REFERENCES users(id),
    wechat_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);

-- 2. 创建名片表
CREATE TABLE IF NOT EXISTS business_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    template_id VARCHAR(50) DEFAULT 'default',
    card_name VARCHAR(200),
    show_phone BOOLEAN DEFAULT false,
    show_wechat BOOLEAN DEFAULT false,
    show_qq BOOLEAN DEFAULT false,
    show_email BOOLEAN DEFAULT false,
    custom_fields JSONB,
    card_style JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 创建分销记录表
CREATE TABLE IF NOT EXISTS distribution_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID REFERENCES users(id),
    referred_id UUID REFERENCES users(id),
    card_id UUID REFERENCES business_cards(id),
    source VARCHAR(50),
    commission_rate DECIMAL(5,2) DEFAULT 10.00,
    commission_amount DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 4. 创建访问记录表
CREATE TABLE IF NOT EXISTS card_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID REFERENCES business_cards(id),
    visitor_id UUID REFERENCES users(id),
    visitor_ip VARCHAR(50),
    visitor_device VARCHAR(100),
    source VARCHAR(50),
    visit_duration INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. 创建权限层级表
CREATE TABLE IF NOT EXISTS permission_levels (
    level INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    can_view_same_level BOOLEAN DEFAULT true,
    can_view_lower_level BOOLEAN DEFAULT true,
    can_view_higher_level BOOLEAN DEFAULT false,
    description TEXT
);

-- 6. 创建佣金配置表
CREATE TABLE IF NOT EXISTS commission_config (
    id SERIAL PRIMARY KEY,
    level_from INTEGER NOT NULL,
    level_to INTEGER NOT NULL,
    commission_rate DECIMAL(5,2) NOT NULL,
    description VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. 创建索引
CREATE INDEX IF NOT EXISTS idx_users_community_level ON users(community_level);
CREATE INDEX IF NOT EXISTS idx_users_referrer ON users(referrer_id);
CREATE INDEX IF NOT EXISTS idx_distribution_referrer ON distribution_records(referrer_id);
CREATE INDEX IF NOT EXISTS idx_distribution_referred ON distribution_records(referred_id);
CREATE INDEX IF NOT EXISTS idx_card_visits_card ON card_visits(card_id);

-- 8. 插入默认权限配置
INSERT INTO permission_levels (level, name, can_view_same_level, can_view_lower_level, can_view_higher_level, description) VALUES
(1, '普通成员', true, false, false, '只能查看同层级成员'),
(2, '小组长', true, true, false, '可查看同层级和下级'),
(3, '主管', true, true, true, '可查看所有层级'),
(4, '总监', true, true, true, '可查看所有层级'),
(5, '管理员', true, true, true, '完整访问权限')
ON CONFLICT (level) DO NOTHING;

-- 9. 插入默认佣金配置
INSERT INTO commission_config (level_from, level_to, commission_rate, description) VALUES
(1, 1, 5.00, '普通成员推荐佣金'),
(2, 2, 8.00, '小组长推荐佣金'),
(3, 3, 10.00, '主管推荐佣金'),
(4, 4, 12.00, '总监推荐佣金')
ON CONFLICT DO NOTHING;

-- 10. 创建视图
CREATE OR REPLACE VIEW v_user_cards AS
SELECT 
    u.id as user_id,
    u.nickname,
    u.avatar_url,
    u.bio,
    u.community_level,
    u.wechat_id,
    u.created_at,
    bc.template_id,
    bc.card_name,
    bc.show_phone,
    bc.show_wechat
FROM users u
LEFT JOIN business_cards bc ON u.id = bc.user_id
WHERE u.is_active = true;

-- 完成提示
SELECT '✅ 数据库初始化完成！共创建 ' || count(*) || ' 张表' as message
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('users', 'business_cards', 'distribution_records', 'card_visits', 'permission_levels', 'commission_config');
