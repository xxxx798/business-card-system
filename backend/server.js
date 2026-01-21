/**
 * 名片系统后端API服务器
 * 功能：用户管理、名片生成、二维码、权限控制、分销追踪
 */

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// 初始化Supabase客户端
const supabaseUrl = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'your-anon-key';
const supabase = createClient(supabaseUrl, supabaseKey);

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ============================================
// 用户管理API
// ============================================

// 创建/更新用户
app.post('/api/users', async (req, res) => {
    try {
        const { phone, nickname, avatar_url, bio, wechat_id, community_level, referrer_id } = req.body;

        // 检查用户是否已存在
        const { data: existingUser } = await supabase
            .from('users')
            .select('*')
            .eq('phone', phone)
            .single();

        if (existingUser) {
            // 更新用户信息
            const { data, error } = await supabase
                .from('users')
                .update({
                    nickname,
                    avatar_url,
                    bio,
                    wechat_id,
                    community_level: community_level || 1,
                    updated_at: new Date().toISOString()
                })
                .eq('id', existingUser.id)
                .select()
                .single();

            if (error) throw error;
            res.json({ success: true, user: data, isNew: false });
        } else {
            // 创建新用户
            const { data, error } = await supabase
                .from('users')
                .insert({
                    phone,
                    nickname,
                    avatar_url,
                    bio,
                    wechat_id,
                    community_level: community_level || 1,
                    referrer_id
                })
                .select()
                .single();

            if (error) throw error;
            res.json({ success: true, user: data, isNew: true });
        }
    } catch (error) {
        console.error('创建用户失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取用户信息
app.get('/api/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { data: user, error } = await supabase
            .from('users')
            .select(`
                *,
                business_cards (*)
            `)
            .eq('id', id)
            .single();

        if (error) throw error;
        res.json({ success: true, user });
    } catch (error) {
        console.error('获取用户失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// 名片管理API
// ============================================

// 创建名片
app.post('/api/cards', async (req, res) => {
    try {
        const { user_id, template_id, card_name, show_phone, show_wechat, custom_fields, card_style } = req.body;

        // 检查是否已有名片
        const { data: existing } = await supabase
            .from('business_cards')
            .select('id')
            .eq('user_id', user_id)
            .single();

        if (existing) {
            // 更新名片
            const { data, error } = await supabase
                .from('business_cards')
                .update({
                    template_id: template_id || 'default',
                    card_name,
                    show_phone: show_phone || false,
                    show_wechat: show_wechat || false,
                    custom_fields,
                    card_style
                })
                .eq('id', existing.id)
                .select()
                .single();

            if (error) throw error;
            res.json({ success: true, card: data });
        } else {
            // 创建新名片
            const { data, error } = await supabase
                .from('business_cards')
                .insert({
                    user_id,
                    template_id: template_id || 'default',
                    card_name,
                    show_phone: show_phone || false,
                    show_wechat: show_wechat || false,
                    custom_fields,
                    card_style
                })
                .select()
                .single();

            if (error) throw error;
            res.json({ success: true, card: data });
        }
    } catch (error) {
        console.error('创建名片失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取名片详情
app.get('/api/cards/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { referrer_id } = req.query;

        // 获取名片信息
        const { data: card, error } = await supabase
            .from('business_cards')
            .select(`
                *,
                users!inner (
                    id,
                    nickname,
                    avatar_url,
                    bio,
                    community_level,
                    wechat_id,
                    phone
                )
            `)
            .eq('id', id)
            .single();

        if (error) throw error;

        // 生成二维码
        const qrData = {
            card_id: id,
            referrer_id: referrer_id,
            timestamp: Date.now(),
            type: 'card_share'
        };
        const qrCode = await QRCode.toDataURL(JSON.stringify(qrData));

        // 记录访问
        if (referrer_id) {
            await supabase
                .from('distribution_records')
                .insert({
                    referrer_id,
                    card_id: id,
                    source: 'qr_scan'
                });
        }

        res.json({
            success: true,
            card,
            qr_code: qrCode
        });
    } catch (error) {
        console.error('获取名片失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// 权限控制API
// ============================================

// 根据权限获取可见用户列表
app.get('/api/users', async (req, res) => {
    try {
        const { viewer_id, level } = req.query;

        let query = supabase
            .from('users')
            .select(`
                id,
                nickname,
                avatar_url,
                bio,
                community_level,
                wechat_id,
                created_at,
                referrer_id
            `)
            .eq('is_active', true);

        // 根据权限级别过滤
        if (parseInt(level) === 1) {
            // 最低层级：只能看同层级
            query = query.eq('community_level', 1);
        } else if (parseInt(level) >= 2) {
            // 2级及以上：可以看到所有人（不做过滤）
        }

        const { data: users, error } = await query;

        if (error) throw error;
        res.json({ success: true, users });
    } catch (error) {
        console.error('获取用户列表失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// 分销追踪API
// ============================================

// 生成分销链接
app.get('/api/distribute/:cardId', async (req, res) => {
    try {
        const { cardId } = req.params;
        const { referrer_id } = req.query;

        const shareLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/card/${cardId}?referrer=${referrer_id}`;

        // 生成二维码
        const qrData = {
            card_id: cardId,
            referrer_id: referrer_id,
            timestamp: Date.now(),
            type: 'card_share'
        };
        const qrCode = await QRCode.toDataURL(JSON.stringify(qrData));

        res.json({
            success: true,
            share_link: shareLink,
            qr_code: qrCode
        });
    } catch (error) {
        console.error('生成分销链接失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取分销统计
app.get('/api/distribution/stats/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // 获取分销记录
        const { data: records, error } = await supabase
            .from('distribution_records')
            .select(`
                *,
                users!inner (nickname),
                business_cards!inner (card_name)
            `)
            .eq('referrer_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        // 统计
        const stats = {
            total_referrals: records?.length || 0,
            pending_commission: records?.filter(r => r.status === 'pending').length || 0,
            completed_commission: records?.filter(r => r.status === 'completed').length || 0,
            recent_records: records?.slice(0, 10) || []
        };

        res.json({ success: true, stats });
    } catch (error) {
        console.error('获取分销统计失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// 访问记录API
// ============================================

// 记录名片访问
app.post('/api/cards/:id/visit', async (req, res) => {
    try {
        const { id: cardId } = req.params;
        const { visitor_id, visitor_ip, visitor_device, source, referrer_id } = req.body;

        // 记录访问
        const { data: visit, error } = await supabase
            .from('card_visits')
            .insert({
                card_id: cardId,
                visitor_id,
                visitor_ip,
                visitor_device,
                source: source || 'direct'
            })
            .select()
            .single();

        if (error) throw error;

        // 如果有推荐人，记录分销
        if (referrer_id) {
            await supabase
                .from('distribution_records')
                .upsert({
                    referrer_id: referrer_id,
                    referred_id: visitor_id,
                    card_id: cardId,
                    source: source || 'qr_scan',
                    status: 'pending'
                }, {
                    onConflict: 'referrer_id, referred_id, card_id',
                    ignoreDuplicates: true
                });
        }

        res.json({ success: true, visit });
    } catch (error) {
        console.error('记录访问失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取访问统计
app.get('/api/cards/:id/stats', async (req, res) => {
    try {
        const { id: cardId } = req.params;

        const { data: stats, error } = await supabase
            .from('card_visits')
            .select('created_at')
            .eq('card_id', cardId);

        if (error) throw error;

        const totalVisits = stats?.length || 0;
        const today = new Date().toDateString();
        const todayVisits = stats?.filter(v => 
            new Date(v.created_at).toDateString() === today
        ).length || 0;

res.json({
            success: true,
            stats: {
                total_visits: totalVisits,
                today_visits: todayVisits
            }
        });
    } catch (error) {
        console.error('获取访问统计失败:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// 健康检查
// ============================================
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`名片系统API服务器运行在端口 ${PORT}`);
    console.log(`健康检查: http://localhost:${PORT}/api/health`);
});

module.exports = app;
