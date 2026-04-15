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
const { 
    joinVoiceChannel, 
    VoiceConnectionStatus, 
    entersState 
} = require('@discordjs/voice');

const ICONS = {
    identity: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_galaxy_identity_1775742929466.png',
    verify: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_verification_shield_1775742995180.png',
    economy: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_economy_coin_1775743092742.png',
    support: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\6395421a-95a5-46b9-998e-19a3f7126c8f\\minimalist_support_bubble_1775743683698.png',
    galaxy_banner: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\eb3d22ba-9527-4607-aaf9-2d735a923de3\\galaxy_economy_banner_1775754458870.png',
    galaxy_logo: 'C:\\Users\\mahdi\\.gemini\\antigravity\\brain\\eb3d22ba-9527-4607-aaf9-2d735a923de3\\galaxy_economy_logo_1775754718220.png'
};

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

const SESSION_ID = Math.random().toString(36).substring(7);
console.log(`[BOOT] Galaxy System Pro - Session ID: ${SESSION_ID}`);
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
            lastInterestUpdate: Date.now()
        };
    }
    // للهجرة من النظام القديم (Migration)
    if (!economyData[userId].lastInterestUpdate) economyData[userId].lastInterestUpdate = Date.now();
    if (!economyData[userId].equipped) economyData[userId].equipped = { ship: null, shield: null, weapon: null, drill: null };
    if (!economyData[userId].equipped.drill) economyData[userId].equipped.drill = null;
    
    return economyData[userId];
}

const cooldowns = new Map();
const appSessions = new Map(); // تتبع جلسات التقديم في الخاص

// --- إعدادات نظام الاقتصاد الفضائي المتقدم ---
const GC_SYMBOL = '🌌 GC';

const SPACE_SHOP = [
    { id: 'ship_basic', name: 'Basic Explorer Ship', price: 5000, type: 'ship', boost: 0.15, emoji: '🛰️' },
    { id: 'ship_advanced', name: 'Advanced Starship', price: 20000, type: 'ship', boost: 0.40, emoji: '🚀' },
    { id: 'drill_basic', name: 'Industrial Drill', price: 2000, type: 'drill', boost: 0.15, emoji: '⛏️' },
    { id: 'drill_laser', name: 'Laser Beam Drill', price: 10000, type: 'drill', boost: 0.40, emoji: '💎' },
    { id: 'armor_space', name: 'Durasteel Armor', price: 8000, type: 'shield', defense: 0.20, emoji: '🛡️' },
    { id: 'weapon_ion', name: 'Ion Blaster', price: 7000, type: 'weapon', attack: 0.20, emoji: '🔫' },
    { id: 'custom_role', name: 'Custom Role (رتبة خاصة)', price: 15000, type: 'special', emoji: '🎭' },
    { id: 'custom_vc', name: 'Custom Temp VC (روم مؤقت)', price: 30000, type: 'special', emoji: '🔊' }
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

function createProgressBar(current, total, length = 10) {
    const progress = Math.min(Math.max(current / total, 0), 1);
    const filledLength = Math.round(length * progress);
    const emptyLength = length - filledLength;
    const filled = '█'.repeat(filledLength);
    const empty = '░'.repeat(emptyLength);
    return `\`[${filled}${empty}]\` ${Math.round(progress * 100)}%`;
}

// --- وظيفية إنشاء لوحة الجالاكسي الكبرى (Premium Panel) ---
async function generateGalaxyPanel(user, guild) {
    console.log(`[DEBUG] Generating panel for User ID: ${user?.id || 'UNDEFINED'} in Guild: ${guild?.name || 'UNDEFINED'}`);
    const userData = getEco(user.id);
    console.log(`[DEBUG] Found User Data: Wallet=${userData.wallet}, Level=${userData.level}`);
    const rank = getRank(userData.level);
    console.log(`[DEBUG] Calculated Rank: ${rank?.name || 'UNDEFINED'}`);
    
    const equippedItems = [];
    if (userData.equipped.ship) equippedItems.push(`🛸 Ship: ${SPACE_SHOP.find(i => i.id === userData.equipped.ship)?.name || 'Unknown'}`);
    if (userData.equipped.shield) equippedItems.push(`🛡️ Shield: ${SPACE_SHOP.find(i => i.id === userData.equipped.shield)?.name || 'Unknown'}`);
    if (userData.equipped.weapon) equippedItems.push(`🔫 Weapon: ${SPACE_SHOP.find(i => i.id === userData.equipped.weapon)?.name || 'Unknown'}`);
    if (userData.equipped.drill) equippedItems.push(`⛏️ Drill: ${SPACE_SHOP.find(i => i.id === userData.equipped.drill)?.name || 'Unknown'}`);

    const nextLevelXp = userData.level * 500;
    const xpBar = createProgressBar(userData.xp, nextLevelXp);

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: `GALAXY EMPIRE — COMMAND CENTER`, iconURL: 'attachment://galaxy_logo.png' })
        .setTitle(`Welcome back, ${rank.name} ${user.username}`)
        .setDescription(`**Level Status:** ${xpBar}\n*Navigate the galaxy using the automated systems below.*`)
        .addFields(
            { name: '💰 Wallet', value: formatEco(userData.wallet), inline: true },
            { name: '🏦 Bank', value: formatEco(userData.bank), inline: true },
            { name: '✨ Experience', value: `\`${userData.xp} / ${nextLevelXp} XP\``, inline: true },
            { name: '🛡️ Active Loadout', value: equippedItems.length > 0 ? equippedItems.join('\n') : '*No gear active*', inline: false }
        )
        .setImage('attachment://galaxy_banner.png')
        .setThumbnail('attachment://galaxy_logo.png')
        .setTimestamp()
        .setFooter({ text: 'GALAXY SYSTEM PRO | COMMAND CENTER' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`eco_mine`).setLabel('EXCAVATE').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_rob`).setLabel('HEIST').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_inventory`).setLabel('INVENTORY').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_leaderboard`).setLabel('LEADERBOARD').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_work`).setLabel('JOBS').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`eco_daily`).setLabel('DAILY').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_vault`).setLabel('VAULT').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_transfer`).setLabel('TRANSFER').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_shop`).setLabel('SHOP').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`eco_main`).setLabel('MAIN PANEL').setEmoji('<a:galaxy_pro:1491857774634733769>').setStyle(ButtonStyle.Secondary)
    );

    return { 
        embeds: [embed], 
        components: [row1, row2, row3, row4],
        files: [
            { attachment: ICONS.galaxy_banner, name: 'galaxy_banner.png' },
            { attachment: ICONS.galaxy_logo, name: 'galaxy_logo.png' }
        ]
    };
}

async function generateConfigPanel(guild) {
    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY SYSTEM • CONFIGURATION', iconURL: 'attachment://identity.png' })
        .setTitle('⚙️ Server Control Center')
        .setDescription('Welcome to the central configuration panel. Select a category from the dropdown menu below to manage specific bot features and systems.\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\\n**Status:** 🟢 All systems operational\\n**Prefix:** Slash Commands (/) Only\\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯')
        .addFields(
            { name: '📊 Statistics', value: `**Members:** ${guild.memberCount}\\n**Verification:** 🛡️ Active\\n**Economy:** 💰 Stable`, inline: true },
            { name: '📡 System', value: `**Version:** 1.0.0 Pro\\n**Host:** Galaxy Cloud\\n**Region:** Global`, inline: true }
        )
        .setImage('attachment://galaxy_banner.png')
        .setThumbnail('attachment://identity.png')
        .setFooter({ text: 'Administrative Access Only • Galaxy System Pro', iconURL: guild.iconURL({ dynamic: true }) })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('config_select')
            .setPlaceholder('Select a Category | اختر الفئة')
            .addOptions([
                { label: 'Economy Settings', description: 'Manage shop, GC circulation & interest', value: 'config_economy', emoji: '💰' },
                { label: 'Verification System', description: 'Configure roles & verification channels', value: 'config_verify', emoji: '🛡️' },
                { label: 'Voice & Uptime', description: 'Set Always Awake and voice alerts', value: 'config_voice', emoji: '🔊' },
                { label: 'Ticket System', description: 'Manage support and application tickets', value: 'config_tickets', emoji: '🎫' },
                { label: 'System Information', description: 'View technical bot details and logs', value: 'config_system', emoji: '📡' }
            ])
    );

    return { 
        embeds: [embed], 
        components: [row],
        files: [
            { attachment: ICONS.identity, name: 'identity.png' },
            { attachment: ICONS.galaxy_banner, name: 'galaxy_banner.png' }
        ]
    };
}

async function handleConfigSelect(interaction) {
    const value = interaction.values[0];
    const { guild } = interaction;
    
    if (value === 'back_to_main') {
        const panel = await generateConfigPanel(guild);
        return interaction.update(panel);
    }

    let description = '';
    let categoryName = '';
    
    switch (value) {
        case 'config_economy':
            categoryName = '💰 Economy Management';
            description = `**Global GC Symbol:** ${GC_SYMBOL}\n**Total Accounts:** ${Object.keys(economyData).length}\n**Daily Interest:** 2%\n**Shop Items:** ${SPACE_SHOP.length}`;
            break;
        case 'config_verify':
            categoryName = '🛡️ Verification System';
            description = `**Auto-Role:** ${autoRoles.get(guild.id) ? `<@&${autoRoles.get(guild.id)}>` : 'Not Set'}\n**Alert Channel:** <#1489430353226629221>\n**Total Verified:** ${Object.keys(verifyDb).length}`;
            break;
        case 'config_voice':
            categoryName = '🔊 Voice & Uptime';
            description = `**Always Awake Channel:** <#1489311521992343674>\n**Status:** 🟢 Connected\n**Voice Alerts:** Enabled`;
            break;
        case 'config_tickets':
            categoryName = '🎫 Ticket System';
            description = `**Waiting Channel:** <#${APP_CHANNELS.waiting}>\n**Staff App Status:** Active\n**Manager App Status:** Active`;
            break;
        case 'config_system':
            categoryName = '📡 System Information';
            description = `**Node.js Version:** ${process.version}\n**Library:** Discord.js v14.14.1\n**Uptime:** ${Math.floor(process.uptime() / 60)} minutes\n**Memory Usage:** ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`;
            break;
    }

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY SYSTEM • CONFIGURATION', iconURL: 'attachment://identity.png' })
        .setTitle(categoryName)
        .setDescription(`${description}\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\n*Use the dropdown to switch categories or edit specific settings.*`)
        .setFooter({ text: 'Galaxy System Pro • Settings Manager', iconURL: guild.iconURL({ dynamic: true }) })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('config_select')
            .setPlaceholder('Select a Category | اختر الفئة')
            .addOptions([
                { label: 'Economy Settings', value: 'config_economy', emoji: '💰' },
                { label: 'Verification System', value: 'config_verify', emoji: '🛡️' },
                { label: 'Voice & Uptime', value: 'config_voice', emoji: '🔊' },
                { label: 'Ticket System', value: 'config_tickets', emoji: '🎫' },
                { label: 'System Information', value: 'config_system', emoji: '📡' },
                { label: 'Back to Main', value: 'back_to_main', emoji: '⬅️' }
            ])
    );

    return interaction.update({ embeds: [embed], components: [row] });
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

async function stayAwake(retries = 5) {
    // Attempt to dynamically find a suitable voice channel and guild
    try {
        let guild = client.guilds.cache.first();
        if (!guild) {
            await client.guilds.fetch();
            guild = client.guilds.cache.first();
        }

        if (!guild) {
            if (retries > 0) {
                console.log(`[SYSTEM] [AWAKE] No guilds found. Retrying in 5s... (${retries} attempts left)`);
                return setTimeout(() => stayAwake(retries - 1), 5000);
            }
            return console.error('[SYSTEM] [AWAKE] Critical Error: No guilds found after multiple retries.');
        }

        // Search for a voice channel with "Always Awake" or just use the first available one
        let channel = guild.channels.cache.find(c => c.type === ChannelType.GuildVoice && (c.name.toLowerCase().includes('awake') || c.name.toLowerCase().includes('24/7')));
        if (!channel) channel = guild.channels.cache.find(c => c.type === ChannelType.GuildVoice);

        if (!channel) {
            console.error(`[SYSTEM] [AWAKE] No voice channel found in guild: ${guild.name}`);
            return;
        }

        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: guild.id,
            adapterCreator: guild.voiceAdapterCreator,
            selfDeaf: true,
            selfMute: true
        });

        connection.on('error', (error) => {
            console.error('[SYSTEM] [AWAKE] Voice connection error:', error);
            // Optionally try to reconnect after a delay
            setTimeout(() => stayAwake(), 5000);
        });

        connection.on(VoiceConnectionStatus.Disconnected, async (oldState, newState) => {
            try {
                await Promise.race([
                    entersState(connection, VoiceConnectionStatus.Signalling, 5000),
                    entersState(connection, VoiceConnectionStatus.Connecting, 5000),
                ]);
                // Seems to be reconnecting to a new channel
            } catch (error) {
                // Seems to be a real disconnect which should not be recovered from
                connection.destroy();
                setTimeout(() => stayAwake(), 5000);
            }
        });

        console.log(`[SYSTEM] [AWAKE] Successfully joined voice channel: ${channelId}`);
    } catch (error) {
        console.log(`[SYSTEM] [AWAKE] Critical error in stayAwake: ${error.message}`);
    }
}

client.once('ready', async () => {
    console.log(`[SYSTEM] Logged in as ${client.user.tag}`);
    console.log(`[SYSTEM] Connected to guilds: ${client.guilds.cache.map(g => g.id).join(', ')}`);
    client.user.setActivity('Galaxy System Pro | /help', { type: ActivityType.Watching });
    
    // Always Awake (24/7 Voice) - Added safety delay
    setTimeout(() => stayAwake(), 5000);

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
        },
        {
            name: 'config',
            description: 'فتح لوحة التحكم وإعدادات النظام (إدارة)'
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

        // البحث عن رتبة فريق التوثيق للتنبيه
        const vTeamRole = newState.guild.roles.cache.find(r => r.name.toLowerCase().includes('verification team'));
        const ping = vTeamRole ? `<@&${vTeamRole.id}>` : '@Verification Team';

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
    if (message.content.trim().toLowerCase() === '+galaxy') {
        const guild = message.guild;
        if (!guild) return;
        const panel = await generateGalaxyPanel(message.author, guild);
        return message.channel.send(panel).catch(err => console.error('Error sending +galaxy panel:', err));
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

// 2. معالجة أوامر الـ Slash Commands والتذاكر
client.on('interactionCreate', async interaction => {
    try {
        console.log(`[DEBUG] [${new Date().toLocaleTimeString()}] Received interaction. Type: ${interaction.type}. User: ${interaction.user?.tag}`);
        if (interaction.isChatInputCommand()) console.log(`[DEBUG] Command: ${interaction.commandName}`);
        if (interaction.isButton() || interaction.isUserSelectMenu()) console.log(`[DEBUG] CustomId: ${interaction.customId}`);
    } catch(e) {
        console.error('[ERROR] Error processing interaction log:', e);
    }

    // --- نظام معالجة أزرار لوحة الاقتصاد الجديدة (Eco Buttons) ---
    if (interaction.isButton() && interaction.customId.startsWith('eco_')) {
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
        if (action === 'rob') return handleRobUI(interaction);
        if (action === 'transfer') return handleTransferUI(interaction);
        if (action === 'vault') return handleVaultUI(interaction);
        if (['main', 'transports', 'market', 'museum', 'achievements', 'logs', 'games'].includes(action)) {
            const panel = await generateGalaxyPanel(interaction.user, interaction.guild);
            return interaction.update(panel);
        }
    }
    
    // --- نظام معالجة القوائم المنسدلة (Select Menus) ---
    if (interaction.isUserSelectMenu()) {
        if (interaction.customId === 'eco_rob_select') return handleRobSelect(interaction);
        if (interaction.customId === 'eco_transfer_select') return handleTransferSelect(interaction);
    }
    
    if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'eco_shop_buy') return handleShopPurchase(interaction);
    }
    
    if (interaction.isStringSelectMenu()) {
        if (interaction.customId === 'config_select') return handleConfigSelect(interaction);
    }

    // --- نظام معالجة النوافذ المنبثقة (Modals) ---
    if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('eco_transfer_modal')) return handleTransferModal(interaction);
        if (interaction.customId === 'eco_vault_dep_modal') return handleVaultDepositModal(interaction);
        if (interaction.customId === 'eco_vault_with_modal') return handleVaultWithdrawModal(interaction);
    }

    // --- نظام معالجة أزرار البنك (Vault Sub-Buttons) ---
    if (interaction.isButton()) {
        if (interaction.customId === 'eco_vault_dep') return handleVaultDepositUI(interaction);
        if (interaction.customId === 'eco_vault_with') return handleVaultWithdrawUI(interaction);
    }
    
    // --- الشق الأول: أوامر Slash Commands ---
    if (interaction.isChatInputCommand()) {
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

        if (commandName === 'config') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({ content: '❌ لا تملك صلاحية (Administrator) للوصول إلى الإعدادات.', ephemeral: true });
            }
            const panel = await generateConfigPanel(interaction.guild);
            return interaction.reply(panel);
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
            if (item.type !== 'special') {
                if (!userData.equipped[item.type]) userData.equipped[item.type] = item.id;
            } else {
                // --- AUTOMATED TICKET CREATION FOR SPECIAL ITEMS ---
                try {
                    const ticketName = `🛒-special-${interaction.user.username}`;
                    const guild = interaction.guild;
                    
                    // Find fulfillment roles
                    const staffRole = guild.roles.cache.find(r => r.name.toLowerCase().includes('staff team'));
                    const supportRole = guild.roles.cache.find(r => r.name.toLowerCase().includes('ticket support'));
                    
                    const overwrites = [
                        { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                        { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.AttachFiles] }
                    ];

                    if (staffRole) overwrites.push({ id: staffRole.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] });
                    if (supportRole) overwrites.push({ id: supportRole.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] });

                    const ticketChannel = await guild.channels.create({
                        name: ticketName,
                        type: ChannelType.GuildText,
                        permissionOverwrites: overwrites,
                        topic: `Special Item Purchase: ${item.name} | User: ${interaction.user.tag}`
                    });

                    const purchaseEmbed = new EmbedBuilder()
                        .setColor('#f1c40f')
                        .setAuthor({ name: '✨ PREMIUM ITEM PURCHASE', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
                        .setTitle('New Fulfillment Ticket')
                        .setDescription(`أهلاً بك ${interaction.user}!\nلقد قمت بشراء **${item.name}** من متجر المجرة.\n\n**يُرجى الانتظار هنا، سيقوم فريق الدعم والإدارة بتجهيز طلبك ومناقشة التفاصيل معك قريباً.**`)
                        .addFields(
                            { name: '📦 العنصر', value: `\`${item.name}\``, inline: true },
                            { name: '💰 السعر', value: `\`${formatEco(item.price)}\``, inline: true }
                        )
                        .setThumbnail('https://cdn.discordapp.com/emojis/1491857774634733769.webp?size=96&animated=true')
                        .setFooter({ text: 'Galaxy System • Purchase Fulfillment' })
                        .setTimestamp();

                    const pings = [interaction.user.toString()];
                    if (staffRole) pings.push(`<@&${staffRole.id}>`);
                    if (supportRole) pings.push(`<@&${supportRole.id}>`);

                    await ticketChannel.send({ content: pings.join(' '), embeds: [purchaseEmbed] });
                    
                    saveEconomy();
                    return interaction.reply({ content: `🎉 مبروك! قمت بشراء **${item.name}**.\n✅ تم فتح تذكرة خاصة لتجهيز طلبك هنا: ${ticketChannel}` });

                } catch (err) {
                    console.error('Error creating purchase ticket:', err);
                    // Fallback to old behavior if ticket creation fails
                    const alertChannel = interaction.guild.channels.cache.get('1489430353226629221');
                    if (alertChannel) {
                        alertChannel.send({ content: `⚠️ فشل إنشاء تذكرة برمجياً للمستكشف ${interaction.user}.` }).catch(() => {});
                    }
                }
            }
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

        if (commandName === 'setup-ticket') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: '❌ للإداريين فقط.' });
            
            try {
                const embed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ name: 'GALAXY EMPIRE • SUPPORT PORTAL', iconURL: 'attachment://support.png' })
                    .setTitle('Open a Ticket 🌙')
                    .setDescription(`**Welcome to Galaxy Empire Support!**\n\nIf you need help, our support team is ready to assist you.\n\n**Choose the correct option:**\n<a:moon1:1491441213834793181> **Staff Apply** — apply to become **staff** (private).\n<a:moon2:1491441188824420422> **Support** — bugs / server issues / assistance.\n<a:moon3:1491441398765981867> **Managers Apply** — apply to become a **manager**.\n<a:moon4:1491441354226667653> **Request Role** — request roles like GIF perms / Booster / other perks.\n<:moon5:1491441420161126400> **Report Member** — report a **member** or **staff** (include proof).\n*Note: You must be **18+ years old**, active and show commitment.*\n\nThank you for being part of **Galaxy Empire**! ❤️`)
                    .setThumbnail('attachment://support.png')
                    .setImage('https://media.discordapp.net/attachments/1489430353226629221/1489714856411234063/BANNER_MINIMAL.png')
                    .setFooter({ text: 'Galaxy Empire • Support Interface' });

                const row1 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_staff').setLabel('Staff Apply').setEmoji('💼').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_help').setLabel('Support').setEmoji('❓').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_manager').setLabel('Managers Apply').setEmoji('👑').setStyle(ButtonStyle.Secondary)
                );
                
                const row2 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_role').setLabel('Request Role').setEmoji('⭐').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_report').setLabel('Report Member').setEmoji('🚩').setStyle(ButtonStyle.Secondary)
                );

                await interaction.channel.send({ 
                    embeds: [embed], 
                    components: [row1, row2],
                    files: [{ attachment: ICONS.support, name: 'support.png' }]
                });
                return interaction.editReply({ content: '✅ تم إعداد نظام التذاكر المطور بنجاح.' });
            } catch (err) {
                console.error(err);
                return interaction.editReply({ content: '❌ حدث خطأ أثناء الإعداد.' });
            }
        }

        if (commandName === 'setup-verify') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: '❌ للإداريين فقط.' });
            
            try {
                const req = options.getRole('required');
                const gen = options.getRole('general');
                const male = options.getRole('male');
                const female = options.getRole('female');

                const embedHub = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ name: '✦ GALAXY EMPIRE SECURITY INTERFACE', iconURL: 'attachment://verify.png' })
                    .setTitle('🔐 نظام التوثيق الصوتي والتقني')
                    .setDescription('مرحباً بك في واجهة التوثيق الخاصة بـ **Galaxy Empire**.\n\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\n### 🛡️ تعليمات البدء\n1️⃣ يجب على العضو التواجد في الغرفة الصوتية مع الإداري.\n2️⃣ قم بالنقر على زر **Start Verification** بالأسفل.\n3️⃣ اختر العضو المطلوب من القائمة المنسدلة لإكمال العملية.\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯')
                    .setThumbnail('attachment://verify.png')
                    .setImage('https://media.discordapp.net/attachments/1489430353226629221/1489714856411234063/BANNER_MINIMAL.png')
                    .setFooter({ text: 'Galaxy Security - Powered by Professional Protocols', iconURL: 'attachment://verify.png' });

                const btnRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('vs_start').setLabel('Start Verification').setEmoji('🛡️').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('vs_how_it_works').setLabel('How it works?').setEmoji('❓').setStyle(ButtonStyle.Secondary)
                );

                const msg = await interaction.channel.send({ 
                    embeds: [embedHub], 
                    components: [btnRow],
                    files: [{ attachment: ICONS.verify, name: 'verify.png' }]
                });
                
                verifyDb[msg.id] = { req: req.id, gen: gen.id, male: male.id, female: female.id };
                fs.writeFileSync(verifyDbPath, JSON.stringify(verifyDb, null, 2));

                return interaction.editReply({ content: '✅ تم إنشاء لوحة التحقق المتطورة بنجاح وتخصيص كافة الرتب.' });
            } catch (err) {
                console.error('[Error] setup-verify:', err);
                return interaction.editReply({ content: '❌ حدث خطأ، تأكد من أن البوت يمتلك جميع الصلاحيات اللازمة (Send Messages و Embed Links) في هذا الروم.' });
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
        
        const membersInVc = [];
        targetVCs.forEach(vc => {
            vc.members.forEach(m => {
                if (!m.user.bot && m.id !== interaction.user.id) {
                    membersInVc.push({ member: m, vcName: vc.name });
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

        let base, risk;
        let outcomeText = '';

        switch(action) {
            case 'planet':
                base = Math.floor(Math.random() * 701) + 800; // 800-1500
                risk = 0.3; // 30% risk
                outcomeText = '🌑 **Planet Exploration Result**';
                break;
            case 'station':
                base = Math.floor(Math.random() * 301) + 300; // 300-600
                risk = 0.05; // 5% risk
                outcomeText = '🛰️ **Space Station Trading Result**';
                break;
            case 'danger':
                base = Math.floor(Math.random() * 3001) + 2000; // 2000-5000
                risk = 0.6; // 60% risk
                outcomeText = '🌌 **Deep Space Danger Result**';
                break;
        }

        userData.cooldowns.explore = now;
        
        const success = Math.random() > risk;
        const resultEmbed = new EmbedBuilder().setAuthor({ name: 'Galaxy Empire • Expedition Journal', iconURL: user.displayAvatarURL() });

        if (success) {
            const shipBonus = userData.equipped.ship ? (SPACE_SHOP.find(s => s.id === userData.equipped.ship)?.boost || 0) : 0;
            const lvlBonus = userData.level * 0.05;
            const totalBonus = shipBonus + lvlBonus;
            const finalReward = Math.floor(base * (1 + totalBonus));
            
            userData.wallet += finalReward;
            addXp(userId, 200);
            resultEmbed.setTitle('✅ Expedition Success!')
                .setColor('#2ecc71')
                .setDescription(`${outcomeText}\n\nنجحت في رحلتك وعدت بكنوز قيمتها ${formatEco(finalReward)}!\n*(Level Bonus: +${lvlBonus * 100}% | Ship Bonus: +${shipBonus * 100}%)*`);
        } else {
            const loss = Math.floor(userData.wallet * 0.1); // خسارة 10%
            userData.wallet -= loss;
            resultEmbed.setTitle('❌ Expedition Failed!')
                .setColor('#e74c3c')
                .setDescription(`${outcomeText}\n\nواجهت مخاطر غير متوقعة! اضطررت للتخلص من بعض الحمولة للنجاة.\n⚠️ الخسارة: **-${loss} GC**`);
        }

        saveEconomy();
        return interaction.update({ embeds: [resultEmbed], components: [] });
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
                
                const micStatusInput = new TextInputBuilder()
                    .setCustomId('micStatusInput')
                    .setLabel('حالة المايك / Microphone:')
                    .setStyle(TextInputStyle.Short)
                    .setValue('✅ Pass')
                    .setRequired(true);

                const staffStatusInput = new TextInputBuilder()
                    .setCustomId('staffStatusInput')
                    .setLabel('ستاف سابق / Previous Staff:')
                    .setStyle(TextInputStyle.Short)
                    .setValue('❌ No')
                    .setRequired(true);

                modal.addComponents(
                    new ActionRowBuilder().addComponents(serverNameInput),
                    new ActionRowBuilder().addComponents(micStatusInput),
                    new ActionRowBuilder().addComponents(staffStatusInput)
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
        const micStatus = interaction.fields.getTextInputValue('micStatusInput') || '✅ Pass';
        const staffStatus = interaction.fields.getTextInputValue('staffStatusInput') || '❌ No';

        const config = verifyDb[msgId];
        if (!config) return interaction.reply({ content: '❌ اللوحة قديمة ولن تعمل.', ephemeral: true });

        const targetUser = await client.users.fetch(tId).catch(() => null);
        const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
        if (!targetMember) return interaction.reply({ content: '❌ اختفى العضو من السيرفر!', ephemeral: true });

        const genderRole = gender === 'm' ? config.male : config.female;
        const genderNameAr = gender === 'm' ? 'ذكر 👨' : 'أنثى 👩';
        const genderName = gender === 'm' ? 'Male' : 'Female';
        
        await targetMember.roles.add([config.gen, genderRole]).catch(() => {});
        await targetMember.roles.remove(config.req).catch(() => {});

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
                .setDescription(`👤 **USER INFORMATION**\n**User:** ${targetUser}\n**Tag:** ${targetUser.username} (${targetUser.id})\n**Account Age:** ${accountAge} days\n\n📊 **VERIFICATION DATA**\n🎶 **Microphone:** ${micStatus}\n👫 **Gender:** ${genderName}\n🛡️ **Previous Staff:** ${staffStatus}\n🔗 **Link Source:** ${serverName}\n\n👑 **AUTHORIZED BY**\n${interaction.user} (${interaction.user.username})\n📍 **Channel:** <#${interaction.channelId}>`)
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

