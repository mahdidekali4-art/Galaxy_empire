const { 
    Client, 
    GatewayIntentBits, 
    ActivityType, 
    EmbedBuilder, 
    PermissionsBitField,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    ApplicationCommandOptionType,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    Partials
} = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Custom Discord Emojis
const EMOJIS = {
    explore: '<a:explore:1493657144795594782>',
    work: '<a:work:1493657219567194162>',
    daily: '<a:daily:1493657040369746032>',
    inventory: '<a:inventory:1493659943172050954>',
    shop: '<a:shop:1493660129688682516>',
    vault: '<:vault:1493658662777000066>',
    top: '<a:top:1493658142444228811>',
    main: '<a:main:1491441398765981867>'
};

const ICONS = {
    identity: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_galaxy_identity_1775742929466.png',
    verify: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_verification_shield_1775742995180.png',
    economy: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_economy_coin_1775743092742.png',
    support: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_support_bubble_1775743683698.png',
    galaxy_banner: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\eb3d22ba-9527-4607-aaf9-2d735a923de3\\galaxy_economy_banner_1775754458870.png',
    galaxy_logo: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\eb3d22ba-9527-4607-aaf9-2d735a923de3\\galaxy_economy_logo_1775754718220.png'
};

// Individual emojis for support portal buttons
const emojiOne = '<a:emoji_one:1491453494396457070>';
const emojiTwo = '<a:emoji_two:1491453519574728825>';
const emojiThree = '<a:emoji_three:1491453550604325149>';
const emojiFour = '<a:emoji_four:1491453595869249657>';
const emojiFive = '<a:emoji_five:1491455456571293898>';

// Verification emojis
const verifyEmojis = [
    '<a:verify_1:1491441398765981867>',
    '<a:verify_2:1491441213834793181>',
    '<a:verify_3:1492647149203226795>',
    '<a:verify_4:1491446381280231464>',
    '<a:verify_5:1491441354226667653>'
];

// Function to get random emoji
function getRandomEmoji() {
    return verifyEmojis[Math.floor(Math.random() * verifyEmojis.length)];
}

// Premium verification panel emojis
const e1 = '<:Animated_Arrow_White:1493306097912643775>';
const e2 = '<:attention:1493306033001594950>';
const e3 = '<:crownn:1491441188824420422>';
const e4 = '<:HY_ping:1491441398765981867>';
const e5 = '<:Black_Crown:1491441354226667653>';
const moon5 = '<:829:1493024685909348363>';

// قاعدة بيانات محلية بسيطة للتوثيق
const verifyDbPath = path.join(__dirname, 'verifyDb.json');
let verifyDb = {};
if (fs.existsSync(verifyDbPath)) {
    try { verifyDb = JSON.parse(fs.readFileSync(verifyDbPath, 'utf8')); } catch(e) {}
}

const vStatsPath = path.join(__dirname, 'vStats.json');
let vStats = {};
if (fs.existsSync(vStatsPath)) {
    try { 
        vStats = JSON.parse(fs.readFileSync(vStatsPath, 'utf8')); 
        // Migration: Ensure history exists
        for (const id in vStats) { if (!vStats[id].history) vStats[id].history = []; }
    } catch(e) {}
}

const autoRolesPath = path.join(__dirname, 'autoRoles.json');
let autoRolesData = {};
if (fs.existsSync(autoRolesPath)) {
    try { autoRolesData = JSON.parse(fs.readFileSync(autoRolesPath, 'utf8')); } catch(e) {}
}
const autoRoles = new Map(Object.entries(autoRolesData));

const leaderboardConfigPath = path.join(__dirname, 'leaderboardConfig.json');
let leaderboardConfig = { channelId: '1489311195168116998', messageId: null, lastUpdate: 0 };
if (fs.existsSync(leaderboardConfigPath)) {
    try { leaderboardConfig = JSON.parse(fs.readFileSync(leaderboardConfigPath, 'utf8')); } catch(e) {}
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.DirectMessages
    ],
    partials: [Partials.Channel, Partials.Message]
});

const economyPath = path.join(__dirname, 'economy.json');
let economyData = {};
if (fs.existsSync(economyPath)) {
    try { economyData = JSON.parse(fs.readFileSync(economyPath, 'utf8')); } catch(e) {}
}

function saveEconomy() {
    fs.writeFileSync(economyPath, JSON.stringify(economyData, null, 2));
}

function getEco(userId) {
    if (!economyData[userId]) {
        economyData[userId] = {
            wallet: 0,
            bank: 0,
            xp: 0,
            level: 1,
            inventory: [],
            equipped: { ship: null, shield: null, weapon: null, drill: null },
            cooldowns: {},
            lastInterestUpdate: Date.now(),
            dailyStreak: 0,
            lastDailyClaim: 0,
            activeEffects: [],
            maxInventory: 10
        };
    }
    // للهجرة من النظام القديم (Migration)
    if (!economyData[userId].lastInterestUpdate) economyData[userId].lastInterestUpdate = Date.now();
    if (!economyData[userId].equipped) economyData[userId].equipped = { ship: null, shield: null, weapon: null, drill: null };
    if (!economyData[userId].equipped.drill) economyData[userId].equipped.drill = null;
    if (!economyData[userId].dailyStreak) economyData[userId].dailyStreak = 0;
    if (!economyData[userId].lastDailyClaim) economyData[userId].lastDailyClaim = 0;
    if (!economyData[userId].activeEffects) economyData[userId].activeEffects = [];
    if (!economyData[userId].maxInventory) economyData[userId].maxInventory = 10;
    
    return economyData[userId];
}

const cooldowns = new Map();
const appSessions = new Map(); // تتبع جلسات التقديم في الخاص

// Server configuration storage
const serverConfigs = new Map();

// Default server config
const defaultServerConfig = {
    economyChannel: null,
    adminRole: null,
    modRole: null,
    logChannel: null,
    verificationLogChannel: null,
    verificationRole: null,
    verifiedRole: null,
    unverifiedRole: null,
    welcomeChannel: null,
    rulesChannel: null
};

function getServerConfig(guildId) {
    if (!serverConfigs.has(guildId)) {
        serverConfigs.set(guildId, { ...defaultServerConfig });
    }
    return serverConfigs.get(guildId);
}

function saveServerConfig(guildId) {
    // Save to file for persistence
    const configPath = path.join(__dirname, 'serverConfigs.json');
    try {
        const allConfigs = Object.fromEntries(serverConfigs);
        fs.writeFileSync(configPath, JSON.stringify(allConfigs, null, 2));
    } catch (err) {
        console.error('Error saving server config:', err);
    }
}

// Load server configs from file on startup
const configPath = path.join(__dirname, 'serverConfigs.json');
try {
    if (fs.existsSync(configPath)) {
        const savedConfigs = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        Object.entries(savedConfigs).forEach(([guildId, config]) => {
            serverConfigs.set(guildId, { ...defaultServerConfig, ...config });
        });
    }
} catch (err) {
    console.error('Error loading server configs:', err);
}

// --- إعدادات نظام الاقتصاد الفضائي المتقدم ---
const GC_SYMBOL = '<a:gc:1493663902884565012>';

const SPACE_SHOP = [
    // Original items
    { id: 'ship_basic', name: 'Basic Explorer Ship (سفينة)', price: 5000, type: 'ship', boost: 0.15, emoji: '🛰️' },
    { id: 'ship_advanced', name: 'Advanced Starship (نجمية)', price: 20000, type: 'ship', boost: 0.40, emoji: '🚀' },
    { id: 'drill_basic', name: 'Industrial Drill (مثقاب)', price: 2000, type: 'drill', boost: 0.15, emoji: '⛏️' },
    { id: 'drill_laser', name: 'Laser Beam Drill (ليزر)', price: 10000, type: 'drill', boost: 0.40, emoji: '💎' },
    { id: 'armor_space', name: 'Durasteel Armor (درع)', price: 8000, type: 'shield', defense: 0.20, emoji: '🛡️' },
    { id: 'weapon_ion', name: 'Ion Blaster (سلاح)', price: 7000, type: 'weapon', attack: 0.20, emoji: '🔫' },
    // New Galaxy Empire items
    { id: 'protection_shield', name: 'Protection Shield', price: 800, type: 'consumable', effect: 'protect_rob', emoji: '🛡', description: 'Protects from 1 robbery attempt' },
    { id: 'boost_x2', name: 'Boost x2 (1h)', price: 1200, type: 'consumable', effect: 'double_rewards', emoji: '⚡', description: 'Double rewards for 1 hour' },
    { id: 'extra_storage', name: 'Extra Storage', price: 1500, type: 'upgrade', effect: 'increase_inventory', emoji: '💼', description: 'Increase inventory space by 5' },
    { id: 'lucky_charm', name: 'Lucky Charm', price: 1000, type: 'consumable', effect: 'better_luck', emoji: '🧲', description: 'Better explore luck for 24h' },
    { id: 'mystery_box', name: 'Mystery Box', price: 1800, type: 'consumable', effect: 'random_reward', emoji: '🧪', description: 'Contains random reward' },
    { id: 'anti_rob', name: 'Anti-Rob System', price: 2200, type: 'upgrade', effect: 'lower_rob_chance', emoji: '🔒', description: 'Lowers robbery chance on you' },
    { id: 'speed_booster', name: 'Speed Booster', price: 900, type: 'consumable', effect: 'reduce_cooldown', emoji: '🚀', description: 'Reduce cooldowns by 25%' },
    { id: 'custom_role', name: 'Custom Role', price: 2500, type: 'role', emoji: '🎭', description: 'Create a custom role with name and color' },
    { id: 'custom_vc', name: 'Private Temp VC', price: 3000, type: 'vc', emoji: '🔊', description: 'Create a private temporary voice channel' }
];

const RANKS = [
    { level: 30, name: 'Galaxy Lord (سيد المجرة)', color: '#ff00ff' },
    { level: 15, name: 'Commander (القائد)', color: '#e74c3c' },
    { level: 5, name: 'Pilot (الطيار)', color: '#3498db' },
    { level: 0, name: 'Cadet (المستجد)', color: '#2ecc71' }
];

function applyInterest(userId) {
    const user = getEco(userId);
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    
    if (user.bank > 0 && now - user.lastInterestUpdate >= oneDay) {
        const daysPassed = Math.floor((now - user.lastInterestUpdate) / oneDay);
        // فائدة تراكمية بسيطة 2% يومياً
        const interest = Math.floor(user.bank * (Math.pow(1.02, daysPassed) - 1));
        if (interest > 0) {
            user.bank += interest;
            user.lastInterestUpdate += (daysPassed * oneDay);
            saveEconomy();
            return interest;
        }
    }
    return 0;
}

function addXp(userId, amount) {
    const user = getEco(userId);
    user.xp += amount;
    const nextLevelXp = user.level * 500;
    if (user.xp >= nextLevelXp) {
        user.level++;
        user.xp -= nextLevelXp;
        return true; // Leveled up
    }
    return false;
}

function getRank(level) {
    return RANKS.find(r => level >= r.level) || RANKS[RANKS.length - 1];
}

function formatEco(num) {
    return `**${num.toLocaleString()}** ${GC_SYMBOL}`;
}

// --- وظيفية إنشاء لوحة الجالاكسي الكبرى (Premium Panel) ---
async function generateGalaxyPanel(user, guild) {
    const userData = getEco(user.id);
    const rank = getRank(userData.level);
    
    const equippedItems = [];
    if (userData.equipped.ship) equippedItems.push(`🛸 Ship: ${SPACE_SHOP.find(i => i.id === userData.equipped.ship)?.name || 'Unknown'}`);
    if (userData.equipped.shield) equippedItems.push(`🛡️ Shield: ${SPACE_SHOP.find(i => i.id === userData.equipped.shield)?.name || 'Unknown'}`);
    if (userData.equipped.weapon) equippedItems.push(`🔫 Weapon: ${SPACE_SHOP.find(i => i.id === userData.equipped.weapon)?.name || 'Unknown'}`);
    if (userData.equipped.drill) equippedItems.push(`⛏️ Drill: ${SPACE_SHOP.find(i => i.id === userData.equipped.drill)?.name || 'Unknown'}`);

    const embed = new EmbedBuilder()
        .setColor('#7289da')
        .setAuthor({ name: `🌌 GALAXY EMPIRE — ${user.username}`, iconURL: 'attachment://galaxy_logo.png' })
        .setDescription(
            `**Welcome to the Galaxy Empire Economy** 🚀\n\n` +
            `Explore the galaxy, trade resources, and build your fortune.\n` +
            `Use the buttons below to navigate the system.\n\n` +
            `💎 **Currency:** Galaxy Coins (GC)`
        )
        .addFields(
            { name: '💰 Wallet', value: `${formatEco(userData.wallet)}`, inline: true },
            { name: '🏦 Bank', value: `${formatEco(userData.bank)}`, inline: true },
            { name: '📊 Level', value: `${userData.level}`, inline: true },
            { name: '🛡️ Active Equipment', value: equippedItems.length > 0 ? equippedItems.join('\n') : 'No equipment equipped', inline: false }
        )
        .setThumbnail('https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69df6476&is=69de12f6&hm=9f3fc911a6c2ebd26a4d154586148dc6144cec847676e114f16e1f76562b439f&=&width=455&height=455')
        .setFooter({ text: 'Galaxy Empire • Economy System', iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69df6476&is=69de12f6&hm=9f3fc911a6c2ebd26a4d154586148dc6144cec847676e114f16e1f76562b439f&=&width=455&height=455' })
        .setTimestamp()
        .setImage('https://cdn.discordapp.com/attachments/1493016268431822908/1493017554594041956/114265f662ffeeeb65cf982dc0a54e6a.gif?ex=69df6ab3&is=69de1933&hm=1c787f6968f82a0152e9750ddd6824e012c9ff53fec9df9f754ae69e30245af9&');

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`eco_mine`).setLabel('Explore').setEmoji(EMOJIS.explore).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_work`).setLabel('Work').setEmoji(EMOJIS.work).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_daily`).setLabel('Daily').setEmoji(EMOJIS.daily).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_inventory`).setLabel('Inventory').setEmoji(EMOJIS.inventory).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_shop`).setLabel('Shop').setEmoji(EMOJIS.shop).setStyle(ButtonStyle.Secondary)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`eco_vault`).setLabel('Vault').setEmoji(EMOJIS.vault).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_leaderboard`).setLabel('Top').setEmoji(EMOJIS.top).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_main`).setLabel('Main').setEmoji(EMOJIS.main).setStyle(ButtonStyle.Secondary)
    );

    return { 
        embeds: [embed], 
        components: [row1, row2]
    };
}

// --- إعدادات نظام التقديم المتقدم ---
const APP_CHANNELS = {
    waiting: '1489311336637661374',
    staffApproved: '1489311317503246416',
    staffDenied: '1489311325430485062',
    managerApproved: '1489311322289213540',
    managerDenied: '1489311332934090915'
};

const appQuestions = [
    { text: '1. Name | اسمك', key: 'name' },
    { text: '2. Your sex | جنسك', key: 'sex' },
    { text: '3. Age | عمرك', key: 'age' },
    { text: '4. Your experience | خبرتك', key: 'experience' },
    { text: '5. Activity duration | مدة تفاعلك', key: 'duration' },
    { text: '6. what you can help us with | ما الذي يمكنك تقديمه', key: 'help' },
    { text: '7. هل عندك مايك تقدر تهدر بيه دايمن؟', key: 'mic' },
    { text: '8. هل كنت ستاف في سيرفر من قبل؟ اذا نعم قول وش هو السيرفر و كم المدة الي كنت فيها ستاف؟', key: 'past' },
    { text: '9. You read the rules and accept them?', key: 'rules' }
];

const managerQuestions = [
    { text: '1. What type of games can you host?', key: 'games' },
    { text: '2. Do you have experience hosting games before? If yes, where?', key: 'past' },
    { text: '3. How would you handle players who break the rules?', key: 'rules' },
    { text: '4. Are you able to host games regularly? (How many times per week?)', key: 'regularly' },
    { text: '5. How active are you on Discord (hours per day)?', key: 'active' }
];

client.once('clientReady', async () => {
    console.log(`[SYSTEM] Logged in as ${client.user.tag}`);
    client.user.setActivity('Galaxy System Pro | /help', { type: ActivityType.Watching });

    // تهيئة لوحة التوب التلقائية عند التشغيل لأول مرة
    if (leaderboardConfig.lastUpdate === 0) {
        setTimeout(() => updateAutoLeaderboard(), 5000);
    }

    // --- تسجيل الأوامر (Slash Commands) ---
    const commands = [
        {
            name: 'clear',
            description: 'مسح الرسائل من الشات (إدارة)',
            options: [{ name: 'amount', description: 'عدد الرسائل (1-100)', type: ApplicationCommandOptionType.Integer, required: true, min_value: 1, max_value: 100 }]
        },
        {
            name: 'ban',
            description: 'حظر (باند) عضو من السيرفر (إدارة)',
            options: [
                { name: 'user', description: 'العضو المطلوب', type: ApplicationCommandOptionType.User, required: true },
                { name: 'reason', description: 'سبب الحظر', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'kick',
            description: 'طرد عضو من السيرفر (إدارة)',
            options: [
                { name: 'user', description: 'العضو المطلوب طرده', type: ApplicationCommandOptionType.User, required: true },
                { name: 'reason', description: 'سبب الطرد', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'avt',
            description: 'عرض الصورة الشخصية (الأفتار) الخاصة بك أو بشخص آخر',
            options: [{ name: 'user', description: 'الشخص الذي تريد رؤية صورته', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'userinfo',
            description: 'عرض معلومات حساب ديسكورد',
            options: [{ name: 'user', description: 'الشخص المطلوب', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'work',
            description: 'العمل في منجم فضائي للحصول على GC'
        },
        {
            name: 'daily',
            description: 'الحصول على المكافأة اليومية (راتب)'
        },
        {
            name: 'explore',
            description: 'استكشاف المجرة للبحث عن الكنوز (مخاطر عالية)'
        },
        {
            name: 'mine',
            description: 'التنقيب عن بلورات الطاقة'
        },
        {
            name: 'rob',
            description: 'محاولة سرقة مستكشف آخر',
            options: [{ name: 'user', description: 'المستهدف', type: ApplicationCommandOptionType.User, required: true }]
        },
        {
            name: 'bal',
            description: 'معرفة رصيدك في المحفظة والبنك',
            options: [{ name: 'user', description: 'العضو المراد فحص حسابه', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'dep',
            description: 'إيداع مبالغ في البنك لتأمينها',
            options: [{ name: 'amount', description: 'المبلغ المراد إيداعه (أو all)', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'with',
            description: 'سحب مبالغ من البنك إلى المحفظة',
            options: [{ name: 'amount', description: 'المبلغ المراد سحبه (أو all)', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'transfer',
            description: 'تحويل مبالغ لمستكشف آخر',
            options: [
                { name: 'user', description: 'ألمستلم', type: ApplicationCommandOptionType.User, required: true },
                { name: 'amount', description: 'المبلغ', type: ApplicationCommandOptionType.Integer, required: true, min_value: 1 }
            ]
        },
        {
            name: 'profile',
            description: 'عرض ملفك الشخصي الفضائي ومعداتك',
            options: [{ name: 'user', description: 'العضو المطلوب', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'shop',
            description: 'زيارة المتجر الفضائي لشراء السفن والمعدات'
        },
        {
            name: 'buy',
            description: 'شراء عنصر من المتجر',
            options: [{ name: 'item_id', description: 'معرف العنصر', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'inventory',
            description: 'عرض مخزونك من العناصر الفضائية'
        },
        {
            name: 'leaderboard',
            description: 'عرض قائمة أغنى مستكشفي المجرة'
        },
        {
            name: 'setup-ticket',
            description: 'إرسال لوحة فتح التذاكر هنا (إدارة)'
        },
        {
            name: 'set-autorole',
            description: 'تحديد رتبة تلقائية عند دخول السيرفر (إدارة)',
            options: [{ name: 'role', description: 'الرتبة المطلوبة', type: ApplicationCommandOptionType.Role, required: true }]
        },
        {
            name: 'config',
            description: 'Configure bot settings for this server (Admin)',
            options: [
                {
                    name: 'action',
                    description: 'Configuration action',
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    choices: [
                        { name: 'Set Economy Channel', value: 'set_economy_channel' },
                        { name: 'Set Admin Role', value: 'set_admin_role' },
                        { name: 'Set Moderator Role', value: 'set_mod_role' },
                        { name: 'Set Verification Log Channel', value: 'set_verification_log_channel' },
                        { name: 'Set Verified Role', value: 'set_verified_role' },
                        { name: 'Set Unverified Role', value: 'set_unverified_role' },
                        { name: 'Set Welcome Channel', value: 'set_welcome_channel' },
                        { name: 'Set Rules Channel', value: 'set_rules_channel' },
                        { name: 'Set Log Channel', value: 'set_log_channel' },
                        { name: 'View Config', value: 'view' },
                        { name: 'Reset Config', value: 'reset' }
                    ]
                },
                {
                    name: 'value',
                    description: 'Value (channel or role ID)',
                    type: ApplicationCommandOptionType.String,
                    required: false
                }
            ]
        },
        {
            name: 'setup-verify',
            description: 'إنشاء لوحة التوثيق الصوتية المتقدمة (إدارة)',
            options: [
                { name: 'required', description: 'الرتبة المطلوبة (Unverified)', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'general', description: 'الرتبة العامة للجميع (مثل Verified)', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'male', description: 'رتبة الذكور', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'female', description: 'رتبة الإناث', type: ApplicationCommandOptionType.Role, required: true }
            ]
        },
        {
            name: 'vtop',
            description: 'عرض قائمة أفضل الموثقين (Verification Leaderboard)',
            options: [
                {
                    name: 'period',
                    description: 'الفترة الزمنية للترتيب',
                    type: ApplicationCommandOptionType.String,
                    required: false,
                    choices: [
                        { name: 'Weekly (7 Days)', value: 'weekly' },
                        { name: 'Life Time', value: 'lifetime' }
                    ]
                }
            ]
        }
    ];

    try {
        console.log('[SYSTEM] Started refreshing application (/) commands.');
        // تحديث وتثبيت الأوامر عالمياً (Globally) على البوت
        await client.application.commands.set(commands);
        console.log('[SYSTEM] Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
});

client.on('guildMemberAdd', async member => {
    // --- 1. نظام الرتب التلقائية (Auto-Role) ---
    const roleId = autoRoles.get(member.guild.id);
    if (roleId) {
        try {
            const role = await member.guild.roles.fetch(roleId).catch(() => null);
            if (role) {
                await member.roles.add(role);
                console.log(`[SYSTEM] Auto-role ${role.name} added to ${member.user.tag}`);
            }
        } catch (err) {}
    }

});

// --- 3. نظام تنبيهات الأمان (Galaxy Security Alert) ---
client.on('voiceStateUpdate', async (oldState, newState) => {
    // التأكد من أن الحدث هو دخول العضو لروم صوي (وليس مجرد كتم صوت مثلاً)
    if (!newState.channelId || oldState.channelId === newState.channelId) return;

    const member = newState.member;
    if (!member || member.user.bot) return;

    // التحقق مما إذا كان العضو يملك رتبة Unverified
    // نستخدم الرتبة المحددة في autoRoles أو نبحث عن رتبة باسم Unverified كاحتياط
    const unverifiedRoleId = autoRoles.get(newState.guild.id);
    const hasUnverifiedRole = member.roles.cache.has(unverifiedRoleId) || member.roles.cache.some(r => r.name.toLowerCase().includes('unverified'));

    if (hasUnverifiedRole) {
        const alertChannelId = '1489430353226629221';
        const alertChannel = newState.guild.channels.cache.get(alertChannelId);
        if (!alertChannel) return;

        // تنبيه رتبة فريق التوثيق بالـ ID المحدد
        const ping = `<@&1491554045402415104>`;

        // حساب عمر الحساب
        const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
        const createdAt = `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`;
        const alertId = Math.floor(Math.random() * 9000) + 1000;

        const alertEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ name: 'GALAXY SECURITY • VERIFICATION ALERT', iconURL: 'attachment://identity.png' })
            .setTitle('⚠️ UNVERIFIED MEMBER WAITING')
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setDescription(`**VERIFICATION REQUEST**\n\n👤 **MEMBER DETAILS**\n**User:** ${member.user} (${member.user.username})\n**User ID:** \`${member.user.id}\`\n**Account Age:** ${accountAge} days\n**Created:** ${createdAt}\n\n📍 **LOCATION**\n**Voice Channel:** <#${newState.channelId}>\n\n📋 **ACTION REQUIRED**\n*Please join the voice channel to begin the verification process.*`)
            .setFooter({ text: `Galaxy Security - Alert #${alertId}`, iconURL: 'attachment://identity.png' })
            .setTimestamp();

        await alertChannel.send({ 
            content: `🔔 ${ping} — **Unverified member waiting for verification**`, 
            embeds: [alertEmbed],
            files: [{ attachment: ICONS.identity, name: 'identity.png' }]
        }).catch(() => {});
    }
});

client.on('messageCreate', async message => {
    if (message.author.bot) return;
    
    // --- نظام جمع إجابات التقديم في الخاص ---
    if (appSessions.has(message.author.id) && message.channel.type === ChannelType.DM) {
        const session = appSessions.get(message.author.id);
        const questions = session.questions;
        session.answers.push({ question: questions[session.step].text, answer: message.content });
        session.step++;

        if (session.step < questions.length) {
            return message.author.send(`**السؤال ${session.step + 1}:**\n${questions[session.step].text}`);
        } else {
            // انتهى التقديم
            message.author.send('✅ شكراً لك! تم استلام طلبك وبجاري مراجعته من قبل الإدارة.');
            const guild = client.guilds.cache.get(session.guildId);
            if (guild) finalizeApplication(guild, message.author, session);
            appSessions.delete(message.author.id);
            return;
        }
    }

    // الحماية من الروابط
    const containsLink = /(https?:\/\/[^\s]+)/g.test(message.content);
    if (containsLink && !message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
        await message.delete().catch(() => {});
        return message.channel.send(`⚠️ ${message.author}، عذراً يمنع نشر الروابط بصلاحيتك!`).then(m => setTimeout(() => m.delete().catch(()=> {}), 5000));
    }

    // --- نظام اختصار اللوحة العامة (+galaxy) ---
    if (message.content.toLowerCase() === '+galaxy') {
        const panel = await generateGalaxyPanel(message.author, message.guild);
        return message.channel.send(panel);
    }
});

async function finalizeApplication(guild, user, session) {
    const waitingChannel = guild.channels.cache.get(APP_CHANNELS.waiting);
    if (!waitingChannel) return console.error('Waiting channel not found');

    const duration = Math.floor((Date.now() - session.startTime) / 1000);
    const member = await guild.members.fetch(user.id).catch(() => null);
    const joinedGuild = member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'Unknown';

    const embed = new EmbedBuilder()
        .setColor('#000000')
        .setTitle(`${user.username}'s '${session.type === 'staff' ? 'Staff' : 'Manager'} application' Application Submitted`)
        .setThumbnail(user.displayAvatarURL({ dynamic: true }))
        .setDescription(session.answers.map(a => `**${a.question}**\n${a.answer}`).join('\n\n'))
        .addFields(
            { name: 'Submission stats', value: `**UserId:** ${user.id}\n**Username:** ${user.username}\n**User:** ${user}\n**Duration:** ${duration}s\n**Joined guild:** ${joinedGuild}\n**Submitted:** <t:${Math.floor(Date.now() / 1000)}:R>` }
        )
        .setFooter({ text: 'Galaxy Empire • Application System' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`app_accept_${user.id}_${session.type}`).setLabel('Accept').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app_deny_${user.id}_${session.type}`).setLabel('Deny').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`app_accept_reason_${user.id}_${session.type}`).setLabel('Accept with reason').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app_deny_reason_${user.id}_${session.type}`).setLabel('Deny with reason').setStyle(ButtonStyle.Danger)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`app_open_ticket_${user.id}`).setLabel('Open ticket with user').setEmoji('📂').setStyle(ButtonStyle.Secondary)
    );

    // إرسال للقناة الإدارية
    await waitingChannel.send({ content: `🔔 تقديم جديد من ${user}`, embeds: [embed], components: [row1, row2] });
}

client.on('interactionCreate', async interaction => {
    try {
        // Debug logging (optional)
        try {
            if (interaction.isButton() || interaction.isUserSelectMenu()) console.log(`[DEBUG] CustomId: ${interaction.customId}`);
        } catch(e) {}


    // --- نظام معالجة أزرار لوحة الاقتصاد الجديدة (Eco Buttons) ---
    if (interaction.isButton() && interaction.customId.startsWith('eco_')) {
        console.log(`[DEBUG] Eco button clicked: ${interaction.customId} by ${interaction.user.tag}`);
        const userId = interaction.user.id;
        const guildId = interaction.guild.id;
        const action = interaction.customId.replace('eco_', '');

        // منع الآخرين من التفاعل (اختياري، هنا سنسمح للجميع برؤية لوحاتهم الخاصة)

        if (action === 'mine') return handleMine(interaction);
        if (action === 'work') return handleWork(interaction);
        if (action === 'daily') return handleDaily(interaction);
        if (action === 'inventory') return handleInventory(interaction);
        if (action === 'leaderboard') return handleLeaderboard(interaction);
        if (action === 'shop') return handleShop(interaction);
        if (action === 'vault') return handleVaultUI(interaction);
        if (action === 'main') {
            const panel = await generateGalaxyPanel(interaction.user, interaction.guild);
            return interaction.update(panel);
        }
    }

    // --- Rob confirmation handler ---
    if (interaction.isButton() && interaction.customId.startsWith('rob_confirm_')) {
        const targetId = interaction.customId.replace('rob_confirm_', '');
        const target = await client.users.fetch(targetId);
        const userId = interaction.user.id;
        const senderData = getEco(userId);
        const targetData = getEco(targetId);
        const now = Date.now();

        senderData.cooldowns.rob = now;
        let successRate = 0.5;
        if (senderData.equipped.weapon) {
            const weapon = SPACE_SHOP.find(i => i.id === senderData.equipped.weapon);
            if (weapon) successRate += weapon.attack;
        }
        if (targetData.equipped.shield) {
            const shield = SPACE_SHOP.find(i => i.id === targetData.equipped.shield);
            if (shield) successRate -= shield.defense;
        }

        if (Math.random() < successRate) {
            const stolen = Math.floor(Math.random() * 601) + 200; // 200-800
            targetData.wallet -= stolen;
            senderData.wallet += stolen;
            saveEconomy();

            const successEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setTitle('✅ Robbery Successful!')
                .setDescription(`You successfully stole ${formatEco(stolen)} from ${target}!`)
                .setFooter({ text: 'Galaxy Empire • Robbery System' })
                .setTimestamp();

            const resultRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('eco_rob').setLabel('🕵️ Try Again').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [successEmbed], components: [resultRow] });
        } else {
            const loss = Math.floor(Math.random() * 201) + 100; // 100-300
            senderData.wallet -= loss;
            saveEconomy();

            const failEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('❌ Robbery Failed!')
                .setDescription(`You were caught and fined ${formatEco(loss)}!`)
                .setFooter({ text: 'Galaxy Empire • Robbery System' })
                .setTimestamp();

            const resultRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('eco_rob').setLabel('🕵️ Try Again').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [failEmbed], components: [resultRow] });
        }
    }

    // --- Transfer confirmation handler ---
    if (interaction.isButton() && interaction.customId.startsWith('transfer_confirm_')) {
        const parts = interaction.customId.replace('transfer_confirm_', '').split('_');
        const targetId = parts[0];
        const amount = parseInt(parts[1]);
        const userId = interaction.user.id;
        const senderData = getEco(userId);
        const targetData = getEco(targetId);
        const target = await client.users.fetch(targetId);

        if (amount > senderData.wallet) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('❌ Transfer Failed')
                .setDescription('You don\'t have enough funds.')
                .setFooter({ text: 'Galaxy Empire • Transfer System' });
            return interaction.update({ embeds: [errorEmbed], components: [] });
        }

        senderData.wallet -= amount;
        targetData.wallet += amount;
        saveEconomy();

        const successEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setTitle('✅ Transfer Successful!')
            .setDescription(`Successfully transferred ${formatEco(amount)} to ${target}!`)
            .setFooter({ text: 'Galaxy Empire • Transfer System' })
            .setTimestamp();

        const mainMenuRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
        );

        return interaction.update({ embeds: [successEmbed], components: [mainMenuRow] });
    }

    // --- Shop purchase handlers ---
    if (interaction.isButton() && interaction.customId === 'shop_buy_role') {
        const userId = interaction.user.id;
        const userData = getEco(userId);
        const price = 2500;

        if (userData.wallet < price) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('❌ Insufficient Funds')
                .setDescription(`You need ${formatEco(price)} to buy a Custom Role.`)
                .setFooter({ text: 'Galaxy Empire • Shop' });
            return interaction.update({ embeds: [errorEmbed], components: [] });
        }

        // Show modal for role name and color
        const modal = new ModalBuilder()
            .setCustomId('shop_role_modal')
            .setTitle('Create Custom Role');

        const nameInput = new TextInputBuilder()
            .setCustomId('role_name')
            .setLabel('Role Name')
            .setPlaceholder('Enter role name')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(20);

        const colorInput = new TextInputBuilder()
            .setCustomId('role_color')
            .setLabel('Role Color (Hex)')
            .setPlaceholder('#7289da')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(nameInput),
            new ActionRowBuilder().addComponents(colorInput)
        );

        return interaction.showModal(modal);
    }

    if (interaction.isButton() && interaction.customId === 'shop_buy_vc') {
        const userId = interaction.user.id;
        const userData = getEco(userId);
        const price = 3000;

        if (userData.wallet < price) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('❌ Insufficient Funds')
                .setDescription(`You need ${formatEco(price)} to buy a Custom Temp VC.`)
                .setFooter({ text: 'Galaxy Empire • Shop' });
            return interaction.update({ embeds: [errorEmbed], components: [] });
        }

        // Show modal for VC name
        const modal = new ModalBuilder()
            .setCustomId('shop_vc_modal')
            .setTitle('Create Private Voice Channel');

        const nameInput = new TextInputBuilder()
            .setCustomId('vc_name')
            .setLabel('Channel Name')
            .setPlaceholder('Enter channel name')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(20);

        modal.addComponents(new ActionRowBuilder().addComponents(nameInput));
        return interaction.showModal(modal);
    }

    // --- Shop category handlers ---
    if (interaction.isButton() && interaction.customId.startsWith('shop_')) {
        const category = interaction.customId.replace('shop_', '');
        const userId = interaction.user.id;
        const userData = getEco(userId);

        if (category === 'items') {
            const items = SPACE_SHOP.filter(item => ['protection_shield', 'boost_x2', 'extra_storage', 'lucky_charm', 'mystery_box', 'anti_rob', 'speed_booster'].includes(item.id));
            const itemsEmbed = new EmbedBuilder()
                .setColor('#7289da')
                .setTitle('💎 Shop - Items')
                .setDescription(items.map(i => `${i.emoji} **${i.name}** — ${formatEco(i.price)}\n${i.description}`).join('\n\n'))
                .setFooter({ text: 'Galaxy Empire • Shop' })
                .setTimestamp();

            // Create buy buttons for each item
            const itemButtons = items.map(item => 
                new ButtonBuilder()
                    .setCustomId(`shop_buy_${item.id}`)
                    .setLabel(`Buy ${item.name}`)
                    .setEmoji(item.emoji)
                    .setStyle(ButtonStyle.Success)
            );

            // Split buttons into rows of 5 max
            const rows = [];
            for (let i = 0; i < itemButtons.length; i += 5) {
                rows.push(new ActionRowBuilder().addComponents(itemButtons.slice(i, i + 5)));
            }

            // Add navigation buttons
            const navRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('eco_shop').setLabel('🔙 Back to Shop').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
            );

            return interaction.update({ embeds: [itemsEmbed], components: [...rows, navRow] });
        }

        if (category === 'role') {
            const roleEmbed = new EmbedBuilder()
                .setColor('#7289da')
                .setTitle('🎭 Shop - Custom Role')
                .setDescription('Create your own custom role with a name and color of your choice!\n\n**Price:** 2,500 GC')
                .addFields(
                    { name: 'Features:', value: '• Custom name\n• Custom color\n• Positioned at top of roles', inline: false }
                )
                .setFooter({ text: 'Galaxy Empire • Shop' })
                .setTimestamp();

            const backRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('shop_buy_role').setLabel('💎 Buy Role').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('eco_shop').setLabel('🔙 Back to Shop').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [roleEmbed], components: [backRow] });
        }

        if (category === 'vc') {
            const vcEmbed = new EmbedBuilder()
                .setColor('#7289da')
                .setTitle('🔊 Shop - Custom Temp VC')
                .setDescription('Get your own private temporary voice channel!\n\n**Price:** 3,000 GC')
                .addFields(
                    { name: 'Features:', value: '• Private voice channel\n• You are the owner\n• Auto-deletes when empty', inline: false }
                )
                .setFooter({ text: 'Galaxy Empire • Shop' })
                .setTimestamp();

            const backRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('shop_buy_vc').setLabel('🎤 Buy VC').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('eco_shop').setLabel('🔙 Back to Shop').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [vcEmbed], components: [backRow] });
        }

        // Item buy handlers
        if (interaction.customId.startsWith('shop_buy_')) {
            const itemId = interaction.customId.replace('shop_buy_', '');
            const item = SPACE_SHOP.find(i => i.id === itemId);
            if (!item) return interaction.reply({ content: '❌ Item not found.', ephemeral: true });

            if (userData.wallet < item.price) {
                return interaction.reply({ content: `❌ You need ${formatEco(item.price)} to buy this item.`, ephemeral: true });
            }

            // Check if item is already owned (for upgrades)
            if (item.type === 'upgrade' && userData.inventory.includes(itemId)) {
                return interaction.reply({ content: '❌ You already own this upgrade.', ephemeral: true });
            }

            // Deduct cost and add item
            userData.wallet -= item.price;
            userData.inventory.push(itemId);
            saveEconomy();

            // Apply item effects
            if (item.effect === 'increase_inventory') {
                userData.maxInventory += 5;
                saveEconomy();
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setTitle('✅ Purchase Successful')
                .setDescription(`You purchased **${item.emoji} ${item.name}** for ${formatEco(item.price)}!`)
                .setFooter({ text: 'Galaxy Empire • Shop' })
                .setTimestamp();

            return interaction.reply({ embeds: [successEmbed], ephemeral: true });
        }
    }

    // --- Job execution handlers ---
    if (interaction.isButton() && interaction.customId.startsWith('work_')) {
        const userId = interaction.user.id;
        const userData = getEco(userId);
        const now = Date.now();
        const jobType = interaction.customId.replace('work_', '');

        // Job-specific cooldowns
        const cooldowns = {
            engineer: 60 * 60 * 1000, // 1h
            pilot: 75 * 60 * 1000, // 1h15m
            scientist: 90 * 60 * 1000 // 1h30m
        };
        const jobCooldown = cooldowns[jobType] || 60 * 60 * 1000;

        // Check job-specific cooldown
        if (userData.cooldowns[`work_${jobType}`] && now < userData.cooldowns[`work_${jobType}`] + jobCooldown) {
            const wait = (userData.cooldowns[`work_${jobType}`] + jobCooldown) - now;
            const cooldownEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setTitle('⏳ Cooldown Active')
                .setDescription(`You must wait **${Math.floor(wait / (1000 * 60))}** minutes before working as ${jobType} again.`)
                .setFooter({ text: 'Galaxy Empire • Economy System' });
            return interaction.update({ embeds: [cooldownEmbed], components: [] });
        }

        let baseReward, jobName, jobEmoji;

        switch(jobType) {
            case 'engineer':
                baseReward = Math.floor(Math.random() * 201) + 150; // 150-350
                jobName = 'Engineer';
                jobEmoji = '🔧';
                break;
            case 'pilot':
                baseReward = Math.floor(Math.random() * 201) + 200; // 200-400
                jobName = 'Pilot';
                jobEmoji = '🚀';
                break;
            case 'scientist':
                baseReward = Math.floor(Math.random() * 201) + 250; // 250-450
                jobName = 'Scientist';
                jobEmoji = '🔬';
                break;
        }

        const levelBonus = Math.floor(baseReward * (userData.level * 0.05));
        const totalReward = baseReward + levelBonus;

        userData.wallet += totalReward;
        userData.cooldowns[`work_${jobType}`] = now;
        addXp(userId, 50);
        saveEconomy();

        const resultEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setTitle(`${jobEmoji} Work Complete!`)
            .setDescription(
                `**Job:** ${jobName}\n` +
                `**Base Reward:** ${formatEco(baseReward)}\n` +
                `**Level Bonus:** +${formatEco(levelBonus)}\n` +
                `**Total Earned:** ${formatEco(totalReward)}\n\n` +
                `⏰ Cooldown: 1 hour`
            )
            .setFooter({ text: 'Galaxy Empire • Economy System' })
            .setTimestamp();

        const resultRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_work').setLabel('Work Again').setEmoji('💼').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('eco_main').setLabel('Main Menu').setEmoji('🏠').setStyle(ButtonStyle.Secondary)
        );

        return interaction.update({ embeds: [resultEmbed], components: [resultRow] });
    }
    
    // --- نظام معالجة القوائم المنسدلة (Select Menus) ---
    if (interaction.isUserSelectMenu()) {
        if (interaction.customId === 'eco_rob_select') return handleRobSelect(interaction);
        if (interaction.customId === 'eco_transfer_select') return handleTransferSelect(interaction);
    }

    // --- نظام معالجة النوافذ المنبثقة (Modals) ---
    if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('eco_transfer_modal')) return handleTransferModal(interaction);
        if (interaction.customId === 'eco_vault_dep_modal') return handleVaultDepositModal(interaction);
        if (interaction.customId === 'eco_vault_with_modal') return handleVaultWithdrawModal(interaction);
        if (interaction.customId === 'shop_role_modal') return handleShopRoleModal(interaction);
        if (interaction.customId === 'shop_vc_modal') return handleShopVCModal(interaction);
    }

    // --- نظام معالجة أزرار البنك (Vault Sub-Buttons) ---
    if (interaction.isButton()) {
        if (interaction.customId === 'eco_vault_dep') return handleVaultDepositUI(interaction);
        if (interaction.customId === 'eco_vault_with') return handleVaultWithdrawUI(interaction);
    }
    
    // --- الشق الأول: أوامر Slash Commands ---
    if (interaction.isChatInputCommand()) {
        if (!interaction.guild) {
            return interaction.reply({ content: '❌ Commands can only be used in a server.', ephemeral: true });
        }
        const { commandName, options, user, guild } = interaction;
        const guildId = guild.id;
        const userId = user.id;
        const userKey = `${guildId}-${userId}`;

        // مسح الرسائل
        if (commandName === 'clear') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
                return interaction.reply({ content: '❌ لا تملك صلاحية (إدارة الرسائل).', ephemeral: true });
            }
            const amount = options.getInteger('amount');
            try {
                await interaction.channel.bulkDelete(amount, true);
                return interaction.reply({ content: `✅ تم مسح **${amount}** رسالة بنجاح.`, ephemeral: true });
            } catch (error) {
                return interaction.reply({ content: '❌ حدث خطأ أثناء المسح، قد تكون الرسائل قديمة جداً (أقدم من 14 يوم).', ephemeral: true });
            }
        }

        // الحظر والطرد
        if (commandName === 'ban') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.BanMembers)) return interaction.reply({ content: '❌ للإدارة فقط.', ephemeral: true });
            const target = options.getUser('user');
            const targetMember = guild.members.cache.get(target.id);
            const reason = options.getString('reason') || 'بدون سبب';
            if (!targetMember || !targetMember.bannable) return interaction.reply({ content: '❌ لا يمكنني حظر هذا الشخص.', ephemeral: true });
            
            await targetMember.ban({ reason });
            return interaction.reply({ content: `✅ تم حظر **${target.tag}**.\nالسبب: ${reason}` });
        }

        if (commandName === 'kick') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.KickMembers)) return interaction.reply({ content: '❌ للإدارة فقط.', ephemeral: true });
            const target = options.getUser('user');
            const targetMember = guild.members.cache.get(target.id);
            const reason = options.getString('reason') || 'بدون سبب';
            if (!targetMember || !targetMember.kickable) return interaction.reply({ content: '❌ لا يمكنني طرد هذا الشخص.', ephemeral: true });
            
            await targetMember.kick(reason);
            return interaction.reply({ content: `✅ تم طرد **${target.tag}**.\nالسبب: ${reason}` });
        }

        if (commandName === 'vtop') {
            const period = options.getString('period') || 'lifetime';
            const embed = generateLeaderboardEmbed(guild, period);
            return interaction.reply({ embeds: [embed] });
        }

        // الأفتار ومعلومات الحساب
        if (commandName === 'avt') {
            const target = options.getUser('user') || user;
            const targetMember = guild.members.cache.get(target.id);
            const avatarUrl = target.displayAvatarURL({ dynamic: true, size: 1024 });

            let joinedText = 'غير متاح';
            let rolesText = '0 roles';
            if (targetMember && targetMember.joinedTimestamp) {
                joinedText = `<t:${Math.floor(targetMember.joinedTimestamp / 1000)}:d>`;
                rolesText = `${targetMember.roles.cache.size - 1} roles`;
            }

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ name: `${target.username}'s Avatar`, iconURL: 'attachment://identity.png' })
                .setDescription(`**Username:** ${target.tag}\n**ID:** ${target.id}\n**Joined:** ${joinedText}\n**Roles:** ${rolesText}\n\n[**Download Avatar**](${avatarUrl})`)
                .setImage(avatarUrl)
                .setThumbnail('attachment://identity.png')
                .setFooter({ text: `Requested by ${user.username}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                .setTimestamp();

            return interaction.reply({ 
                embeds: [embed],
                files: [{ attachment: ICONS.identity, name: 'identity.png' }]
            });
        }

        if (commandName === 'userinfo') {
            const target = options.getUser('user') || user;
            const targetMember = guild.members.cache.get(target.id);
            const embed = new EmbedBuilder().setColor('#2ecc71').setTitle(`معلومات حساب: ${target.username}`).setThumbnail(target.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'الاسم', value: target.tag, inline: true },
                    { name: 'ID', value: target.id, inline: true },
                    { name: 'تاريخ الإنشاء', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:d>`, inline: true }
                ).setTimestamp();
            return interaction.reply({ embeds: [embed] });
        }

        // --- نظام الاقتصاد الفضائي المتوازن ---
        if (commandName === 'daily') {
            return handleDaily(interaction);
        }

        if (commandName === 'work') {
            return handleWork(interaction);
        }

        if (commandName === 'mine') {
            return handleMine(interaction);
        }

        if (commandName === 'explore') {
            const userData = getEco(userId);
            const now = Date.now();
            const cooldown = 4 * 60 * 60 * 1000; // 4 hours
            if (userData.cooldowns.explore && now < userData.cooldowns.explore + cooldown) {
                const wait = (userData.cooldowns.explore + cooldown) - now;
                return interaction.reply({ content: `🚀 عُد بعد **${Math.floor(wait / (1000 * 60))}** دقيقة للرحلة القادمة.`, ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setTitle('🌌 GALAXY EXPLORATION SELECTION')
                .setDescription('اختر وجهتك الاستكشافية القادمة بعناية. تذكر أن المخاطرة الأعلى تعني كنزاً أكبر!\n\n🌑 **Abandoned Planet** - خطر متوسط / ربح متوسط\n🛰️ **Space Station** - آمن / ربح قليل\n🌌 **Dangerous Zone** - خطر عالٍ / ربح ضخم')
                .setThumbnail('attachment://economy.png')
                .setFooter({ text: 'Galaxy Empire Protocol' });

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('explore_planet').setLabel('Abandoned Planet').setEmoji('🌑').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('explore_station').setLabel('Space Station').setEmoji('🛰️').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('explore_danger').setLabel('Dangerous Zone').setEmoji('🌌').setStyle(ButtonStyle.Danger)
            );

            return interaction.reply({ 
                embeds: [embed], 
                components: [row],
                files: [{ attachment: ICONS.economy, name: 'economy.png' }]
            });
        }

        if (commandName === 'bal') {
            const target = options.getUser('user') || user;
            const interest = applyInterest(target.id);
            const targetData = getEco(target.id);
            const rank = getRank(targetData.level);
            
            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ name: `GALAXY BANK - ${target.username}`, iconURL: 'attachment://economy.png' })
                .setThumbnail('attachment://economy.png')
                .addFields(
                    { name: '💳 المحفظة (Wallet)', value: formatEco(targetData.wallet), inline: true },
                    { name: '🏦 البنك (Bank)', value: formatEco(targetData.bank), inline: true },
                    { name: '💰 الإجمالي', value: formatEco(targetData.wallet + targetData.bank), inline: true },
                    { name: '🚀 الرتبة', value: `**${rank.name}** (Lvl ${targetData.level})`, inline: true },
                    { name: '📈 البونص', value: `+${targetData.level * 5}% Profit`, inline: true }
                );

            if (interest > 0) {
                embed.setDescription(`📈 **تم إضافة مبالغ أرباح البنك: ${formatEco(interest)} (2%)**`);
            }

            embed.setFooter({ text: 'Galaxy Empire • Bank interest applied daily' }).setTimestamp();
            return interaction.reply({ 
                embeds: [embed],
                files: [{ attachment: ICONS.economy, name: 'economy.png' }]
            });
        }

        if (commandName === 'dep') {
            const amountStr = options.getString('amount');
            applyInterest(userId);
            const userData = getEco(userId);
            let amount;

            if (amountStr === 'all') amount = userData.wallet;
            else amount = parseInt(amountStr);

            if (isNaN(amount) || amount <= 0) return interaction.reply({ content: '❌ المبلغ غير صالح.', ephemeral: true });
            if (amount > userData.wallet) return interaction.reply({ content: '❌ لا تملك هذا المبلغ في محفظتك.', ephemeral: true });

            userData.wallet -= amount;
            userData.bank += amount;
            saveEconomy();

            return interaction.reply({ content: `🏛️ قمت بإيداع ${formatEco(amount)} في حسابك البنكي الآمن.` });
        }

        if (commandName === 'with') {
            const amountStr = options.getString('amount');
            applyInterest(userId);
            const userData = getEco(userId);
            let amount;

            if (amountStr === 'all') amount = userData.bank;
            else amount = parseInt(amountStr);

            if (isNaN(amount) || amount <= 0) return interaction.reply({ content: '❌ المبلغ غير صالح.', ephemeral: true });
            if (amount > userData.bank) return interaction.reply({ content: '❌ لا تملك هذا المبلغ في البنك.', ephemeral: true });

            userData.bank -= amount;
            userData.wallet += amount;
            saveEconomy();

            return interaction.reply({ content: `🏧 قمت بسحب ${formatEco(amount)} من حسابك البنكي إلى محفظتك.` });
        }

        if (commandName === 'transfer') {
            const target = options.getUser('user');
            const amount = options.getInteger('amount');
            const senderData = getEco(userId);
            const targetData = getEco(target.id);

            if (target.id === user.id) return interaction.reply({ content: '❌ لا يمكنك التحويل لنفسك!', ephemeral: true });
            if (amount > senderData.wallet) return interaction.reply({ content: '❌ لا تملك هذا المبلغ في محفظتك حالياً.', ephemeral: true });

            senderData.wallet -= amount;
            targetData.wallet += amount;
            saveEconomy();

            return interaction.reply({ content: `💸 تم تحويل ${formatEco(amount)} بنجاح إلى المستكشف ${target}.` });
        }

        if (commandName === 'rob') {
            const target = options.getUser('user');
            const senderData = getEco(userId);
            const targetData = getEco(target.id);
            const now = Date.now();
            const cooldown = 30 * 60 * 1000;

            if (target.id === userId) return interaction.reply({ content: '❌ لا يمكنك سرقة نفسك!', ephemeral: true });
            if (senderData.cooldowns.rob && now < senderData.cooldowns.rob + cooldown) {
                const wait = (senderData.cooldowns.rob + cooldown) - now;
                return interaction.reply({ content: `⏳ انتظر **${Math.floor(wait / (1000 * 60))}** دقيقة.`, ephemeral: true });
            }
            if (targetData.wallet < 1000) return interaction.reply({ content: '❌ لا يمكن سرقة شخص يملك أقل من 1,000 GC.', ephemeral: true });

            senderData.cooldowns.rob = now;
            let successRate = 0.5; // 50% base success

            if (senderData.equipped.weapon) {
                const weapon = SPACE_SHOP.find(i => i.id === senderData.equipped.weapon);
                if (weapon) successRate += weapon.attack;
            }
            if (targetData.equipped.shield) {
                const shield = SPACE_SHOP.find(i => i.id === targetData.equipped.shield);
                if (shield) successRate -= shield.defense;
            }

            if (Math.random() < successRate) {
                const stolen = Math.floor(targetData.wallet * (Math.random() * 0.4 + 0.1)); // 10-50%
                targetData.wallet -= stolen;
                senderData.wallet += stolen;
                saveEconomy();
                return interaction.reply({ content: `🐱‍👤 نجحت في سرقة ${formatEco(stolen)} من ${target}!` });
            } else {
                const fine = Math.floor(senderData.wallet * 0.2);
                senderData.wallet -= fine;
                saveEconomy();
                return interaction.reply({ content: `👮 تم القبض عليك وغرامتك ${formatEco(fine)} (20% من محفظتك).` });
            }
        }

        if (commandName === 'shop') {
            return handleShop(interaction);
        }

        if (commandName === 'buy') {
            const itemId = options.getString('item_id');
            const item = SPACE_SHOP.find(i => i.id === itemId);
            const userData = getEco(userId);

            if (!item) return interaction.reply({ content: '❌ عنصر غير موجود في المتجر.', ephemeral: true });
            if (userData.wallet < item.price) return interaction.reply({ content: '❌ لا تملك رصيد كافٍ في محفظتك لشراء هذا.', ephemeral: true });
            if (userData.inventory.includes(item.id)) return interaction.reply({ content: '❌ أنت تملك هذا العنصر مسبقاً!', ephemeral: true });

            userData.wallet -= item.price;
            userData.inventory.push(item.id);
            // تجهيز تلقائي إذا كان الأول من نوعه
            if (!userData.equipped[item.type]) userData.equipped[item.type] = item.id;
            saveEconomy();

            return interaction.reply({ content: `🎉 مبروك! قمت بشراء **${item.name}** مقابل ${formatEco(item.price)}.` });
        }

        if (commandName === 'profile') {
            const target = options.getUser('user') || user;
            const userData = getEco(target.id);
            const rank = getRank(userData.level);
            const nextLvl = userData.level * 500;

            const ship = SPACE_SHOP.find(i => i.id === userData.equipped.ship)?.name || 'None';
            const weapon = SPACE_SHOP.find(i => i.id === userData.equipped.weapon)?.name || 'None';
            const shield = SPACE_SHOP.find(i => i.id === userData.equipped.shield)?.name || 'None';

            const embed = new EmbedBuilder()
                .setColor(rank.color)
                .setTitle(`👨‍🚀 EXPLORER PROFILE: ${target.username}`)
                .setThumbnail(target.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: '🎖️ الرتبة', value: `**${rank.name}**`, inline: true },
                    { name: '⭐ المستوى', value: `**${userData.level}**`, inline: true },
                    { name: '📊 الخبرة (XP)', value: `**${userData.xp} / ${nextLvl}**`, inline: true },
                    { name: '🛰️ المعدات المجهزة', value: `🛸 **Ship:** ${ship}\n🛡️ **Shield:** ${shield}\n🔫 **Weapon:** ${weapon}` }
                )
                .setFooter({ text: 'Keep exploring to gain XP!' });
            return interaction.reply({ embeds: [embed] });
        }

        if (commandName === 'inventory') {
            const userData = getEco(userId);
            if (userData.inventory.length === 0) return interaction.reply({ content: '📦 مخزونك فارغ حالياً.', ephemeral: true });
            
            const list = userData.inventory.map(id => {
                const item = SPACE_SHOP.find(i => i.id === id);
                return `${item.emoji} **${item.name}** ${userData.equipped[item.type] === id ? '*(Equipped)*' : ''}`;
            }).join('\n');

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setTitle('🎒 SPACE INVENTORY')
                .setThumbnail('attachment://economy.png')
                .setDescription(list);
            return interaction.reply({ 
                embeds: [embed],
                files: [{ attachment: ICONS.economy, name: 'economy.png' }]
            });
        }

        if (commandName === 'leaderboard') {
            return handleLeaderboard(interaction);
        }



        // إعدادات الإدارة
        if (commandName === 'set-autorole') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: '❌ للإداريين فقط.', ephemeral: true });
            const role = options.getRole('role');
            autoRoles.set(guildId, role.id);
            // حفظ التغييرات للملف
            fs.writeFileSync(autoRolesPath, JSON.stringify(Object.fromEntries(autoRoles)), 'utf8');
            return interaction.reply({ content: `✅ تم تعيين الرتبة التلقائية إلى **${role.name}** بنجاح.` });
        }

        if (commandName === 'config') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: '❌ Admin only.', ephemeral: true });

            const action = options.getString('action');
            const value = options.getString('value');
            const config = getServerConfig(guildId);

            switch(action) {
                case 'set_economy_channel':
                    if (!value) return interaction.reply({ content: '❌ Please provide a channel ID.', ephemeral: true });
                    const channel = interaction.guild.channels.cache.get(value);
                    if (!channel) return interaction.reply({ content: '❌ Invalid channel ID.', ephemeral: true });
                    config.economyChannel = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Economy channel set to <#${value}>` });

                case 'set_admin_role':
                    if (!value) return interaction.reply({ content: '❌ Please provide a role ID.', ephemeral: true });
                    const adminRole = interaction.guild.roles.cache.get(value);
                    if (!adminRole) return interaction.reply({ content: '❌ Invalid role ID.', ephemeral: true });
                    config.adminRole = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Admin role set to <@&${value}>` });

                case 'set_mod_role':
                    if (!value) return interaction.reply({ content: '❌ Please provide a role ID.', ephemeral: true });
                    const modRole = interaction.guild.roles.cache.get(value);
                    if (!modRole) return interaction.reply({ content: '❌ Invalid role ID.', ephemeral: true });
                    config.modRole = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Moderator role set to <@&${value}>` });

                case 'set_verification_log_channel':
                    if (!value) return interaction.reply({ content: '❌ Please provide a channel ID.', ephemeral: true });
                    const vlogChannel = interaction.guild.channels.cache.get(value);
                    if (!vlogChannel) return interaction.reply({ content: '❌ Invalid channel ID.', ephemeral: true });
                    config.verificationLogChannel = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Verification log channel set to <#${value}>` });

                case 'set_verified_role':
                    if (!value) return interaction.reply({ content: '❌ Please provide a role ID.', ephemeral: true });
                    const verifiedRole = interaction.guild.roles.cache.get(value);
                    if (!verifiedRole) return interaction.reply({ content: '❌ Invalid role ID.', ephemeral: true });
                    config.verifiedRole = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Verified role set to <@&${value}>` });

                case 'set_unverified_role':
                    if (!value) return interaction.reply({ content: '❌ Please provide a role ID.', ephemeral: true });
                    const unverifiedRole = interaction.guild.roles.cache.get(value);
                    if (!unverifiedRole) return interaction.reply({ content: '❌ Invalid role ID.', ephemeral: true });
                    config.unverifiedRole = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Unverified role set to <@&${value}>` });

                case 'set_welcome_channel':
                    if (!value) return interaction.reply({ content: '❌ Please provide a channel ID.', ephemeral: true });
                    const welcomeChannel = interaction.guild.channels.cache.get(value);
                    if (!welcomeChannel) return interaction.reply({ content: '❌ Invalid channel ID.', ephemeral: true });
                    config.welcomeChannel = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Welcome channel set to <#${value}>` });

                case 'set_rules_channel':
                    if (!value) return interaction.reply({ content: '❌ Please provide a channel ID.', ephemeral: true });
                    const rulesChannel = interaction.guild.channels.cache.get(value);
                    if (!rulesChannel) return interaction.reply({ content: '❌ Invalid channel ID.', ephemeral: true });
                    config.rulesChannel = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Rules channel set to <#${value}>` });

                case 'set_log_channel':
                    if (!value) return interaction.reply({ content: '❌ Please provide a channel ID.', ephemeral: true });
                    const logChannel = interaction.guild.channels.cache.get(value);
                    if (!logChannel) return interaction.reply({ content: '❌ Invalid channel ID.', ephemeral: true });
                    config.logChannel = value;
                    saveServerConfig(guildId);
                    return interaction.reply({ content: `✅ Log channel set to <#${value}>` });

                case 'view':
                    const configEmbed = new EmbedBuilder()
                        .setColor('#7289da')
                        .setTitle('⚙️ Server Configuration')
                        .addFields(
                            { name: 'Economy Channel', value: config.economyChannel ? `<#${config.economyChannel}>` : 'Not set', inline: true },
                            { name: 'Admin Role', value: config.adminRole ? `<@&${config.adminRole}>` : 'Not set', inline: true },
                            { name: 'Moderator Role', value: config.modRole ? `<@&${config.modRole}>` : 'Not set', inline: true },
                            { name: 'Verification Log Channel', value: config.verificationLogChannel ? `<#${config.verificationLogChannel}>` : 'Not set', inline: true },
                            { name: 'Verified Role', value: config.verifiedRole ? `<@&${config.verifiedRole}>` : 'Not set', inline: true },
                            { name: 'Unverified Role', value: config.unverifiedRole ? `<@&${config.unverifiedRole}>` : 'Not set', inline: true },
                            { name: 'Welcome Channel', value: config.welcomeChannel ? `<#${config.welcomeChannel}>` : 'Not set', inline: true },
                            { name: 'Rules Channel', value: config.rulesChannel ? `<#${config.rulesChannel}>` : 'Not set', inline: true },
                            { name: 'Log Channel', value: config.logChannel ? `<#${config.logChannel}>` : 'Not set', inline: true }
                        )
                        .setFooter({ text: 'Galaxy Empire • Configuration' })
                        .setTimestamp();
                    return interaction.reply({ embeds: [configEmbed], ephemeral: true });

                case 'reset':
                    serverConfigs.set(guildId, { ...defaultServerConfig });
                    saveServerConfig(guildId);
                    return interaction.reply({ content: '✅ Server configuration has been reset to defaults.' });
            }
        }

        if (commandName === 'setup-ticket') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: '❌ للإداريين فقط.' });

            // Check bot permissions
            const botPermissions = interaction.channel.permissionsFor(client.user);
            if (!botPermissions.has(PermissionsBitField.Flags.SendMessages)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية إرسال الرسائل في هذا الروم.' });
            }
            if (!botPermissions.has(PermissionsBitField.Flags.EmbedLinks)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية Embed Links في هذا الروم.' });
            }
            if (!botPermissions.has(PermissionsBitField.Flags.AttachFiles)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية Attach Files في هذا الروم.' });
            }

            try {
                const embed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ name: 'GALAXY EMPIRE - SUPPORT PORTAL', iconURL: 'attachment://support.png' })
                    .setTitle('Open a Ticket')
                    .setImage('https://cdn.discordapp.com/attachments/1493016268431822908/1493017554594041956/114265f662ffeeeb65cf982dc0a54e6a.gif?ex=69dd7073&is=69dc1ef3&hm=fbe458d33d360a2332ca5ade30a0979b0bac299627bdc55c35ff16e78f852233&')
                    .setThumbnail('https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69dd6a36&is=69dc18b6&hm=997e4089ed244c4bcf5482a9d4cf4e6e823e712c2df1529718a98279355a43eb&=&width=455&height=455')
                    .setDescription('**Welcome to Galaxy Empire Support!**\n\nIf you need help, our support team is ready to assist you.\n\n**Choose the correct option:**\n<a:moon1:1491441213834793181> **Staff Apply** — apply to become **staff** (private).\n<a:moon2:1491441188824420422> **Support** — bugs / server issues / assistance.\n<a:moon3:1491441398765981867> **Managers Apply** — apply to become a **manager**.\n<a:moon4:1491441354226667653> **Request Role** — request roles like GIF perms / Booster / other perks.\n<:moon5:1491441420161126400> **Report Member** — report a **member** or **staff** (include proof).\n*Note: You must be **18+ years old**, active and show commitment.*\n\nThank you for being part of **Galaxy Empire**! ❤️')
                    .setFooter({ text: 'Galaxy Empire • Support Interface' });

                const row1 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_staff').setLabel('1. Staff Apply').setEmoji(emojiOne).setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_help').setLabel('2. Support').setEmoji(emojiTwo).setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_manager').setLabel('3. Managers Apply').setEmoji(emojiThree).setStyle(ButtonStyle.Secondary)
                );

                const row2 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_role').setLabel('4. Request Role').setEmoji(emojiFour).setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_report').setLabel('5. Report Member').setEmoji(emojiFive).setStyle(ButtonStyle.Secondary)
                );

                await interaction.channel.send({
                    embeds: [embed],
                    components: [row1, row2],
                    files: [{ attachment: ICONS.support, name: 'support.png' }]
                });
                return interaction.editReply({ content: '✅ تم إعداد نظام التذاكر المطور بنجاح.' });
            } catch (err) {
                console.error('[Error] setup-ticket:', err);
                return interaction.editReply({ content: '❌ حدث خطأ غير متوقع. تأكد من أن البوت يمتلك جميع الصلاحيات اللازمة (Send Messages, Embed Links, Attach Files) في هذا الروم.' });
            }
        }

        if (commandName === 'setup-verify') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: '❌ للإداريين فقط.' });

            // Check bot permissions
            const botPermissions = interaction.channel.permissionsFor(client.user);
            if (!botPermissions.has(PermissionsBitField.Flags.SendMessages)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية إرسال الرسائل في هذا الروم.' });
            }
            if (!botPermissions.has(PermissionsBitField.Flags.EmbedLinks)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية Embed Links في هذا الروم.' });
            }
            if (!botPermissions.has(PermissionsBitField.Flags.AttachFiles)) {
                return interaction.editReply({ content: '❌ البوت لا يمتلك صلاحية Attach Files في هذا الروم.' });
            }

            try {
                const req = options.getRole('required');
                const gen = options.getRole('general');
                const male = options.getRole('male');
                const female = options.getRole('female');

                const embedHub = new EmbedBuilder()
                    .setAuthor({ name: 'GALAXY EMPIRE • VERIFICATION HUB', iconURL: client.user.displayAvatarURL({ dynamic: true }) })
                    .setTitle('<a:Animated_Arrow_White:1493306097912643775> VERIFICATION SYSTEM')
                    .setDescription(
                        '🛡️ IDENTITY AUTHENTICATION REQUIRED\n\n' +
                        '✧ ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ <a:attention:1491441213834793181> ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ ✧\n\n' +
                        '<a:Black_Crown:1491441354226667653> WELCOME TO GALAXY EMPIRE\n' +
                        '<a:HY_ping:1491441398765981867> HOW TO START • Click the button below ⚡\n' +
                        '<a:829:1492647149203226795> YOU MUST BE IN A VOICE CHANNEL TO BEGIN\n' +
                        '<a:829:1491857774634733769> ARE HERE FOR YOU\n\n' +
                        '✧ ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯ ✧\n\n' +
                        '🌌 Galaxy Empire v6.0 Best System'
                    )
                    .setThumbnail('https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69dd6a36&is=69dc18b6&hm=997e4089ed244c4bcf5482a9d4cf4e6e823e712c2df1529718a98279355a43eb&')
                    .setFooter({ text: 'Galaxy Empire - By DITCHO @2026 08/04/2026 10:01', iconURL: client.user.displayAvatarURL({ dynamic: true }) });


                const btnRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('vs_start').setLabel('START VERIFICATION').setEmoji(e1).setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('vs_how_it_works').setLabel('HOW IT WORKS').setEmoji(e2).setStyle(ButtonStyle.Secondary)
                );

                const msg = await interaction.channel.send({
                    embeds: [embedHub],
                    components: [btnRow]
                });

                verifyDb[msg.id] = { req: req.id, gen: gen.id, male: male.id, female: female.id };
                fs.writeFileSync(verifyDbPath, JSON.stringify(verifyDb, null, 2));

                return interaction.editReply({ content: '✅ تم إنشاء لوحة التحقق المتطورة بنجاح وتخصيص كافة الرتب.' });
            } catch (err) {
                console.error('[Error] setup-verify:', err);
                return interaction.editReply({ content: '❌ حدث خطأ غير متوقع. تأكد من أن البوت يمتلك جميع الصلاحيات اللازمة (Send Messages, Embed Links, Attach Files) في هذا الروم.' });
            }
        }
    }

    if (interaction.isButton() && interaction.customId === 'vs_start') {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: '❌ لا تملك صلاحية لتوثيق الأعضاء.', ephemeral: true });

        const config = verifyDb[interaction.message.id];
        if (!config) return interaction.reply({ content: '❌ اللوحة قديمة ولن تعمل، يرجى إنشاء لوحة جديدة.', ephemeral: true });

        const validKeywords = ['verfication', 'verification', '𝐕𝐞𝐫𝐢𝐟𝐢𝐜𝐚𝐭𝐢𝐨𝐧'];
        const targetVCs = interaction.guild.channels.cache.filter(c => {
            if (!c.isVoiceBased()) return false;
            const nameLower = c.name.toLowerCase();
            return validKeywords.some(keyword => nameLower.includes(keyword) || c.name.includes(keyword));
        });

        // Get unverified role from config or use the verification panel's required role
        const serverConfig = getServerConfig(interaction.guild.id);
        const unverifiedRoleId = serverConfig.unverifiedRole || config.req;
        const unverifiedRole = interaction.guild.roles.cache.get(unverifiedRoleId);

        const membersInVc = [];
        targetVCs.forEach(vc => {
            vc.members.forEach(m => {
                if (!m.user.bot && m.id !== interaction.user.id) {
                    // Only show members with unverified role
                    if (unverifiedRole && m.roles.cache.has(unverifiedRole.id)) {
                        membersInVc.push({ member: m, vcName: vc.name });
                    }
                }
            });
        });

        if (membersInVc.length === 0) {
            const emptyEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setAuthor({ name: '✦ SYSTEM ALERT', iconURL: interaction.client.user.displayAvatarURL() })
                .setDescription('❌ **لا يوجد أعضاء بانتظار التوثيق!**\n\nيجب أن يتواجد العضو المراد توثيقه في إحدى الرومات الصوتية المخصصة للتوثيق (Verification VCs).')
                .setFooter({ text: 'Galaxy Security - Voice Protocol' });
            return interaction.reply({ embeds: [emptyEmbed], ephemeral: true });
        }

        const options = membersInVc.slice(0, 25).map(obj => {
            return {
                label: obj.member.user.tag.substring(0, 50),
                description: `متواجد في: ${obj.vcName}`,
                value: obj.member.id,
                emoji: '👤'
            };
        });

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId(`vs_dropdown_${interaction.message.id}`)
                .setPlaceholder('🔍 اختر العضو المنتظر من القائمة...')
                .addOptions(options)
        );

        const modernEmbed = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ 
                name: '✦ GALAXY EMPIRE VERIFICATION SELECTION', 
                iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
            })
            .setTitle('👥 المرحلة الأولى: اختيار العضو')
            .setDescription('الرجاء اختيار العضو المتواجد حالياً في الروم الصوتي لإتمام العملية.\n\n> ⚠️ *الأسماء الظاهرة في هذه القائمة تعود للأعضاء المتواجدين داخل رومات التوثيق المخصصة فقط (Verification VCs).*')
            .setFooter({ text: `Galaxy Empire • Protocol System`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

        return interaction.reply({ embeds: [modernEmbed], components: [row], ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId.startsWith('explore_')) {
        const userData = getEco(userId);
        const action = interaction.customId.split('_')[1];
        
        // منع الآخرين من التفاعل
        if (interaction.message.interaction && interaction.message.interaction.user.id !== userId) {
            return interaction.reply({ content: '❌ هذه الرحلة ليست لك!', ephemeral: true });
        }

        const now = Date.now();
        const cooldown = 4 * 60 * 60 * 1000;
        if (userData.cooldowns.explore && now < userData.cooldowns.explore + cooldown) {
            return interaction.update({ content: '⚠️ رحلة قيد التنفيذ أو لم تنتهِ المدة المطلوبة.', embeds: [], components: [] });
        }

        // Show traveling animation first
        const travelingEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ name: 'Galaxy Empire • Space Expedition', iconURL: user.displayAvatarURL() })
            .setTitle('🚀 Traveling...')
            .setDescription('Initiating warp drive sequence...\\n\\n`████░░░░░░░░░░░░░░` 25%\\n\\n*Scanning sector for anomalies...*')
            .setThumbnail('attachment://economy.png')
            .setFooter({ text: 'Galaxy Empire • Expedition in Progress', iconURL: client.user.displayAvatarURL() });

        await interaction.update({ embeds: [travelingEmbed], components: [] });

        // Wait 2.5 seconds for travel simulation
        await new Promise(resolve => setTimeout(resolve, 2500));

        let base, risk;
        let outcomeText = '';
        let locationEmoji = '';

        switch(action) {
            case 'planet':
                base = Math.floor(Math.random() * 701) + 800; // 800-1500
                risk = 0.3; // 30% risk
                outcomeText = 'Abandoned Planet Surface';
                locationEmoji = '🌑';
                break;
            case 'station':
                base = Math.floor(Math.random() * 301) + 300; // 300-600
                risk = 0.05; // 5% risk
                outcomeText = 'Deep Space Station';
                locationEmoji = '🛰️';
                break;
            case 'danger':
                base = Math.floor(Math.random() * 3001) + 2000; // 2000-5000
                risk = 0.6; // 60% risk
                outcomeText = 'Uncharted Danger Zone';
                locationEmoji = '🌌';
                break;
        }

        userData.cooldowns.explore = now;
        
        const success = Math.random() > risk;

        // Main choices row (always shown after result)
        const mainChoicesRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_main').setLabel('Main Menu').setEmoji('🏠').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('eco_mine').setLabel('Explore Again').setEmoji('🚀').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('eco_work').setLabel('Work').setEmoji('💼').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('eco_inventory').setLabel('Inventory').setEmoji('🎒').setStyle(ButtonStyle.Secondary)
        );

        if (success) {
            const shipBonus = userData.equipped.ship ? (SPACE_SHOP.find(s => s.id === userData.equipped.ship)?.boost || 0) : 0;
            const lvlBonus = userData.level * 0.05;
            const totalBonus = shipBonus + lvlBonus;
            const finalReward = Math.floor(base * (1 + totalBonus));
            
            userData.wallet += finalReward;
            addXp(userId, 200);

            // Cool themed success embed
            const successEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setAuthor({ name: 'Galaxy Empire • Discovery Log', iconURL: user.displayAvatarURL() })
                .setTitle(`${locationEmoji} Mission Complete!`)
                .setDescription(
                    `**Location:** ${outcomeText}\\n` +
                    `**Status:** ✅ Expedition Successful\\n\\n` +
                    `💎 **Discovered Treasure**\\n` +
                    `Found: **${formatEco(finalReward)}** worth of Galactic Credits\\n\\n` +
                    `📊 **Mission Stats**\\n` +
                    `• Ship Bonus: +${(shipBonus * 100).toFixed(0)}%\\n` +
                    `• Level Bonus: +${(lvlBonus * 100).toFixed(0)}%\\n` +
                    `• Total Multiplier: +${(totalBonus * 100).toFixed(0)}%\\n\\n` +
                    `⏰ *Next expedition available in 4 hours*`
                )
                .setThumbnail('attachment://economy.png')
                .setFooter({ text: `Expedition by ${user.username} • Galaxy Empire`, iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            saveEconomy();
            return interaction.editReply({ embeds: [successEmbed], components: [mainChoicesRow] });
        } else {
            const loss = Math.floor(userData.wallet * 0.1); // خسارة 10%
            userData.wallet -= loss;

            // Cool themed failure embed
            const failureEmbed = new EmbedBuilder()
                .setColor('#e74c3c')
                .setAuthor({ name: 'Galaxy Empire • Emergency Report', iconURL: user.displayAvatarURL() })
                .setTitle(`${locationEmoji} Mission Failed!`)
                .setDescription(
                    `**Location:** ${outcomeText}\\n` +
                    `**Status:** ❌ Critical Failure\\n\\n` +
                    `⚠️ **Emergency Protocol Activated**\\n` +
                    `Hull damage sustained! Emergency jettison required.\\n` +
                    `**Lost Cargo:** ${formatEco(loss)}\\n\\n` +
                    `💡 *Tip: Upgrade your ship for better survival odds*\\n\\n` +
                    `⏰ *Recovery time: 4 hours*`
                )
                .setThumbnail('attachment://economy.png')
                .setFooter({ text: `Expedition by ${user.username} • Galaxy Empire`, iconURL: client.user.displayAvatarURL() })
                .setTimestamp();

            saveEconomy();
            return interaction.editReply({ embeds: [failureEmbed], components: [mainChoicesRow] });
        }
    }

    if (interaction.isButton() && interaction.customId === 'vs_how_it_works') {
        return interaction.reply({ content: 'ℹ️ **كيف يعمل نظام التوثيق:**\nيجب على الإداري التواجد في الغرفة الصوتية مع العضو، ثم النقر على "Start Verification" واختيار العضو من القائمة لمنحه الرتب المناسبة حسب جنسه بطريقة آمنة.', ephemeral: true });
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('vs_dropdown_')) {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;
        
        const msgId = interaction.customId.replace('vs_dropdown_', '');
        const config = verifyDb[msgId];
        if (!config) return interaction.update({ content: '❌ البيانات مفقودة، الجأ لإنشاء لوحة جديدة.', components: [] });

        const targetId = interaction.values[0];

        // تحديث حالة الأعضاء لضمان دقة الروم الصوتي وتجنب أخطاء الكاش
        const targetMember = await interaction.guild.members.fetch(targetId).catch(() => null);
        const modMember = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);

        if (!targetMember) {
            const notFoundEmbed = new EmbedBuilder().setColor('#2b2d31').setDescription('❌ **خطأ:** العضو غير موجود في السيرفر حالياً.');
            return interaction.update({ content: '', embeds: [notFoundEmbed], components: [] });
        }
        
        if (!targetMember.roles.cache.has(config.req)) {
            const noRoleEmbed = new EmbedBuilder().setColor('#2b2d31').setDescription(`❌ **خطأ:** العضو المختار لا يمتلك الرتبة المطلوبة <@&${config.req}>.`);
            return interaction.update({ content: '', embeds: [noRoleEmbed], components: [] });
        }
        
        const modVoice = modMember?.voice?.channelId;
        const targetVoice = targetMember?.voice?.channelId;

        if (!modVoice || !targetVoice || modVoice !== targetVoice) {
            const errEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ name: '✦ SECURITY REJECTION', iconURL: client.user.displayAvatarURL() })
                .setTitle('🚫 انقطاع تطابق الاتصال الصوتي')
                .setDescription(`⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\n**تم إيقاف عملية التوثيق لأسباب أمنية.**\nيجب أن تتواجد مع ${targetMember} في **الروم الصوتي ذاته** لضمان سير العملية بصلاحيات آمنة.\n\n**📡 حالة الاتصال الحالية:**\n> **أنت:** ${modVoice ? `<#${modVoice}>` : '\`غير متصل\`'}\n> **الهدف:** ${targetVoice ? `<#${targetVoice}>` : '\`غير متصل\`'}\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯`)
                .setFooter({ text: 'Galaxy Security - Secure Interface', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });
            return interaction.reply({ embeds: [errEmbed], ephemeral: true });
        }

        const embedGender = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ 
                name: '[] GALAXY EMPIRE GENDER SELECTION', 
                iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
            })
            .setTitle('⚧️ Step 2: Gender Registration')
            .setDescription(`⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\n**TARGET USER**\n${targetMember}\n\`${targetMember.user.tag}\`\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\n\n⚧️ **SELECT GENDER**\nWhat is the verified gender of this user?\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯`)
            .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `Galaxy Empire • Phase 2` });

        // حفظ targetId و messageId لتمريره إلى الأزرار
        const btnRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`vsg_m_${targetId}_${msgId}`).setLabel('Male').setEmoji('👨').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId(`vsg_f_${targetId}_${msgId}`).setLabel('Female').setEmoji('👩').setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary)
        );

        return interaction.update({ content: '', embeds: [embedGender], components: [btnRow] });
    }

    if (interaction.isButton()) {
        if (interaction.customId.startsWith('vsg_')) {
            const [, gender, tId, msgId] = interaction.customId.split('_');
            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: '❌ اختفى العضو من السيرفر!', embeds: [], components: [] });

            const genderText = gender === 'm' ? '👨 Male (ذكر)' : '👩 Female (أنثى)';
            const embedUpdate = new EmbedBuilder()
                .setColor('#000000')
                .setAuthor({ 
                    name: '✦ GALAXY EMPIRE STAFF CHECK', 
                    iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
                })
                .setDescription(`### 🛡️ الخطوة الثالثة: التحقق الإداري\n\n**العضو المستهدف:** ${targetMember} (\`${targetMember.user.tag}\`)\n**الجنس المُختار:** ${genderText}\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\nهل هذا العضو عضو إداري (Staff) في سيرفر آخر؟`)
                .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `Galaxy Empire • Phase 3`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

            const btnRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`vsa_${tId}_${gender}_yes_${msgId}`).setLabel('Yes - Staff').setEmoji('✅').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId(`vsa_${tId}_${gender}_no_${msgId}`).setLabel('No - Regular').setEmoji('❌').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [embedUpdate], components: [btnRow] });
        }

        if (interaction.customId.startsWith('vsa_')) {
            const [, tId, gender, staffResult, msgId] = interaction.customId.split('_');
            const config = verifyDb[msgId];
            if (!config) return interaction.update({ content: '❌ اللوحة قديمة ولن تعمل.', embeds: [], components: [] });

            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: '❌ اختفى العضو من السيرفر!', embeds: [], components: [] });

            if (staffResult === 'yes') {
                const blacklistEmbed = new EmbedBuilder()
                    .setColor('#000000')
                    .setAuthor({ 
                        name: '✦ GALAXY EMPIRE BLACKLIST CHECK', 
                        iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
                    })
                    .setDescription(`### 🛑 الخطوة الرابعة: فحص القائمة السوداء\n\n**العضو المستهدف:** ${targetMember} (\`${targetMember.user.tag}\`)\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\nلقد أشرت إلى أن العضو إداري في سيرفر آخر. هل السيرفر من ضمن **القائمة السوداء (Blacklist)**؟\n*(أمثلة: Hyp أو Phantom أو Ego)*`)
                    .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
                    .setFooter({ text: `Galaxy Empire • Security Phase`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

                const blacklistRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`vsb_${tId}_${gender}_yes_${msgId}`).setLabel('Yes - Blacklisted').setEmoji('🛑').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId(`vsb_${tId}_${gender}_no_${msgId}`).setLabel('No - Normal Server').setEmoji('✅').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary)
                );

                return interaction.update({ content: '', embeds: [blacklistEmbed], components: [blacklistRow] });
            }

            // تحديد الرتب بناءً على الجنس
            const genderRole = gender === 'm' ? config.male : config.female;
            const genderName = gender === 'm' ? 'ذكر 👨' : 'أنثى 👩';

            // يحصل على الرتبة العامة + رتبة الجنس المعين
            await targetMember.roles.add([config.gen, genderRole]).catch(() => {});
            await targetMember.roles.remove(config.req).catch(() => {});

            // تحديث إحصائيات الموثق (Leaderboard)
            const moderatorId = interaction.user.id;
            if (!vStats[moderatorId]) vStats[moderatorId] = { total: 0, male: 0, female: 0 };
            vStats[moderatorId].total++;
            if (gender === 'm') vStats[moderatorId].male++; else vStats[moderatorId].female++;
            fs.writeFileSync(vStatsPath, JSON.stringify(vStats, null, 2));

            // Send detailed verification log
            const serverConfig = getServerConfig(interaction.guild.id);
            if (serverConfig.verificationLogChannel) {
                const logChannel = interaction.guild.channels.cache.get(serverConfig.verificationLogChannel);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#2ecc71')
                        .setAuthor({ name: '✅ Verification Successful', iconURL: client.user.displayAvatarURL({ dynamic: true }) })
                        .setDescription('**Detailed Verification Process Log**')
                        .addFields(
                            { name: 'Verified User', value: `${targetMember} (\`${targetMember.user.tag}\`)`, inline: true },
                            { name: 'User ID', value: targetMember.id, inline: true },
                            { name: 'Gender Assigned', value: genderName, inline: true },
                            { name: 'Roles Given', value: `<@&${config.gen}>, <@&${genderRole}>`, inline: true },
                            { name: 'Role Removed', value: `<@&${config.req}>`, inline: true },
                            { name: 'Verified By', value: `${interaction.user} (\`${interaction.user.tag}\`)`, inline: true },
                            { name: 'Timestamp', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true }
                        )
                        .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
                        .setFooter({ text: 'Galaxy Empire • Verification System' })
                        .setTimestamp();

                    await logChannel.send({ embeds: [logEmbed] }).catch(err => console.error('Error sending verification log:', err));
                }
            }

            const successEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setDescription(`✅ **نجاح العملية:** تم توثيق ${targetMember} كـ **${genderName}** وإعطائه الرتب المخصصة بنجاح!`);

            return interaction.update({ content: '', embeds: [successEmbed], components: [] });
        }

        if (interaction.customId.startsWith('vsb_')) {
            const [, tId, gender, isBlacklisted, msgId] = interaction.customId.split('_');
            const config = verifyDb[msgId];
            if (!config) return interaction.update({ content: '❌ اللوحة قديمة ولن تعمل.', embeds: [], components: [] });

            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: '❌ اختفى العضو من السيرفر!', embeds: [], components: [] });

            if (isBlacklisted === 'yes') {
                await targetMember.ban({ reason: 'إداري في سيرفر ضمن القائمة السوداء (التحقق الأمني)' }).catch(() => {});
                const rejectEmbed = new EmbedBuilder()
                    .setColor('#e74c3c')
                    .setDescription(`❌ **رفض وحظر:** تم إيقاف توثيق ${targetMember} وحظره نهائياً لتواجده كإداري في سيرفر ضمن القائمة السوداء (Blacklist).`);
                return interaction.update({ content: '', embeds: [rejectEmbed], components: [] });
            } else {
                const modal = new ModalBuilder()
                    .setCustomId(`vsm_${tId}_${gender}_${msgId}`)
                    .setTitle('سجل التوثيق (Verification Log)');

                const serverNameInput = new TextInputBuilder()
                    .setCustomId('serverNameInput')
                    .setLabel('اسم السيرفر / Link Source:')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('مثال: Galaxy System')
                    .setRequired(true);

                modal.addComponents(
                    new ActionRowBuilder().addComponents(serverNameInput)
                );

                return interaction.showModal(modal);
            }
        }
        if (interaction.customId === 'vsr_cancel') {
            return interaction.update({ content: '❌ تم إلغاء العملية.', embeds: [], components: [] });
        }
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('app_modal_')) {
        const parts = interaction.customId.split('_');
        const action = parts[2]; // accept, deny
        const logChannelId = appType === 'staff' 
            ? (action === 'accept' ? APP_CHANNELS.staffApproved : APP_CHANNELS.staffDenied)
            : (action === 'accept' ? APP_CHANNELS.managerApproved : APP_CHANNELS.managerDenied);
                
        const logChannel = interaction.guild.channels.cache.get(logChannelId);
        
        const statusEmbed = new EmbedBuilder()
            .setColor(action === 'accept' ? '#2ecc71' : '#e74c3c')
            .setTitle(`Application ${action === 'accept' ? 'Approved' : 'Denied'}`)
            .setDescription(`**User:** ${targetUser} (${targetUser.username})\n**Type:** ${appType}\n**Moderator:** ${interaction.user}\n**Reason:** ${reason}\n\n**Application Details:**\n${interaction.message.embeds[0].description}`)
            .setTimestamp();

        if (logChannel) logChannel.send({ embeds: [statusEmbed] });
        await targetUser.send(`🔔 نتيجة تقديمك: تم **${action === 'accept' ? 'قبولك' : 'رفضك'}** في طاقم الـ ${appType}.\n**السبب:** ${reason}`).catch(() => {});
                
        return interaction.reply({ content: `✅ تم إرسال القرار مع السبب بنجاح.`, ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('vsm_')) {
        const [, tId, gender, msgId] = interaction.customId.split('_');
        const serverName = interaction.fields.getTextInputValue('serverNameInput');

        const config = verifyDb[msgId];
        if (!config) return interaction.reply({ content: '❌ اللوحة قديمة ولن تعمل.', ephemeral: true });

        const targetUser = await client.users.fetch(tId).catch(() => null);
        const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
        if (!targetMember) return interaction.reply({ content: '❌ اختفى العضو من السيرفر!', ephemeral: true });

        const genderRole = gender === 'm' ? config.male : config.female;
        const genderNameAr = gender === 'm' ? 'ذكر 👨' : 'أنثى 👩';
        const genderName = gender === 'm' ? 'Male' : 'Female';

        // Find roles by name
        const unverifiedRole = interaction.guild.roles.cache.find(r => r.name === 'Unverified');
        const verifiedRole = interaction.guild.roles.cache.find(r => r.name === 'Verified');
        const auroraRole = interaction.guild.roles.cache.find(r => r.name === 'Aurora');
        const orionRole = interaction.guild.roles.cache.find(r => r.name === 'Orion');

        // Remove Unverified role and add Verified role
        const rolesToAdd = [config.gen, genderRole];
        const rolesToRemove = [config.req];
        
        if (unverifiedRole) rolesToRemove.push(unverifiedRole.id);
        if (verifiedRole) rolesToAdd.push(verifiedRole.id);
        
        // Add gender-specific roles
        if (gender === 'f' && auroraRole) rolesToAdd.push(auroraRole.id);
        if (gender === 'm' && orionRole) rolesToAdd.push(orionRole.id);
        
        await targetMember.roles.add(rolesToAdd).catch(() => {});
        await targetMember.roles.remove(rolesToRemove).catch(() => {});

        // تحديث إحصائيات الموثق (Leaderboard)
        const moderatorId = interaction.user.id;
        if (!vStats[moderatorId]) vStats[moderatorId] = { total: 0, male: 0, female: 0, history: [] };
        if (!vStats[moderatorId].history) vStats[moderatorId].history = [];

        vStats[moderatorId].total++;
        if (gender === 'm') vStats[moderatorId].male++; else vStats[moderatorId].female++;
        
        // سجل العملية زمنياً (للتوب الأسبوعي)
        vStats[moderatorId].history.push({ t: Date.now(), g: gender });
        
        // تنظيف البيانات القديمة التي مر عليها أكثر من 7 أيام
        const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        vStats[moderatorId].history = vStats[moderatorId].history.filter(h => h.t > sevenDaysAgo);

        fs.writeFileSync(vStatsPath, JSON.stringify(vStats, null, 2));

        // --- إرسال سجل التوثيق (Verification Log) ---
        const logChannelId = '1473358129705128019';
        const logChannel = interaction.guild.channels.cache.get(logChannelId);
        if (logChannel) {
            const recordId = Math.random().toString(16).toUpperCase().substring(2, 14);
            const accountAge = Math.floor((Date.now() - targetUser.createdTimestamp) / (1000 * 60 * 60 * 24));
            
            const logEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setAuthor({ name: 'GALAXY SECURITY • VERIFICATION LOG', iconURL: client.user.displayAvatarURL() })
                .setTitle('✅ Verified')
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setDescription(`👤 **USER INFORMATION**\n**User:** ${targetUser}\n**Tag:** ${targetUser.username} (${targetUser.id})\n**Account Age:** ${accountAge} days\n\n📊 **VERIFICATION DATA**\n👫 **Gender:** ${genderName}\n🔗 **Link Source:** ${serverName}\n\n👑 **AUTHORIZED BY**\n${interaction.user} (${interaction.user.username})\n📍 **Channel:** <#${interaction.channelId}>`)
                .setFooter({ text: `Record ID: ${recordId} • Galaxy System - Verification Operations`, iconURL: interaction.guild.iconURL() })
                .setTimestamp();

            await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
        }

        const successEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setDescription(`✅ **نجاح العملية:** تم تسجيل التوثيق بنجاح! تم اعتماد ${targetMember} كـ **${genderNameAr}**، وهو يعمل كإداري في سيرفر: **${serverName}**.`);

        return interaction.update({ content: '', embeds: [successEmbed], components: [] });
    }

    // --- الشق الثاني: التفاعلات مع الأزرار (Buttons) للتذاكر ---
    if (interaction.isButton()) {
        // --- التعامل مع أزرار التقديمات ---
        if (interaction.customId.startsWith('app_')) {
            const parts = interaction.customId.split('_');
            let action, targetId, appType;
            
            // سحب البيانات من النهاية لتجنب تداخل الشرطات السفلية في الـ action
            if (parts.includes('staff') || parts.includes('manager')) {
                appType = parts.pop();
                targetId = parts.pop();
            } else {
                targetId = parts.pop();
                appType = null;
            }
            action = parts.slice(1).join('_');

            const targetUser = await client.users.fetch(targetId).catch(() => null);
            if (!targetUser) return interaction.reply({ content: '❌ لم يتم العثور على المستخدم.', ephemeral: true });

            if (action === 'accept' || action === 'deny') {
                const logChannelId = appType === 'staff' 
                    ? (action === 'accept' ? APP_CHANNELS.staffApproved : APP_CHANNELS.staffDenied)
                    : (action === 'accept' ? APP_CHANNELS.managerApproved : APP_CHANNELS.managerDenied);
                
                const logChannel = interaction.guild.channels.cache.get(logChannelId);
                const statusEmbed = new EmbedBuilder()
                    .setColor(action === 'accept' ? '#2ecc71' : '#e74c3c')
                    .setTitle(`Application ${action === 'accept' ? 'Approved' : 'Denied'}`)
                    .setDescription(`**User:** ${targetUser} (${targetUser.username})\n**Type:** ${appType}\n**Moderator:** ${interaction.user}\n\n**Application Details:**\n${interaction.message.embeds[0].description}`)
                    .setTimestamp();

                if (logChannel) logChannel.send({ embeds: [statusEmbed] });
                await targetUser.send(`🔔 نتيجة تقديمك: تم **${action === 'accept' ? 'قبولك' : 'رفضك'}** في طاقم الـ ${appType}.`).catch(() => {});
                
                return interaction.reply({ content: `✅ تم ${action === 'accept' ? 'قبول' : 'رفض'} العضو بنجاح وتم إبلاغه.`, ephemeral: true });
            }

            if (action === 'accept_reason' || action === 'deny_reason') {
                const modal = new ModalBuilder()
                    .setCustomId(`app_modal_${action}_${targetId}_${appType}`)
                    .setTitle(`Reason for ${action.startsWith('accept') ? 'Acceptance' : 'Denial'}`);

                const reasonInput = new TextInputBuilder()
                    .setCustomId('reasonInput')
                    .setLabel('السبب / Reason:')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
                return interaction.showModal(modal);
            }

            if (action === 'open_ticket') {
                const tName = `ticket-${targetUser.username}`;
                // إنشاء تذكرة جديدة بين الشخص والإدارة
                const tChannel = await interaction.guild.channels.create({
                    name: tName,
                    type: ChannelType.GuildText,
                    permissionOverwrites: [
                        { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                        { id: targetUser.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
                        { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
                    ]
                });
                
                await tChannel.send(`${targetUser} | ${interaction.user} قام بفتح هذه التذكرة لمناقشة التقديم.`);
                return interaction.reply({ content: `✅ تم فتح التذكرة بنجاح: ${tChannel}`, ephemeral: true });
            }
        }

        if (interaction.customId.startsWith('ticket_')) {
            const type = interaction.customId.split('_')[1];
            
            // التعامل الخاص مع التقديمات (Staff / Manager)
            if (type === 'staff' || type === 'manager') {
                try {
                    const questions = type === 'staff' ? appQuestions : managerQuestions;
                    const startEmbed = new EmbedBuilder()
                        .setColor('#000000')
                        .setTitle('🚀 بداء التقديم | Application Started')
                        .setDescription(`أهلاً بك يا ${interaction.user}!\nلقد بدأت عملية التقديم على **${type === 'staff' ? 'Staff' : 'Manager'}**.\n\nالرجاء الإجابة على الأسئلة التالية بدقة.`)
                        .setFooter({ text: 'Galaxy Empire • Recruitment' });

                    await interaction.user.send({ embeds: [startEmbed] });
                    await interaction.user.send(`**السؤال الأول:**\n${questions[0].text}`);
                    
                    appSessions.set(interaction.user.id, {
                        type,
                        questions,
                        step: 0,
                        answers: [],
                        startTime: Date.now(),
                        guildId: interaction.guild.id
                    });

                    return interaction.reply({ content: '✅ تم إرسال الأسئلة إليك في الخاص (DM). يرجى التحقق من رسائلك.', ephemeral: true });
                } catch (err) {
                    return interaction.reply({ content: '❌ لا يمكنني مراسلتك في الخاص! يرجى فتح الخاص (DMs) والمحاولة مرة أخرى.', ephemeral: true });
                }
            }

            const tChannelName = `ticket-${interaction.user.username}`;
            if (interaction.guild.channels.cache.find(c => c.name === tChannelName.toLowerCase())) return interaction.reply({ content: `❌ لديك تذكرة سابقة.`, ephemeral: true });
            
            const ticketChannel = await interaction.guild.channels.create({
                name: tChannelName, type: ChannelType.GuildText,
                permissionOverwrites: [{ id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] }, { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }]
            });

            let introMsg = 'أهلاً بك، فريق الدعم متواجد هنا لمساعدتك.';
            if (type === 'staff') introMsg = 'أهلاً بك في التقديم على الإدارة، يرجى كتابة سيرتك الذاتية.';
            if (type === 'report') introMsg = 'أهلاً بك، يرجى إرفاق الدليل (الفيديو/الصور) واسم الشخص المشتكى عليه.';
            if (type === 'manager') introMsg = 'أهلاً بك في التقديم على المنصب الإداري الأعلى، يرجى تقديم مبرراتك.';
            if (type === 'role') introMsg = 'أهلاً بك، يرجى طلب الرتبة التي ترغب بها (GIF / Booster / Perks).';
            if (type === 'help') introMsg = 'أهلاً بك في قسم المساعدة التقنية للبوت والسيرفر.';

            const embed = new EmbedBuilder().setColor('#2b2d31').setTitle('🎫 تذكرة جديدة').setDescription(`${interaction.user} ${introMsg}`);
            const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('close_ticket').setLabel('🔒 إغلاق التذكرة').setStyle(ButtonStyle.Danger));
            await ticketChannel.send({ content: `${interaction.user} | @here`, embeds: [embed], components: [row] });
            return interaction.reply({ content: `✅ تم إنشاء تذكرتك: ${ticketChannel}`, ephemeral: true });
        }
        if (interaction.customId === 'close_ticket') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) return interaction.reply({ content: '❌ للإدارة فقط تفعيل هذا الخيار.', ephemeral: true });
            await interaction.reply('🔒 جاري الإغلاق والحذف...');
            setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
        }
    }
    } catch (err) {
        console.error('[Global Error] interactionCreate crash:', err);
        try {
            const errStr = `❌ حدث خطأ أثناء تشغيل الأمر: ${err.message}`;
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: errStr }).catch(() => {});
            } else {
                await interaction.reply({ content: errStr, ephemeral: true }).catch(() => {});
            }
        } catch (e) {}
    }
});

async function updateAutoLeaderboard() {
    const guild = client.guilds.cache.first(); // Assuming the bot is in one main guild, or use a specific ID
    if (!guild) return;

    const channel = await guild.channels.fetch(leaderboardConfig.channelId).catch(() => null);
    if (!channel) return;

    const embed = generateLeaderboardEmbed(guild, 'weekly');
    embed.setTitle('🏆 WEEKLY VERIFICATION LEADERBOARD (Auto-Update)');
    embed.setFooter({ text: `Next update in 24 hours • Last update: ${new Date().toLocaleString()}` });

    try {
        if (leaderboardConfig.messageId) {
            const msg = await channel.messages.fetch(leaderboardConfig.messageId).catch(() => null);
            if (msg) {
                await msg.edit({ embeds: [embed] });
            } else {
                const newMsg = await channel.send({ embeds: [embed] });
                leaderboardConfig.messageId = newMsg.id;
            }
        } else {
            const newMsg = await channel.send({ embeds: [embed] });
            leaderboardConfig.messageId = newMsg.id;
        }
        leaderboardConfig.lastUpdate = Date.now();
        fs.writeFileSync(leaderboardConfigPath, JSON.stringify(leaderboardConfig, null, 2));
    } catch (err) {
        console.error('Error updating auto-leaderboard:', err);
    }
}

function generateLeaderboardEmbed(guild, period = 'lifetime') {
    const now = Date.now();
    const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);
    
    const statsList = [];
    for (const [id, data] of Object.entries(vStats)) {
        let count = 0;
        let male = 0;
        let female = 0;

        if (period === 'weekly') {
            const weeklyHistory = (data.history || []).filter(h => h.t > sevenDaysAgo);
            count = weeklyHistory.length;
            male = weeklyHistory.filter(h => h.g === 'm').length;
            female = weeklyHistory.filter(h => h.g === 'f').length;
        } else {
            count = data.total || 0;
            male = data.male || 0;
            female = data.female || 0;
        }

        if (count > 0) {
            statsList.push({ id, count, male, female });
        }
    }

    const sorted = statsList.sort((a, b) => b.count - a.count).slice(0, 10);
    const totalGlobal = statsList.reduce((acc, curr) => acc + curr.count, 0);
    const activeStaff = statsList.length;

    const medals = ['🥇', '🥈', '🥉'];
    let rankings = sorted.map((stats, index) => {
        const medal = medals[index] || `#${index + 1}`;
        return `${medal} <@${stats.id}> — **${stats.count}** verifications [${stats.male}👨 / ${stats.female}👧]`;
    }).join('\n');

    if (!rankings) rankings = '*No verifications recorded for this period.*';

    return new EmbedBuilder()
        .setColor('#f1c40f')
        .setAuthor({ name: 'GALAXY EMPIRE • VERIFICATION LEADERBOARD', iconURL: guild.iconURL() || client.user.displayAvatarURL() })
        .setTitle(period === 'weekly' ? 'TOP 10 VERIFIERS (Last 7 Days)' : 'TOP 10 VERIFIERS (Life Time)')
        .setThumbnail('https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif')
        .setDescription(`**Period:** ${period === 'weekly' ? 'Weekly' : 'Life Time'}\n**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n**Total Verifications:** ${totalGlobal}\n\n**STAFF RANKINGS**\n${rankings}\n\n**HIGHLIGHTS**\n🏆 **Top Verifier:** ${sorted[0] ? `<@${sorted[0].id}>` : 'None'} (${sorted[0] ? sorted[0].count : 0} verifications)\n👥 **Active Staff:** ${activeStaff}`)
        .setFooter({ text: 'Galaxy System • Verification Protocol' })
        .setTimestamp();
}

// Background task: Update every 24 hours
setInterval(() => {
    const now = Date.now();
    if (now - leaderboardConfig.lastUpdate > 24 * 60 * 60 * 1000) {
        updateAutoLeaderboard();
    }
}, 60 * 60 * 1000); // Check every hour

client.login(process.env.DISCORD_TOKEN);

async function handleDaily(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;
    
    if (userData.cooldowns.daily && now < userData.cooldowns.daily + cooldown) {
        const wait = (userData.cooldowns.daily + cooldown) - now;
        const hours = Math.floor(wait / (1000 * 60 * 60));
        const minutes = Math.floor((wait % (1000 * 60 * 60)) / (1000 * 60));
        return interaction.reply({ 
            content: `⏳ You must wait **${hours}h ${minutes}m** before claiming your daily reward again.`, 
            ephemeral: true 
        });
    }
    
    // Check if streak expired (more than 2 days missed)
    if (userData.lastDailyClaim && now - userData.lastDailyClaim > (3 * 24 * 60 * 60 * 1000)) {
        userData.dailyStreak = 0;
    }
    
    // Calculate streak bonus
    const base = Math.floor(Math.random() * 301) + 500; 
    const bonus = Math.floor(base * (userData.level * 0.05));
    const streakBonus = Math.min(userData.dailyStreak * 50, 500); // Max 500 bonus from streaks
    const reward = base + bonus + streakBonus;

    userData.wallet += reward;
    userData.cooldowns.daily = now;
    userData.lastDailyClaim = now;
    userData.dailyStreak++;
    addXp(userId, 100);
    saveEconomy();
    
    const dailyEmbed = new EmbedBuilder()
        .setColor('#2ecc71')
        .setTitle('🌌 Galaxy Empire • Daily Rewards')
        .setDescription(
            `✅ **Daily Reward Claimed!**\n\n` +
            `💰 **Base Reward:** ${formatEco(base)}\n` +
            `📈 **Level Bonus:** +${formatEco(bonus)}\n` +
            `🔥 **Streak Bonus:** +${formatEco(streakBonus)} (${userData.dailyStreak - 1} day streak)\n` +
            `💎 **Total:** ${formatEco(reward)}\n\n` +
            `📊 Current Streak: ${userData.dailyStreak} days\n` +
            `🎯 XP Gained: +100`
        )
        .setFooter({ text: 'Galaxy Empire • Daily System' })
        .setTimestamp();

    const mainMenuRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
    );
    
    return interaction.reply({ embeds: [dailyEmbed], components: [mainMenuRow] });
}

async function handleWork(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 60 * 60 * 1000; 
    if (userData.cooldowns.work && now < userData.cooldowns.work + cooldown) {
        const wait = (userData.cooldowns.work + cooldown) - now;
        const cooldownEmbed = new EmbedBuilder()
            .setColor('#e74c3c')
            .setTitle('⏳ Cooldown Active')
            .setDescription(`You must wait **${Math.floor(wait / (1000 * 60))}** minutes before working again.`)
            .setFooter({ text: 'Galaxy Empire • Economy System' });
        return interaction.reply({ embeds: [cooldownEmbed], ephemeral: true });
    }

    // Show job selection panel
    const workEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('💼 Galaxy Empire • Job Center')
        .setDescription('Choose a job to perform and earn Galaxy Coins!')
        .addFields(
            { name: '🔧 Engineer', value: 'Earn: 150-350 GC', inline: true },
            { name: '🚀 Pilot', value: 'Earn: 200-400 GC', inline: true },
            { name: '🔬 Scientist', value: 'Earn: 250-450 GC', inline: true }
        )
        .setFooter({ text: 'Select a job below to begin' })
        .setTimestamp();

    const jobRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('work_engineer').setLabel('Engineer').setEmoji('🔧').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('work_pilot').setLabel('Pilot').setEmoji('🚀').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('work_scientist').setLabel('Scientist').setEmoji('🔬').setStyle(ButtonStyle.Primary)
    );

    return interaction.reply({ embeds: [workEmbed], components: [jobRow] });
}

async function handleMine(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 2 * 60 * 60 * 1000; 
    if (userData.cooldowns.mine && now < userData.cooldowns.mine + cooldown) {
        const wait = (userData.cooldowns.mine + cooldown) - now;
        return interaction.reply({ content: `⛏️ انتظر **${Math.floor(wait / (1000 * 60))}** دقيقة قبل التنقيب مجدداً.`, ephemeral: true });
    }

    let toolBoost = 0;
    if (userData.equipped.drill) {
        const drill = SPACE_SHOP.find(i => i.id === userData.equipped.drill);
        if (drill) toolBoost = drill.boost;
    }

    const base = Math.floor(Math.random() * 501) + 100; 
    const toolBonus = Math.floor(base * toolBoost);
    const lvlBonus = Math.floor(base * (userData.level * 0.05));
    const found = base + toolBonus + lvlBonus;

    userData.wallet += found;
    userData.cooldowns.mine = now;
    addXp(userId, 80);
    saveEconomy();

    return interaction.reply({ content: `⛏️ نقبت في حزام كويكبات ووجدت ${formatEco(found)} (Bonus: +${toolBonus + lvlBonus} GC).` });
}

async function handleInventory(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    
    if (userData.inventory.length === 0) {
        const emptyEmbed = new EmbedBuilder()
            .setColor('#e74c3c')
            .setTitle('📦 Inventory Empty')
            .setDescription('Your inventory is empty. Visit the Shop to purchase items!')
            .setFooter({ text: 'Galaxy Empire • Inventory' })
            .setTimestamp();

        const mainMenuRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_shop').setLabel('🛒 Go to Shop').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
        );
        return interaction.reply({ embeds: [emptyEmbed], components: [mainMenuRow] });
    }
    
    const itemList = userData.inventory.map(id => {
        const item = SPACE_SHOP.find(i => i.id === id);
        return `${item.emoji} **${item.name}** - ${item.description || 'No description'} ${userData.equipped[item.type] === id ? '✅ *Equipped*' : ''}`;
    }).join('\n\n');

    const inventoryEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('🎒 Galaxy Empire • Inventory')
        .setDescription(itemList)
        .addFields(
            { name: 'Storage', value: `${userData.inventory.length}/${userData.maxInventory} items`, inline: true }
        )
        .setFooter({ text: 'Galaxy Empire • Inventory' })
        .setTimestamp();

    const menuRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
    );

    return interaction.reply({ embeds: [inventoryEmbed], components: [menuRow] });
}

async function handleLeaderboard(interaction) {
    const sorted = Object.entries(economyData)
        .sort(([, a], [, b]) => (b.wallet + b.bank) - (a.wallet + a.bank))
        .slice(0, 10);

    const medals = ['🥇', '🥈', '🥉'];
    const list = await Promise.all(sorted.map(async ([id, data], index) => {
        const userObj = await client.users.fetch(id).catch(() => ({ username: 'Unknown Explorer' }));
        const medal = medals[index] || `#${index + 1}`;
        return `${medal} **${userObj.username}** — ${formatEco(data.wallet + data.bank)} (Level ${data.level})`;
    }));

    const embed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('🌌 GALAXY EMPIRE - RICHEST EXPLORERS')
        .setDescription(list.join('\n'))
        .setFooter({ text: 'Ranking is based on Total Credits (Wallet + Bank)' })
        .setTimestamp();

    const mainMenuRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
    );

    return interaction.reply({ embeds: [embed], components: [mainMenuRow] });
}

async function handleShop(interaction) {
    const shopEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('🛒 Galaxy Empire • Shop')
        .setDescription('Welcome to the Galaxy Empire Shop! Select a category to browse items.')
        .addFields(
            { name: '💎 Items', value: 'Protection shields, boosters, and more', inline: true },
            { name: '🎭 Custom Role', value: 'Create your own custom role', inline: true },
            { name: '🔊 Custom Temp VC', value: 'Private voice channel', inline: true }
        )
        .setFooter({ text: 'Galaxy Empire • Shop' })
        .setTimestamp();

    const categoryRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('shop_items').setLabel('💎 Items').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('shop_role').setLabel('🎭 Custom Role').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('shop_vc').setLabel('🔊 Custom Temp VC').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
    );

    return interaction.reply({ embeds: [shopEmbed], components: [categoryRow] });
}

// --- وظائف منطقية متقدمة للاقتصاد (UI UI UI UI UI) ---
async function handleRobUI(interaction) {
    const robEmbed = new EmbedBuilder()
        .setColor('#e74c3c')
        .setTitle('🕵️ Galaxy Empire • Robbery')
        .setDescription('Choose a target to attempt to rob from the current voice channel.')
        .setFooter({ text: 'Galaxy Empire • Robbery System' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId('eco_rob_select')
            .setPlaceholder('Select a target to rob...')
            .setMinValues(1)
            .setMaxValues(1)
    );
    return interaction.reply({ embeds: [robEmbed], components: [row], ephemeral: true });
}

async function handleRobSelect(interaction) {
    const targetId = interaction.values[0];
    const target = await client.users.fetch(targetId);
    const userId = interaction.user.id;
    const senderData = getEco(userId);
    const targetData = getEco(targetId);
    const now = Date.now();
    const cooldown = 30 * 60 * 1000;

    if (target.id === userId) return interaction.reply({ content: '❌ You cannot rob yourself!', ephemeral: true });
    if (senderData.cooldowns.rob && now < senderData.cooldowns.rob + cooldown) {
        const wait = (senderData.cooldowns.rob + cooldown) - now;
        return interaction.reply({ content: `⏳ You must wait **${Math.floor(wait / (1000 * 60))}** minutes before robbing again.`, ephemeral: true });
    }
    if (targetData.wallet < 1000) return interaction.reply({ content: '❌ Cannot rob someone with less than 1,000 GC.', ephemeral: true });

    // Show confirmation dialog
    const confirmEmbed = new EmbedBuilder()
        .setColor('#e74c3c')
        .setTitle('🕵️ Confirm Robbery')
        .setDescription(
            `**Target:** ${target}\n` +
            `**Potential Steal:** 200-800 GC\n` +
            `**Potential Loss:** 100-300 GC\n\n` +
            `⚠️ This action has a 30-minute cooldown.`
        )
        .setFooter({ text: 'Galaxy Empire • Robbery System' })
        .setTimestamp();

    const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`rob_confirm_${targetId}`).setLabel('✅ Confirm').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('eco_main').setLabel('❌ Cancel').setStyle(ButtonStyle.Secondary)
    );

    return interaction.update({ embeds: [confirmEmbed], components: [confirmRow] });
}

async function handleTransferUI(interaction) {
    const transferEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('💸 Galaxy Empire • Transfer')
        .setDescription('Select a user to transfer Galaxy Coins to.')
        .setFooter({ text: 'Galaxy Empire • Transfer System' })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId('eco_transfer_select')
            .setPlaceholder('Select recipient...')
    );
    return interaction.reply({ embeds: [transferEmbed], components: [row], ephemeral: true });
}

async function handleTransferSelect(interaction) {
    const targetId = interaction.values[0];
    const modal = new ModalBuilder().setCustomId(`eco_transfer_modal_${targetId}`).setTitle('إرسال حوالة مالية');
    const amountInput = new TextInputBuilder()
        .setCustomId('amount')
        .setLabel('المبلغ المراد تحويله')
        .setPlaceholder('مثلاً: 1000')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(amountInput));
    await interaction.showModal(modal);
}

async function handleTransferModal(interaction) {
    const customIdParts = interaction.customId.split('_');
    const targetId = customIdParts[customIdParts.length - 1];
    const amountStr = interaction.fields.getTextInputValue('amount');
    const amount = amountStr.toLowerCase() === 'all' ? getEco(interaction.user.id).wallet : parseInt(amountStr);
    const userId = interaction.user.id;
    const senderData = getEco(userId);
    const targetData = getEco(targetId);
    const target = await client.users.fetch(targetId);

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: '❌ Invalid amount.', ephemeral: true });
    if (amount > senderData.wallet) return interaction.reply({ content: '❌ You don\'t have enough funds.', ephemeral: true });

    // Show confirmation dialog
    const confirmEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('💸 Confirm Transfer')
        .setDescription(
            `**Recipient:** ${target}\n` +
            `**Amount:** ${formatEco(amount)}\n\n` +
            `⚠️ This action cannot be undone.`
        )
        .setFooter({ text: 'Galaxy Empire • Transfer System' })
        .setTimestamp();

    const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`transfer_confirm_${targetId}_${amount}`).setLabel('✅ Confirm').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('eco_main').setLabel('❌ Cancel').setStyle(ButtonStyle.Danger)
    );

    return interaction.reply({ embeds: [confirmEmbed], components: [confirmRow] });
}

async function handleVaultUI(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    applyInterest(userId);

    const vaultEmbed = new EmbedBuilder()
        .setColor('#7289da')
        .setTitle('🏦 Galaxy Empire • Central Bank')
        .setDescription('Welcome to the Galaxy Empire Central Bank. Deposit your funds safely or withdraw when needed.')
        .addFields(
            { name: '💰 Wallet', value: formatEco(userData.wallet), inline: true },
            { name: '🏦 Bank', value: formatEco(userData.bank), inline: true },
            { name: '📊 Total', value: formatEco(userData.wallet + userData.bank), inline: true }
        )
        .setFooter({ text: 'Galaxy Empire • Banking System' })
        .setTimestamp();

    const vaultRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('eco_vault_dep').setLabel('💵 Deposit').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('eco_vault_with').setLabel('💸 Withdraw').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Secondary)
    );

    return interaction.reply({ embeds: [vaultEmbed], components: [vaultRow] });
}

async function handleVaultDepositUI(interaction) {
    const modal = new ModalBuilder().setCustomId('eco_vault_dep_modal').setTitle('إيداع أموال في البنك');
    const input = new TextInputBuilder().setCustomId('amount').setLabel('المبلغ (أو اكتب all)').setStyle(TextInputStyle.Short).setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    await interaction.showModal(modal);
}

async function handleVaultWithdrawUI(interaction) {
    const modal = new ModalBuilder().setCustomId('eco_vault_with_modal').setTitle('سحب أموال من البنك');
    const input = new TextInputBuilder().setCustomId('amount').setLabel('المبلغ (أو اكتب all)').setStyle(TextInputStyle.Short).setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    await interaction.showModal(modal);
}

async function handleVaultDepositModal(interaction) {
    const userId = interaction.user.id;
    const amountStr = interaction.fields.getTextInputValue('amount');
    const userData = getEco(userId);
    applyInterest(userId);
    let amount;

    if (amountStr.toLowerCase() === 'all') amount = userData.wallet;
    else amount = parseInt(amountStr);

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: '❌ المبلغ غير صالح.', ephemeral: true });
    if (amount > userData.wallet) return interaction.reply({ content: '❌ لا تملك هذا الرصيد.', ephemeral: true });

    userData.wallet -= amount;
    userData.bank += amount;
    saveEconomy();
    return interaction.reply({ content: `🏛️ تم إيداع ${formatEco(amount)} في حسابك البنكي.` });
}

async function handleVaultWithdrawModal(interaction) {
    const userId = interaction.user.id;
    const amountStr = interaction.fields.getTextInputValue('amount');
    const userData = getEco(userId);
    applyInterest(userId);
    let amount;

    if (amountStr.toLowerCase() === 'all') amount = userData.bank;
    else amount = parseInt(amountStr);

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: '❌ المبلغ غير صالح.', ephemeral: true });
    if (amount > userData.bank) return interaction.reply({ content: '❌ لا تملك هذا الرصيد في البنك.', ephemeral: true });

    userData.bank -= amount;
    userData.wallet += amount;
    saveEconomy();
    return interaction.reply({ content: `🏧 تم سحب ${formatEco(amount)} من حسابك البنكي إلى محفظتك.` });
}

async function handleShopRoleModal(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const guild = interaction.guild;
    const member = await guild.members.fetch(userId);
    const price = 2500;

    const roleName = interaction.fields.getTextInputValue('role_name').trim();
    const roleColor = interaction.fields.getTextInputValue('role_color').trim();

    if (!roleName || !roleColor) {
        return interaction.reply({ content: '❌ Please provide both role name and color.', ephemeral: true });
    }

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        return interaction.reply({ content: '❌ I need "Manage Roles" permission to create custom roles.', ephemeral: true });
    }

    try {
        const newRole = await guild.roles.create({
            name: roleName,
            color: roleColor,
            reason: `Custom role purchased by ${interaction.user.tag}`
        });

        await member.roles.add(newRole);
        userData.wallet -= price;
        saveEconomy();

        const successEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setTitle('✅ Custom Role Created!')
            .setDescription(`Your custom role **${roleName}** has been created and assigned to you!`)
            .setFooter({ text: 'Galaxy Empire • Shop' })
            .setTimestamp();

        const mainMenuRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
        );

        return interaction.reply({ embeds: [successEmbed], components: [mainMenuRow] });
    } catch (error) {
        console.error('Error creating custom role:', error);
        return interaction.reply({ content: '❌ Failed to create role. Please check the color format (e.g., #7289da).', ephemeral: true });
    }
}

async function handleShopVCModal(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const guild = interaction.guild;
    const price = 3000;

    const vcName = interaction.fields.getTextInputValue('vc_name').trim();

    if (!vcName) {
        return interaction.reply({ content: '❌ Please provide a channel name.', ephemeral: true });
    }

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
        return interaction.reply({ content: '❌ I need "Manage Channels" permission to create voice channels.', ephemeral: true });
    }

    try {
        const category = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name === 'Private VCs');
        const parent = category ? category.id : null;

        const voiceChannel = await guild.channels.create({
            name: vcName,
            type: ChannelType.GuildVoice,
            parent: parent,
            permissionOverwrites: [
                {
                    id: guild.roles.everyone,
                    deny: [PermissionsBitField.Flags.Connect]
                },
                {
                    id: userId,
                    allow: [PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.ManageChannels]
                }
            ]
        });

        userData.wallet -= price;
        saveEconomy();

        const successEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setTitle('✅ Private Voice Channel Created!')
            .setDescription(`Your private voice channel **${vcName}** has been created! You are the owner and it will auto-delete when empty.`)
            .setFooter({ text: 'Galaxy Empire • Shop' })
            .setTimestamp();

        const mainMenuRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('eco_main').setLabel('🏠 Main Menu').setStyle(ButtonStyle.Primary)
        );

        return interaction.reply({ embeds: [successEmbed], components: [mainMenuRow] });
    } catch (error) {
        console.error('Error creating voice channel:', error);
        return interaction.reply({ content: '❌ Failed to create voice channel. Please try again.', ephemeral: true });
    }
}
