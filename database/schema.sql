-- 名片系统数据库Schema设计
-- 使用Supabase/PostgreSQL

-- 1. 用户表（存储所有用户信息）
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) UNIQUE NOT NULL,  -- 手机号作为唯一标识
    nickname VARCHAR(100) NOT NULL,     -- 昵称
    avatar_url TEXT,                    -- 头像URL
    bio TEXT,                           -- 个人简介
    community_level INTEGER DEFAULT 1,  -- 社群等级（1=普通成员, 2=小组长, 3=主管, 4=总监等）
    referrer_id UUID REFERENCES users(id),  -- 上级ID（用于分销链路）
    wechat_id VARCHAR(100),             -- 微信号
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);

-- 2. 名片表（存储名片展示信息）
CREATE TABLE business_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    template_id VARCHAR(50) DEFAULT 'default',  -- 模板ID
    card_name VARCHAR(200),                     -- 名片显示名称
    show_phone BOOLEAN DEFAULT false,           -- 是否显示手机号
    show_wechat BOOLEAN DEFAULT false,          -- 是否显示微信号
    show_qq BOOLEAN DEFAULT false,              -- 是否显示QQ
    show_email BOOLEAN DEFAULT false,           -- 是否显示邮箱
    custom_fields JSONB,                        -- 自定义字段
    card_style JSONB,                           -- 卡片样式配置
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. 分销记录表（追踪分销链路）
CREATE TABLE distribution_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID REFERENCES users(id),      -- 分销者ID
    referred_id UUID REFERENCES users(id),      -- 被邀请者ID
    card_id UUID REFERENCES business_cards(id), -- 分享的名片ID
    source VARCHAR(50),                         -- 来源（名片、链接、小程序等）
    commission_rate DECIMAL(5,2) DEFAULT 10.00, -- 佣金比例
    commission_amount DECIMAL(10,2) DEFAULT 0,  -- 佣金金额
    status VARCHAR(20) DEFAULT 'pending',       -- pending/completed/cancelled
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 4. 访问记录表（追踪名片访问）
CREATE TABLE card_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID REFERENCES business_cards(id),
    visitor_id UUID REFERENCES users(id),       -- 访问者ID（如果是已登录用户）
    visitor_ip VARCHAR(50),                     -- 访问者IP
    visitor_device VARCHAR(100),                -- 设备信息
    source VARCHAR(50),                         -- 访问来源
    visit_duration INTEGER,                     -- 访问时长（秒）
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. 权限层级表
CREATE TABLE permission_levels (
    level INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    can_view_same_level BOOLEAN DEFAULT true,   -- 能否查看同层级
    can_view_lower_level BOOLEAN DEFAULT true,  -- 能否查看下级
    can_view_higher_level BOOLEAN DEFAULT false,-- 能否查看上级
    description TEXT
);

-- 6. 分销佣金配置表
CREATE TABLE commission_config (
    id SERIAL PRIMARY KEY,
    level_from INTEGER NOT NULL,                -- 开始层级
    level_to INTEGER NOT NULL,                  -- 结束层级
    commission_rate DECIMAL(5,2) NOT NULL,      -- 佣金比例
    description VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. 索引优化
CREATE INDEX idx_users_community_level ON users(community_level);
CREATE INDEX idx_users_referrer ON users(referrer_id);
CREATE INDEX idx_distribution_referrer ON distribution_records(referrer_id);
CREATE INDEX idx_distribution_referred ON distribution_records(referred_id);
CREATE INDEX idx_card_visits_card ON card_visits(card_id);
CREATE INDEX idx_card_visits_created ON card_visits(created_at);

-- 8. 插入默认权限配置
INSERT INTO permission_levels (level, name, can_view_same_level, can_view_lower_level, can_view_higher_level, description) VALUES
(1, '普通成员', true, false, false, '只能查看同层级成员'),
(2, '小组长', true, true, false, '可查看同层级和下级'),
(3, '主管', true, true, true, '可查看所有层级'),
(4, '总监', true, true, true, '可查看所有层级'),
(5, '管理员', true, true, true, '完整访问权限');

-- 9. 插入默认佣金配置
INSERT INTO commission_config (level_from, level_to, commission_rate, description) VALUES
(1, 1, 5.00, '普通成员推荐佣金'),
(2, 2, 8.00, '小组长推荐佣金'),
(3, 3, 10.00, '主管推荐佣金'),
(4, 4, 12.00, '总监推荐佣金');

-- 10. 启用RLS安全策略
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_records ENABLE ROW LEVEL SECURITY;

-- 11. 创建视图（多维表格形式）
CREATE VIEW v_user_cards AS
SELECT 
    u.id as user_id,
    u.nickname,
    u.avatar_url,
    u.bio,
    u.community_level,
    pl.name as level_name,
    u.wechat_id,
    u.created_at,
    bc.template_id,
    bc.card_name,
    bc.show_phone,
    bc.show_wechat,
    (SELECT COUNT(*) FROM distribution_records dr WHERE dr.referrer_id = u.id) as total_referrals,
    (SELECT COUNT(*) FROM card_visits cv WHERE cv.card_id = bc.id) as total_visits
FROM users u
LEFT JOIN business_cards bc ON u.id = bc.user_id
LEFT JOIN permission_levels pl ON u.community_level = pl.level;

-- 12. 创建函数：自动生成二维码内容
CREATE OR REPLACE FUNCTION generate_card_qr_content(card_id UUID)
RETURNS TEXT AS $$
DECLARE
    card_record RECORD;
    qr_content TEXT;
BEGIN
    SELECT * INTO card_record FROM business_cards WHERE id = card_id;
    
    -- 生成包含分销信息的二维码内容
    qr_content := json_build_object(
        'card_id', card_id,
        'type', 'business_card',
        'timestamp', EXTRACT(EPOCH FROM NOW())::BIGINT,
        'referral', encode(gen_random_uuid()::uuid, 'hex')
    )::TEXT;
    
    RETURN qr_content;
END;
$$ LANGUAGE plpgsql;

-- 13. 创建触发器：自动更新时间戳
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_business_cards_updated_at BEFORE UPDATE ON business_cards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
