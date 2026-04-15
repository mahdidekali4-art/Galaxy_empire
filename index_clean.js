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

// Ù‚Ø§Ø¹Ø¯Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ø­Ù„ÙŠØ© Ø¨Ø³ÙŠØ·Ø© Ù„Ù„ØªÙˆØ«ÙŠÙ‚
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
    // Ù„Ù„Ù‡Ø¬Ø±Ø© Ù…Ù† Ø§Ù„Ù†Ø¸Ø§Ù… Ø§Ù„Ù‚Ø¯ÙŠÙ… (Migration)
    if (!economyData[userId].lastInterestUpdate) economyData[userId].lastInterestUpdate = Date.now();
    if (!economyData[userId].equipped) economyData[userId].equipped = { ship: null, shield: null, weapon: null, drill: null };
    if (!economyData[userId].equipped.drill) economyData[userId].equipped.drill = null;
    
    return economyData[userId];
}

const cooldowns = new Map();
const appSessions = new Map(); // ØªØªØ¨Ø¹ Ø¬Ù„Ø³Ø§Øª Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… ÙÙŠ Ø§Ù„Ø®Ø§Øµ

// --- Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ù†Ø¸Ø§Ù… Ø§Ù„Ø§Ù‚ØªØµØ§Ø¯ Ø§Ù„ÙØ¶Ø§Ø¦ÙŠ Ø§Ù„Ù…ØªÙ‚Ø¯Ù… ---
const GC_SYMBOL = 'ðŸŒŒ GC';

const SPACE_SHOP = [
    { id: 'ship_basic', name: 'Basic Explorer Ship', price: 5000, type: 'ship', boost: 0.15, emoji: 'ðŸ›°ï¸' },
    { id: 'ship_advanced', name: 'Advanced Starship', price: 20000, type: 'ship', boost: 0.40, emoji: 'ðŸš€' },
    { id: 'drill_basic', name: 'Industrial Drill', price: 2000, type: 'drill', boost: 0.15, emoji: 'â›ï¸' },
    { id: 'drill_laser', name: 'Laser Beam Drill', price: 10000, type: 'drill', boost: 0.40, emoji: 'ðŸ’Ž' },
    { id: 'armor_space', name: 'Durasteel Armor', price: 8000, type: 'shield', defense: 0.20, emoji: 'ðŸ›¡ï¸' },
    { id: 'weapon_ion', name: 'Ion Blaster', price: 7000, type: 'weapon', attack: 0.20, emoji: 'ðŸ”«' },
    { id: 'custom_role', name: 'Custom Role (Ø±ØªØ¨Ø© Ø®Ø§ØµØ©)', price: 15000, type: 'special', emoji: 'ðŸŽ­' },
    { id: 'custom_vc', name: 'Custom Temp VC (Ø±ÙˆÙ… Ù…Ø¤Ù‚Øª)', price: 30000, type: 'special', emoji: 'ðŸ”Š' }
];

const RANKS = [
    { level: 30, name: 'Galaxy Lord (Ø³ÙŠØ¯ Ø§Ù„Ù…Ø¬Ø±Ø©)', color: '#ff00ff' },
    { level: 15, name: 'Commander (Ø§Ù„Ù‚Ø§Ø¦Ø¯)', color: '#e74c3c' },
    { level: 5, name: 'Pilot (Ø§Ù„Ø·ÙŠØ§Ø±)', color: '#3498db' },
    { level: 0, name: 'Cadet (Ø§Ù„Ù…Ø³ØªØ¬Ø¯)', color: '#2ecc71' }
];

function applyInterest(userId) {
    const user = getEco(userId);
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    
    if (user.bank > 0 && now - user.lastInterestUpdate >= oneDay) {
        const daysPassed = Math.floor((now - user.lastInterestUpdate) / oneDay);
        // ÙØ§Ø¦Ø¯Ø© ØªØ±Ø§ÙƒÙ…ÙŠØ© Ø¨Ø³ÙŠØ·Ø© 2% ÙŠÙˆÙ…ÙŠØ§Ù‹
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
    const filled = 'â–ˆ'.repeat(filledLength);
    const empty = 'â–‘'.repeat(emptyLength);
    return `\`[${filled}${empty}]\` ${Math.round(progress * 100)}%`;
}

// --- ÙˆØ¸ÙŠÙÙŠØ© Ø¥Ù†Ø´Ø§Ø¡ Ù„ÙˆØ­Ø© Ø§Ù„Ø¬Ø§Ù„Ø§ÙƒØ³ÙŠ Ø§Ù„ÙƒØ¨Ø±Ù‰ (Premium Panel) ---
async function generateGalaxyPanel(user, guild) {
    console.log(`[DEBUG] Generating panel for User ID: ${user?.id || 'UNDEFINED'} in Guild: ${guild?.name || 'UNDEFINED'}`);
    const userData = getEco(user.id);
    console.log(`[DEBUG] Found User Data: Wallet=${userData.wallet}, Level=${userData.level}`);
    const rank = getRank(userData.level);
    console.log(`[DEBUG] Calculated Rank: ${rank?.name || 'UNDEFINED'}`);
    
    const equippedItems = [];
    if (userData.equipped.ship) equippedItems.push(`ðŸ›¸ Ship: ${SPACE_SHOP.find(i => i.id === userData.equipped.ship)?.name || 'Unknown'}`);
    if (userData.equipped.shield) equippedItems.push(`ðŸ›¡ï¸ Shield: ${SPACE_SHOP.find(i => i.id === userData.equipped.shield)?.name || 'Unknown'}`);
    if (userData.equipped.weapon) equippedItems.push(`ðŸ”« Weapon: ${SPACE_SHOP.find(i => i.id === userData.equipped.weapon)?.name || 'Unknown'}`);
    if (userData.equipped.drill) equippedItems.push(`â›ï¸ Drill: ${SPACE_SHOP.find(i => i.id === userData.equipped.drill)?.name || 'Unknown'}`);

    const nextLevelXp = userData.level * 500;
    const xpBar = createProgressBar(userData.xp, nextLevelXp);

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: `GALAXY EMPIRE â€” COMMAND CENTER`, iconURL: 'attachment://galaxy_logo.png' })
        .setTitle(`Welcome back, ${rank.name} ${user.username}`)
        .setDescription(`**Level Status:** ${xpBar}\n*Navigate the galaxy using the automated systems below.*`)
        .addFields(
            { name: 'ðŸ’° Wallet', value: formatEco(userData.wallet), inline: true },
            { name: 'ðŸ¦ Bank', value: formatEco(userData.bank), inline: true },
            { name: 'âœ¨ Experience', value: `\`${userData.xp} / ${nextLevelXp} XP\``, inline: true },
            { name: 'ðŸ›¡ï¸ Active Loadout', value: equippedItems.length > 0 ? equippedItems.join('\n') : '*No gear active*', inline: false }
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
        .setAuthor({ name: 'GALAXY SYSTEM â€¢ CONFIGURATION', iconURL: 'attachment://identity.png' })
        .setTitle('âš™ï¸ Server Control Center')
        .setDescription('Welcome to the central configuration panel. Select a category from the dropdown menu below to manage specific bot features and systems.\n\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\\n**Status:** ðŸŸ¢ All systems operational\\n**Prefix:** Slash Commands (/) Only\\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯')
        .addFields(
            { name: 'ðŸ“Š Statistics', value: `**Members:** ${guild.memberCount}\\n**Verification:** ðŸ›¡ï¸ Active\\n**Economy:** ðŸ’° Stable`, inline: true },
            { name: 'ðŸ“¡ System', value: `**Version:** 1.0.0 Pro\\n**Host:** Galaxy Cloud\\n**Region:** Global`, inline: true }
        )
        .setImage('attachment://galaxy_banner.png')
        .setThumbnail('attachment://identity.png')
        .setFooter({ text: 'Administrative Access Only â€¢ Galaxy System Pro', iconURL: guild.iconURL({ dynamic: true }) })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('config_select')
            .setPlaceholder('Select a Category | Ø§Ø®ØªØ± Ø§Ù„ÙØ¦Ø©')
            .addOptions([
                { label: 'Economy Settings', description: 'Manage shop, GC circulation & interest', value: 'config_economy', emoji: 'ðŸ’°' },
                { label: 'Verification System', description: 'Configure roles & verification channels', value: 'config_verify', emoji: 'ðŸ›¡ï¸' },
                { label: 'Voice & Uptime', description: 'Set Always Awake and voice alerts', value: 'config_voice', emoji: 'ðŸ”Š' },
                { label: 'Ticket System', description: 'Manage support and application tickets', value: 'config_tickets', emoji: 'ðŸŽ«' },
                { label: 'System Information', description: 'View technical bot details and logs', value: 'config_system', emoji: 'ðŸ“¡' }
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
            categoryName = 'ðŸ’° Economy Management';
            description = `**Global GC Symbol:** ${GC_SYMBOL}\n**Total Accounts:** ${Object.keys(economyData).length}\n**Daily Interest:** 2%\n**Shop Items:** ${SPACE_SHOP.length}`;
            break;
        case 'config_verify':
            categoryName = 'ðŸ›¡ï¸ Verification System';
            description = `**Auto-Role:** ${autoRoles.get(guild.id) ? `<@&${autoRoles.get(guild.id)}>` : 'Not Set'}\n**Alert Channel:** <#1489430353226629221>\n**Total Verified:** ${Object.keys(verifyDb).length}`;
            break;
        case 'config_voice':
            categoryName = 'ðŸ”Š Voice & Uptime';
            description = `**Always Awake Channel:** <#1489311521992343674>\n**Status:** ðŸŸ¢ Connected\n**Voice Alerts:** Enabled`;
            break;
        case 'config_tickets':
            categoryName = 'ðŸŽ« Ticket System';
            description = `**Waiting Channel:** <#${APP_CHANNELS.waiting}>\n**Staff App Status:** Active\n**Manager App Status:** Active`;
            break;
        case 'config_system':
            categoryName = 'ðŸ“¡ System Information';
            description = `**Node.js Version:** ${process.version}\n**Library:** Discord.js v14.14.1\n**Uptime:** ${Math.floor(process.uptime() / 60)} minutes\n**Memory Usage:** ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`;
            break;
    }

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY SYSTEM â€¢ CONFIGURATION', iconURL: 'attachment://identity.png' })
        .setTitle(categoryName)
        .setDescription(`${description}\n\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\n*Use the dropdown to switch categories or edit specific settings.*`)
        .setFooter({ text: 'Galaxy System Pro â€¢ Settings Manager', iconURL: guild.iconURL({ dynamic: true }) })
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('config_select')
            .setPlaceholder('Select a Category | Ø§Ø®ØªØ± Ø§Ù„ÙØ¦Ø©')
            .addOptions([
                { label: 'Economy Settings', value: 'config_economy', emoji: 'ðŸ’°' },
                { label: 'Verification System', value: 'config_verify', emoji: 'ðŸ›¡ï¸' },
                { label: 'Voice & Uptime', value: 'config_voice', emoji: 'ðŸ”Š' },
                { label: 'Ticket System', value: 'config_tickets', emoji: 'ðŸŽ«' },
                { label: 'System Information', value: 'config_system', emoji: 'ðŸ“¡' },
                { label: 'Back to Main', value: 'back_to_main', emoji: 'â¬…ï¸' }
            ])
    );

    return interaction.update({ embeds: [embed], components: [row] });
}

// --- Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ù†Ø¸Ø§Ù… Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… Ø§Ù„Ù…ØªÙ‚Ø¯Ù… ---
const APP_CHANNELS = {
    waiting: '1489311336637661374',
    staffApproved: '1489311317503246416',
    staffDenied: '1489311325430485062',
    managerApproved: '1489311322289213540',
    managerDenied: '1489311332934090915'
};

const appQuestions = [
    { text: '1. Name | Ø§Ø³Ù…Ùƒ', key: 'name' },
    { text: '2. Your sex | Ø¬Ù†Ø³Ùƒ', key: 'sex' },
    { text: '3. Age | Ø¹Ù…Ø±Ùƒ', key: 'age' },
    { text: '4. Your experience | Ø®Ø¨Ø±ØªÙƒ', key: 'experience' },
    { text: '5. Activity duration | Ù…Ø¯Ø© ØªÙØ§Ø¹Ù„Ùƒ', key: 'duration' },
    { text: '6. what you can help us with | Ù…Ø§ Ø§Ù„Ø°ÙŠ ÙŠÙ…ÙƒÙ†Ùƒ ØªÙ‚Ø¯ÙŠÙ…Ù‡', key: 'help' },
    { text: '7. Ù‡Ù„ Ø¹Ù†Ø¯Ùƒ Ù…Ø§ÙŠÙƒ ØªÙ‚Ø¯Ø± ØªÙ‡Ø¯Ø± Ø¨ÙŠÙ‡ Ø¯Ø§ÙŠÙ…Ù†ØŸ', key: 'mic' },
    { text: '8. Ù‡Ù„ ÙƒÙ†Øª Ø³ØªØ§Ù ÙÙŠ Ø³ÙŠØ±ÙØ± Ù…Ù† Ù‚Ø¨Ù„ØŸ Ø§Ø°Ø§ Ù†Ø¹Ù… Ù‚ÙˆÙ„ ÙˆØ´ Ù‡Ùˆ Ø§Ù„Ø³ÙŠØ±ÙØ± Ùˆ ÙƒÙ… Ø§Ù„Ù…Ø¯Ø© Ø§Ù„ÙŠ ÙƒÙ†Øª ÙÙŠÙ‡Ø§ Ø³ØªØ§ÙØŸ', key: 'past' },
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

    // ØªÙ‡ÙŠØ¦Ø© Ù„ÙˆØ­Ø© Ø§Ù„ØªÙˆØ¨ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ø¹Ù†Ø¯ Ø§Ù„ØªØ´ØºÙŠÙ„ Ù„Ø£ÙˆÙ„ Ù…Ø±Ø©
    if (leaderboardConfig.lastUpdate === 0) {
        setTimeout(() => updateAutoLeaderboard(), 5000);
    }

    // --- ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø£ÙˆØ§Ù…Ø± (Slash Commands) ---
    const commands = [
        {
            name: 'clear',
            description: 'Ù…Ø³Ø­ Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ Ù…Ù† Ø§Ù„Ø´Ø§Øª (Ø¥Ø¯Ø§Ø±Ø©)',
            options: [{ name: 'amount', description: 'Ø¹Ø¯Ø¯ Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ (1-100)', type: ApplicationCommandOptionType.Integer, required: true, min_value: 1, max_value: 100 }]
        },
        {
            name: 'ban',
            description: 'Ø­Ø¸Ø± (Ø¨Ø§Ù†Ø¯) Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ± (Ø¥Ø¯Ø§Ø±Ø©)',
            options: [
                { name: 'user', description: 'Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨', type: ApplicationCommandOptionType.User, required: true },
                { name: 'reason', description: 'Ø³Ø¨Ø¨ Ø§Ù„Ø­Ø¸Ø±', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'kick',
            description: 'Ø·Ø±Ø¯ Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ± (Ø¥Ø¯Ø§Ø±Ø©)',
            options: [
                { name: 'user', description: 'Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ Ø·Ø±Ø¯Ù‡', type: ApplicationCommandOptionType.User, required: true },
                { name: 'reason', description: 'Ø³Ø¨Ø¨ Ø§Ù„Ø·Ø±Ø¯', type: ApplicationCommandOptionType.String, required: false }
            ]
        },
        {
            name: 'avt',
            description: 'Ø¹Ø±Ø¶ Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ø´Ø®ØµÙŠØ© (Ø§Ù„Ø£ÙØªØ§Ø±) Ø§Ù„Ø®Ø§ØµØ© Ø¨Ùƒ Ø£Ùˆ Ø¨Ø´Ø®Øµ Ø¢Ø®Ø±',
            options: [{ name: 'user', description: 'Ø§Ù„Ø´Ø®Øµ Ø§Ù„Ø°ÙŠ ØªØ±ÙŠØ¯ Ø±Ø¤ÙŠØ© ØµÙˆØ±ØªÙ‡', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'userinfo',
            description: 'Ø¹Ø±Ø¶ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø­Ø³Ø§Ø¨ Ø¯ÙŠØ³ÙƒÙˆØ±Ø¯',
            options: [{ name: 'user', description: 'Ø§Ù„Ø´Ø®Øµ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'work',
            description: 'Ø§Ù„Ø¹Ù…Ù„ ÙÙŠ Ù…Ù†Ø¬Ù… ÙØ¶Ø§Ø¦ÙŠ Ù„Ù„Ø­ØµÙˆÙ„ Ø¹Ù„Ù‰ GC'
        },
        {
            name: 'daily',
            description: 'Ø§Ù„Ø­ØµÙˆÙ„ Ø¹Ù„Ù‰ Ø§Ù„Ù…ÙƒØ§ÙØ£Ø© Ø§Ù„ÙŠÙˆÙ…ÙŠØ© (Ø±Ø§ØªØ¨)'
        },
        {
            name: 'explore',
            description: 'Ø§Ø³ØªÙƒØ´Ø§Ù Ø§Ù„Ù…Ø¬Ø±Ø© Ù„Ù„Ø¨Ø­Ø« Ø¹Ù† Ø§Ù„ÙƒÙ†ÙˆØ² (Ù…Ø®Ø§Ø·Ø± Ø¹Ø§Ù„ÙŠØ©)'
        },
        {
            name: 'mine',
            description: 'Ø§Ù„ØªÙ†Ù‚ÙŠØ¨ Ø¹Ù† Ø¨Ù„ÙˆØ±Ø§Øª Ø§Ù„Ø·Ø§Ù‚Ø©'
        },
        {
            name: 'rob',
            description: 'Ù…Ø­Ø§ÙˆÙ„Ø© Ø³Ø±Ù‚Ø© Ù…Ø³ØªÙƒØ´Ù Ø¢Ø®Ø±',
            options: [{ name: 'user', description: 'Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù', type: ApplicationCommandOptionType.User, required: true }]
        },
        {
            name: 'bal',
            description: 'Ù…Ø¹Ø±ÙØ© Ø±ØµÙŠØ¯Ùƒ ÙÙŠ Ø§Ù„Ù…Ø­ÙØ¸Ø© ÙˆØ§Ù„Ø¨Ù†Ùƒ',
            options: [{ name: 'user', description: 'Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø±Ø§Ø¯ ÙØ­Øµ Ø­Ø³Ø§Ø¨Ù‡', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'dep',
            description: 'Ø¥ÙŠØ¯Ø§Ø¹ Ù…Ø¨Ø§Ù„Øº ÙÙŠ Ø§Ù„Ø¨Ù†Ùƒ Ù„ØªØ£Ù…ÙŠÙ†Ù‡Ø§',
            options: [{ name: 'amount', description: 'Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø±Ø§Ø¯ Ø¥ÙŠØ¯Ø§Ø¹Ù‡ (Ø£Ùˆ all)', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'with',
            description: 'Ø³Ø­Ø¨ Ù…Ø¨Ø§Ù„Øº Ù…Ù† Ø§Ù„Ø¨Ù†Ùƒ Ø¥Ù„Ù‰ Ø§Ù„Ù…Ø­ÙØ¸Ø©',
            options: [{ name: 'amount', description: 'Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø±Ø§Ø¯ Ø³Ø­Ø¨Ù‡ (Ø£Ùˆ all)', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'transfer',
            description: 'ØªØ­ÙˆÙŠÙ„ Ù…Ø¨Ø§Ù„Øº Ù„Ù…Ø³ØªÙƒØ´Ù Ø¢Ø®Ø±',
            options: [
                { name: 'user', description: 'Ø£Ù„Ù…Ø³ØªÙ„Ù…', type: ApplicationCommandOptionType.User, required: true },
                { name: 'amount', description: 'Ø§Ù„Ù…Ø¨Ù„Øº', type: ApplicationCommandOptionType.Integer, required: true, min_value: 1 }
            ]
        },
        {
            name: 'profile',
            description: 'Ø¹Ø±Ø¶ Ù…Ù„ÙÙƒ Ø§Ù„Ø´Ø®ØµÙŠ Ø§Ù„ÙØ¶Ø§Ø¦ÙŠ ÙˆÙ…Ø¹Ø¯Ø§ØªÙƒ',
            options: [{ name: 'user', description: 'Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨', type: ApplicationCommandOptionType.User, required: false }]
        },
        {
            name: 'shop',
            description: 'Ø²ÙŠØ§Ø±Ø© Ø§Ù„Ù…ØªØ¬Ø± Ø§Ù„ÙØ¶Ø§Ø¦ÙŠ Ù„Ø´Ø±Ø§Ø¡ Ø§Ù„Ø³ÙÙ† ÙˆØ§Ù„Ù…Ø¹Ø¯Ø§Øª'
        },
        {
            name: 'buy',
            description: 'Ø´Ø±Ø§Ø¡ Ø¹Ù†ØµØ± Ù…Ù† Ø§Ù„Ù…ØªØ¬Ø±',
            options: [{ name: 'item_id', description: 'Ù…Ø¹Ø±Ù Ø§Ù„Ø¹Ù†ØµØ±', type: ApplicationCommandOptionType.String, required: true }]
        },
        {
            name: 'inventory',
            description: 'Ø¹Ø±Ø¶ Ù…Ø®Ø²ÙˆÙ†Ùƒ Ù…Ù† Ø§Ù„Ø¹Ù†Ø§ØµØ± Ø§Ù„ÙØ¶Ø§Ø¦ÙŠØ©'
        },
        {
            name: 'leaderboard',
            description: 'Ø¹Ø±Ø¶ Ù‚Ø§Ø¦Ù…Ø© Ø£ØºÙ†Ù‰ Ù…Ø³ØªÙƒØ´ÙÙŠ Ø§Ù„Ù…Ø¬Ø±Ø©'
        },
        {
            name: 'setup-ticket',
            description: 'Ø¥Ø±Ø³Ø§Ù„ Ù„ÙˆØ­Ø© ÙØªØ­ Ø§Ù„ØªØ°Ø§ÙƒØ± Ù‡Ù†Ø§ (Ø¥Ø¯Ø§Ø±Ø©)'
        },
        {
            name: 'set-autorole',
            description: 'ØªØ­Ø¯ÙŠØ¯ Ø±ØªØ¨Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ø¹Ù†Ø¯ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø³ÙŠØ±ÙØ± (Ø¥Ø¯Ø§Ø±Ø©)',
            options: [{ name: 'role', description: 'Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©', type: ApplicationCommandOptionType.Role, required: true }]
        },
        {
            name: 'setup-verify',
            description: 'Ø¥Ù†Ø´Ø§Ø¡ Ù„ÙˆØ­Ø© Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ø§Ù„ØµÙˆØªÙŠØ© Ø§Ù„Ù…ØªÙ‚Ø¯Ù…Ø© (Ø¥Ø¯Ø§Ø±Ø©)',
            options: [
                { name: 'required', description: 'Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© (Unverified)', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'general', description: 'Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ø¹Ø§Ù…Ø© Ù„Ù„Ø¬Ù…ÙŠØ¹ (Ù…Ø«Ù„ Verified)', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'male', description: 'Ø±ØªØ¨Ø© Ø§Ù„Ø°ÙƒÙˆØ±', type: ApplicationCommandOptionType.Role, required: true },
                { name: 'female', description: 'Ø±ØªØ¨Ø© Ø§Ù„Ø¥Ù†Ø§Ø«', type: ApplicationCommandOptionType.Role, required: true }
            ]
        },
        {
            name: 'vtop',
            description: 'Ø¹Ø±Ø¶ Ù‚Ø§Ø¦Ù…Ø© Ø£ÙØ¶Ù„ Ø§Ù„Ù…ÙˆØ«Ù‚ÙŠÙ† (Verification Leaderboard)',
            options: [
                {
                    name: 'period',
                    description: 'Ø§Ù„ÙØªØ±Ø© Ø§Ù„Ø²Ù…Ù†ÙŠØ© Ù„Ù„ØªØ±ØªÙŠØ¨',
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
            description: 'ÙØªØ­ Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­ÙƒÙ… ÙˆØ¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… (Ø¥Ø¯Ø§Ø±Ø©)'
        }
    ];

    try {
        console.log('[SYSTEM] Started refreshing application (/) commands.');
        // ØªØ­Ø¯ÙŠØ« ÙˆØªØ«Ø¨ÙŠØª Ø§Ù„Ø£ÙˆØ§Ù…Ø± Ø¹Ø§Ù„Ù…ÙŠØ§Ù‹ (Globally) Ø¹Ù„Ù‰ Ø§Ù„Ø¨ÙˆØª
        await client.application.commands.set(commands);
        console.log('[SYSTEM] Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
});

client.on('guildMemberAdd', async member => {
    // --- 1. Ù†Ø¸Ø§Ù… Ø§Ù„Ø±ØªØ¨ Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© (Auto-Role) ---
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

// --- 3. Ù†Ø¸Ø§Ù… ØªÙ†Ø¨ÙŠÙ‡Ø§Øª Ø§Ù„Ø£Ù…Ø§Ù† (Galaxy Security Alert) ---
client.on('voiceStateUpdate', async (oldState, newState) => {
    // Ø§Ù„ØªØ£ÙƒØ¯ Ù…Ù† Ø£Ù† Ø§Ù„Ø­Ø¯Ø« Ù‡Ùˆ Ø¯Ø®ÙˆÙ„ Ø§Ù„Ø¹Ø¶Ùˆ Ù„Ø±ÙˆÙ… ØµÙˆÙŠ (ÙˆÙ„ÙŠØ³ Ù…Ø¬Ø±Ø¯ ÙƒØªÙ… ØµÙˆØª Ù…Ø«Ù„Ø§Ù‹)
    if (!newState.channelId || oldState.channelId === newState.channelId) return;

    const member = newState.member;
    if (!member || member.user.bot) return;

    // Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù…Ø§ Ø¥Ø°Ø§ ÙƒØ§Ù† Ø§Ù„Ø¹Ø¶Ùˆ ÙŠÙ…Ù„Ùƒ Ø±ØªØ¨Ø© Unverified
    // Ù†Ø³ØªØ®Ø¯Ù… Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ù…Ø­Ø¯Ø¯Ø© ÙÙŠ autoRoles Ø£Ùˆ Ù†Ø¨Ø­Ø« Ø¹Ù† Ø±ØªØ¨Ø© Ø¨Ø§Ø³Ù… Unverified ÙƒØ§Ø­ØªÙŠØ§Ø·
    const unverifiedRoleId = autoRoles.get(newState.guild.id);
    const hasUnverifiedRole = member.roles.cache.has(unverifiedRoleId) || member.roles.cache.some(r => r.name.toLowerCase().includes('unverified'));

    if (hasUnverifiedRole) {
        const alertChannelId = '1489430353226629221';
        const alertChannel = newState.guild.channels.cache.get(alertChannelId);
        if (!alertChannel) return;

        // Ø§Ù„Ø¨Ø­Ø« Ø¹Ù† Ø±ØªØ¨Ø© ÙØ±ÙŠÙ‚ Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ù„Ù„ØªÙ†Ø¨ÙŠÙ‡
        const vTeamRole = newState.guild.roles.cache.find(r => r.name.toLowerCase().includes('verification team'));
        const ping = vTeamRole ? `<@&${vTeamRole.id}>` : '@Verification Team';

        // Ø­Ø³Ø§Ø¨ Ø¹Ù…Ø± Ø§Ù„Ø­Ø³Ø§Ø¨
        const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
        const createdAt = `<t:${Math.floor(member.user.createdTimestamp / 1000)}:F>`;
        const alertId = Math.floor(Math.random() * 9000) + 1000;

        const alertEmbed = new EmbedBuilder()
            .setColor('#2b2d31')
            .setAuthor({ name: 'GALAXY SECURITY â€¢ VERIFICATION ALERT', iconURL: 'attachment://identity.png' })
            .setTitle('âš ï¸ UNVERIFIED MEMBER WAITING')
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .setDescription(`**VERIFICATION REQUEST**\n\nðŸ‘¤ **MEMBER DETAILS**\n**User:** ${member.user} (${member.user.username})\n**User ID:** \`${member.user.id}\`\n**Account Age:** ${accountAge} days\n**Created:** ${createdAt}\n\nðŸ“ **LOCATION**\n**Voice Channel:** <#${newState.channelId}>\n\nðŸ“‹ **ACTION REQUIRED**\n*Please join the voice channel to begin the verification process.*`)
            .setFooter({ text: `Galaxy Security - Alert #${alertId}`, iconURL: 'attachment://identity.png' })
            .setTimestamp();

        await alertChannel.send({ 
            content: `ðŸ”” ${ping} â€” **Unverified member waiting for verification**`, 
            embeds: [alertEmbed],
            files: [{ attachment: ICONS.identity, name: 'identity.png' }]
        }).catch(() => {});
    }
});

client.on('messageCreate', async message => {
    if (message.author.bot) return;
    
    // --- Ù†Ø¸Ø§Ù… Ø¬Ù…Ø¹ Ø¥Ø¬Ø§Ø¨Ø§Øª Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… ÙÙŠ Ø§Ù„Ø®Ø§Øµ ---
    if (appSessions.has(message.author.id) && message.channel.type === ChannelType.DM) {
        const session = appSessions.get(message.author.id);
        const questions = session.questions;
        session.answers.push({ question: questions[session.step].text, answer: message.content });
        session.step++;

        if (session.step < questions.length) {
            return message.author.send(`**Ø§Ù„Ø³Ø¤Ø§Ù„ ${session.step + 1}:**\n${questions[session.step].text}`);
        } else {
            // Ø§Ù†ØªÙ‡Ù‰ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ…
            message.author.send('âœ… Ø´ÙƒØ±Ø§Ù‹ Ù„Ùƒ! ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… Ø·Ù„Ø¨Ùƒ ÙˆØ¨Ø¬Ø§Ø±ÙŠ Ù…Ø±Ø§Ø¬Ø¹ØªÙ‡ Ù…Ù† Ù‚Ø¨Ù„ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©.');
            const guild = client.guilds.cache.get(session.guildId);
            if (guild) finalizeApplication(guild, message.author, session);
            appSessions.delete(message.author.id);
            return;
        }
    }

    // Ø§Ù„Ø­Ù…Ø§ÙŠØ© Ù…Ù† Ø§Ù„Ø±ÙˆØ§Ø¨Ø·
    const containsLink = /(https?:\/\/[^\s]+)/g.test(message.content);
    if (containsLink && !message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
        await message.delete().catch(() => {});
        return message.channel.send(`âš ï¸ ${message.author}ØŒ Ø¹Ø°Ø±Ø§Ù‹ ÙŠÙ…Ù†Ø¹ Ù†Ø´Ø± Ø§Ù„Ø±ÙˆØ§Ø¨Ø· Ø¨ØµÙ„Ø§Ø­ÙŠØªÙƒ!`).then(m => setTimeout(() => m.delete().catch(()=> {}), 5000));
    }

    // --- Ù†Ø¸Ø§Ù… Ø§Ø®ØªØµØ§Ø± Ø§Ù„Ù„ÙˆØ­Ø© Ø§Ù„Ø¹Ø§Ù…Ø© (+galaxy) ---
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
        .setFooter({ text: 'Galaxy Empire â€¢ Application System' });

    const row1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`app_accept_${user.id}_${session.type}`).setLabel('Accept').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app_deny_${user.id}_${session.type}`).setLabel('Deny').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`app_accept_reason_${user.id}_${session.type}`).setLabel('Accept with reason').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`app_deny_reason_${user.id}_${session.type}`).setLabel('Deny with reason').setStyle(ButtonStyle.Danger)
    );

    const row2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`app_open_ticket_${user.id}`).setLabel('Open ticket with user').setEmoji('ðŸ“‚').setStyle(ButtonStyle.Secondary)
    );

    // Ø¥Ø±Ø³Ø§Ù„ Ù„Ù„Ù‚Ù†Ø§Ø© Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠØ©
    await waitingChannel.send({ content: `ðŸ”” ØªÙ‚Ø¯ÙŠÙ… Ø¬Ø¯ÙŠØ¯ Ù…Ù† ${user}`, embeds: [embed], components: [row1, row2] });
}

// 2. Ù…Ø¹Ø§Ù„Ø¬Ø© Ø£ÙˆØ§Ù…Ø± Ø§Ù„Ù€ Slash Commands ÙˆØ§Ù„ØªØ°Ø§ÙƒØ±
client.on('interactionCreate', async interaction => {
    try {
        console.log(`[DEBUG] [${new Date().toLocaleTimeString()}] Received interaction. Type: ${interaction.type}. User: ${interaction.user?.tag}`);
        if (interaction.isChatInputCommand()) console.log(`[DEBUG] Command: ${interaction.commandName}`);
        if (interaction.isButton() || interaction.isUserSelectMenu()) console.log(`[DEBUG] CustomId: ${interaction.customId}`);
    } catch(e) {
        console.error('[ERROR] Error processing interaction log:', e);
    }

    // --- Ù†Ø¸Ø§Ù… Ù…Ø¹Ø§Ù„Ø¬Ø© Ø£Ø²Ø±Ø§Ø± Ù„ÙˆØ­Ø© Ø§Ù„Ø§Ù‚ØªØµØ§Ø¯ Ø§Ù„Ø¬Ø¯ÙŠØ¯Ø© (Eco Buttons) ---
    if (interaction.isButton() && interaction.customId.startsWith('eco_')) {
        const userId = interaction.user.id;
        const guildId = interaction.guild.id;
        const action = interaction.customId.replace('eco_', '');

        // Ù…Ù†Ø¹ Ø§Ù„Ø¢Ø®Ø±ÙŠÙ† Ù…Ù† Ø§Ù„ØªÙØ§Ø¹Ù„ (Ø§Ø®ØªÙŠØ§Ø±ÙŠØŒ Ù‡Ù†Ø§ Ø³Ù†Ø³Ù…Ø­ Ù„Ù„Ø¬Ù…ÙŠØ¹ Ø¨Ø±Ø¤ÙŠØ© Ù„ÙˆØ­Ø§ØªÙ‡Ù… Ø§Ù„Ø®Ø§ØµØ©)
        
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
    
    // --- Ù†Ø¸Ø§Ù… Ù…Ø¹Ø§Ù„Ø¬Ø© Ø§Ù„Ù‚ÙˆØ§Ø¦Ù… Ø§Ù„Ù…Ù†Ø³Ø¯Ù„Ø© (Select Menus) ---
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

    // --- Ù†Ø¸Ø§Ù… Ù…Ø¹Ø§Ù„Ø¬Ø© Ø§Ù„Ù†ÙˆØ§ÙØ° Ø§Ù„Ù…Ù†Ø¨Ø«Ù‚Ø© (Modals) ---
    if (interaction.isModalSubmit()) {
        if (interaction.customId.startsWith('eco_transfer_modal')) return handleTransferModal(interaction);
        if (interaction.customId === 'eco_vault_dep_modal') return handleVaultDepositModal(interaction);
        if (interaction.customId === 'eco_vault_with_modal') return handleVaultWithdrawModal(interaction);
    }

    // --- Ù†Ø¸Ø§Ù… Ù…Ø¹Ø§Ù„Ø¬Ø© Ø£Ø²Ø±Ø§Ø± Ø§Ù„Ø¨Ù†Ùƒ (Vault Sub-Buttons) ---
    if (interaction.isButton()) {
        if (interaction.customId === 'eco_vault_dep') return handleVaultDepositUI(interaction);
        if (interaction.customId === 'eco_vault_with') return handleVaultWithdrawUI(interaction);
    }
    
    // --- Ø§Ù„Ø´Ù‚ Ø§Ù„Ø£ÙˆÙ„: Ø£ÙˆØ§Ù…Ø± Slash Commands ---
    if (interaction.isChatInputCommand()) {
        const { commandName, options, user, guild } = interaction;
        const guildId = guild.id;
        const userId = user.id;
        const userKey = `${guildId}-${userId}`;

        // Ù…Ø³Ø­ Ø§Ù„Ø±Ø³Ø§Ø¦Ù„
        if (commandName === 'clear') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
                return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© (Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø±Ø³Ø§Ø¦Ù„).', ephemeral: true });
            }
            const amount = options.getInteger('amount');
            try {
                await interaction.channel.bulkDelete(amount, true);
                return interaction.reply({ content: `âœ… ØªÙ… Ù…Ø³Ø­ **${amount}** Ø±Ø³Ø§Ù„Ø© Ø¨Ù†Ø¬Ø§Ø­.`, ephemeral: true });
            } catch (error) {
                return interaction.reply({ content: 'âŒ Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ù…Ø³Ø­ØŒ Ù‚Ø¯ ØªÙƒÙˆÙ† Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ Ù‚Ø¯ÙŠÙ…Ø© Ø¬Ø¯Ø§Ù‹ (Ø£Ù‚Ø¯Ù… Ù…Ù† 14 ÙŠÙˆÙ…).', ephemeral: true });
            }
        }

        // Ø§Ù„Ø­Ø¸Ø± ÙˆØ§Ù„Ø·Ø±Ø¯
        if (commandName === 'ban') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.BanMembers)) return interaction.reply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±Ø© ÙÙ‚Ø·.', ephemeral: true });
            const target = options.getUser('user');
            const targetMember = guild.members.cache.get(target.id);
            const reason = options.getString('reason') || 'Ø¨Ø¯ÙˆÙ† Ø³Ø¨Ø¨';
            if (!targetMember || !targetMember.bannable) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ø­Ø¸Ø± Ù‡Ø°Ø§ Ø§Ù„Ø´Ø®Øµ.', ephemeral: true });
            
            await targetMember.ban({ reason });
            return interaction.reply({ content: `âœ… ØªÙ… Ø­Ø¸Ø± **${target.tag}**.\nØ§Ù„Ø³Ø¨Ø¨: ${reason}` });
        }

        if (commandName === 'kick') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.KickMembers)) return interaction.reply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±Ø© ÙÙ‚Ø·.', ephemeral: true });
            const target = options.getUser('user');
            const targetMember = guild.members.cache.get(target.id);
            const reason = options.getString('reason') || 'Ø¨Ø¯ÙˆÙ† Ø³Ø¨Ø¨';
            if (!targetMember || !targetMember.kickable) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ø·Ø±Ø¯ Ù‡Ø°Ø§ Ø§Ù„Ø´Ø®Øµ.', ephemeral: true });
            
            await targetMember.kick(reason);
            return interaction.reply({ content: `âœ… ØªÙ… Ø·Ø±Ø¯ **${target.tag}**.\nØ§Ù„Ø³Ø¨Ø¨: ${reason}` });
        }

        if (commandName === 'vtop') {
            const period = options.getString('period') || 'lifetime';
            const embed = generateLeaderboardEmbed(guild, period);
            return interaction.reply({ embeds: [embed] });
        }

        if (commandName === 'config') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© (Administrator) Ù„Ù„ÙˆØµÙˆÙ„ Ø¥Ù„Ù‰ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª.', ephemeral: true });
            }
            const panel = await generateConfigPanel(interaction.guild);
            return interaction.reply(panel);
        }

        // Ø§Ù„Ø£ÙØªØ§Ø± ÙˆÙ…Ø¹Ù„ÙˆÙ…Ø§Øª Ø§Ù„Ø­Ø³Ø§Ø¨
        if (commandName === 'avt') {
            const target = options.getUser('user') || user;
            const targetMember = guild.members.cache.get(target.id);
            const avatarUrl = target.displayAvatarURL({ dynamic: true, size: 1024 });

            let joinedText = 'ØºÙŠØ± Ù…ØªØ§Ø­';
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
            const embed = new EmbedBuilder().setColor('#2ecc71').setTitle(`Ù…Ø¹Ù„ÙˆÙ…Ø§Øª Ø­Ø³Ø§Ø¨: ${target.username}`).setThumbnail(target.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'Ø§Ù„Ø§Ø³Ù…', value: target.tag, inline: true },
                    { name: 'ID', value: target.id, inline: true },
                    { name: 'ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥Ù†Ø´Ø§Ø¡', value: `<t:${Math.floor(target.createdTimestamp / 1000)}:d>`, inline: true }
                ).setTimestamp();
            return interaction.reply({ embeds: [embed] });
        }

        // --- Ù†Ø¸Ø§Ù… Ø§Ù„Ø§Ù‚ØªØµØ§Ø¯ Ø§Ù„ÙØ¶Ø§Ø¦ÙŠ Ø§Ù„Ù…ØªÙˆØ§Ø²Ù† ---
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
                return interaction.reply({ content: `ðŸš€ Ø¹ÙØ¯ Ø¨Ø¹Ø¯ **${Math.floor(wait / (1000 * 60))}** Ø¯Ù‚ÙŠÙ‚Ø© Ù„Ù„Ø±Ø­Ù„Ø© Ø§Ù„Ù‚Ø§Ø¯Ù…Ø©.`, ephemeral: true });
            }

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setTitle('ðŸŒŒ GALAXY EXPLORATION SELECTION')
                .setDescription('Ø§Ø®ØªØ± ÙˆØ¬Ù‡ØªÙƒ Ø§Ù„Ø§Ø³ØªÙƒØ´Ø§ÙÙŠØ© Ø§Ù„Ù‚Ø§Ø¯Ù…Ø© Ø¨Ø¹Ù†Ø§ÙŠØ©. ØªØ°ÙƒØ± Ø£Ù† Ø§Ù„Ù…Ø®Ø§Ø·Ø±Ø© Ø§Ù„Ø£Ø¹Ù„Ù‰ ØªØ¹Ù†ÙŠ ÙƒÙ†Ø²Ø§Ù‹ Ø£ÙƒØ¨Ø±!\n\nðŸŒ‘ **Abandoned Planet** - Ø®Ø·Ø± Ù…ØªÙˆØ³Ø· / Ø±Ø¨Ø­ Ù…ØªÙˆØ³Ø·\nðŸ›°ï¸ **Space Station** - Ø¢Ù…Ù† / Ø±Ø¨Ø­ Ù‚Ù„ÙŠÙ„\nðŸŒŒ **Dangerous Zone** - Ø®Ø·Ø± Ø¹Ø§Ù„Ù / Ø±Ø¨Ø­ Ø¶Ø®Ù…')
                .setThumbnail('attachment://economy.png')
                .setFooter({ text: 'Galaxy Empire Protocol' });

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('explore_planet').setLabel('Abandoned Planet').setEmoji('ðŸŒ‘').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('explore_station').setLabel('Space Station').setEmoji('ðŸ›°ï¸').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('explore_danger').setLabel('Dangerous Zone').setEmoji('ðŸŒŒ').setStyle(ButtonStyle.Danger)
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
                    { name: 'ðŸ’³ Ø§Ù„Ù…Ø­ÙØ¸Ø© (Wallet)', value: formatEco(targetData.wallet), inline: true },
                    { name: 'ðŸ¦ Ø§Ù„Ø¨Ù†Ùƒ (Bank)', value: formatEco(targetData.bank), inline: true },
                    { name: 'ðŸ’° Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ', value: formatEco(targetData.wallet + targetData.bank), inline: true },
                    { name: 'ðŸš€ Ø§Ù„Ø±ØªØ¨Ø©', value: `**${rank.name}** (Lvl ${targetData.level})`, inline: true },
                    { name: 'ðŸ“ˆ Ø§Ù„Ø¨ÙˆÙ†Øµ', value: `+${targetData.level * 5}% Profit`, inline: true }
                );

            if (interest > 0) {
                embed.setDescription(`ðŸ“ˆ **ØªÙ… Ø¥Ø¶Ø§ÙØ© Ù…Ø¨Ø§Ù„Øº Ø£Ø±Ø¨Ø§Ø­ Ø§Ù„Ø¨Ù†Ùƒ: ${formatEco(interest)} (2%)**`);
            }

            embed.setFooter({ text: 'Galaxy Empire â€¢ Bank interest applied daily' }).setTimestamp();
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

            if (isNaN(amount) || amount <= 0) return interaction.reply({ content: 'âŒ Ø§Ù„Ù…Ø¨Ù„Øº ØºÙŠØ± ØµØ§Ù„Ø­.', ephemeral: true });
            if (amount > userData.wallet) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ù…Ø¨Ù„Øº ÙÙŠ Ù…Ø­ÙØ¸ØªÙƒ.', ephemeral: true });

            userData.wallet -= amount;
            userData.bank += amount;
            saveEconomy();

            return interaction.reply({ content: `ðŸ›ï¸ Ù‚Ù…Øª Ø¨Ø¥ÙŠØ¯Ø§Ø¹ ${formatEco(amount)} ÙÙŠ Ø­Ø³Ø§Ø¨Ùƒ Ø§Ù„Ø¨Ù†ÙƒÙŠ Ø§Ù„Ø¢Ù…Ù†.` });
        }

        if (commandName === 'with') {
            const amountStr = options.getString('amount');
            applyInterest(userId);
            const userData = getEco(userId);
            let amount;

            if (amountStr === 'all') amount = userData.bank;
            else amount = parseInt(amountStr);

            if (isNaN(amount) || amount <= 0) return interaction.reply({ content: 'âŒ Ø§Ù„Ù…Ø¨Ù„Øº ØºÙŠØ± ØµØ§Ù„Ø­.', ephemeral: true });
            if (amount > userData.bank) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ù…Ø¨Ù„Øº ÙÙŠ Ø§Ù„Ø¨Ù†Ùƒ.', ephemeral: true });

            userData.bank -= amount;
            userData.wallet += amount;
            saveEconomy();

            return interaction.reply({ content: `ðŸ§ Ù‚Ù…Øª Ø¨Ø³Ø­Ø¨ ${formatEco(amount)} Ù…Ù† Ø­Ø³Ø§Ø¨Ùƒ Ø§Ù„Ø¨Ù†ÙƒÙŠ Ø¥Ù„Ù‰ Ù…Ø­ÙØ¸ØªÙƒ.` });
        }

        if (commandName === 'transfer') {
            const target = options.getUser('user');
            const amount = options.getInteger('amount');
            const senderData = getEco(userId);
            const targetData = getEco(target.id);

            if (target.id === user.id) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø§Ù„ØªØ­ÙˆÙŠÙ„ Ù„Ù†ÙØ³Ùƒ!', ephemeral: true });
            if (amount > senderData.wallet) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ù…Ø¨Ù„Øº ÙÙŠ Ù…Ø­ÙØ¸ØªÙƒ Ø­Ø§Ù„ÙŠØ§Ù‹.', ephemeral: true });

            senderData.wallet -= amount;
            targetData.wallet += amount;
            saveEconomy();

            return interaction.reply({ content: `ðŸ’¸ ØªÙ… ØªØ­ÙˆÙŠÙ„ ${formatEco(amount)} Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰ Ø§Ù„Ù…Ø³ØªÙƒØ´Ù ${target}.` });
        }

        if (commandName === 'rob') {
            const target = options.getUser('user');
            const senderData = getEco(userId);
            const targetData = getEco(target.id);
            const now = Date.now();
            const cooldown = 30 * 60 * 1000;

            if (target.id === userId) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø³Ø±Ù‚Ø© Ù†ÙØ³Ùƒ!', ephemeral: true });
            if (senderData.cooldowns.rob && now < senderData.cooldowns.rob + cooldown) {
                const wait = (senderData.cooldowns.rob + cooldown) - now;
                return interaction.reply({ content: `â³ Ø§Ù†ØªØ¸Ø± **${Math.floor(wait / (1000 * 60))}** Ø¯Ù‚ÙŠÙ‚Ø©.`, ephemeral: true });
            }
            if (targetData.wallet < 1000) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø³Ø±Ù‚Ø© Ø´Ø®Øµ ÙŠÙ…Ù„Ùƒ Ø£Ù‚Ù„ Ù…Ù† 1,000 GC.', ephemeral: true });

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
                return interaction.reply({ content: `ðŸ±â€ðŸ‘¤ Ù†Ø¬Ø­Øª ÙÙŠ Ø³Ø±Ù‚Ø© ${formatEco(stolen)} Ù…Ù† ${target}!` });
            } else {
                const fine = Math.floor(senderData.wallet * 0.2);
                senderData.wallet -= fine;
                saveEconomy();
                return interaction.reply({ content: `ðŸ‘® ØªÙ… Ø§Ù„Ù‚Ø¨Ø¶ Ø¹Ù„ÙŠÙƒ ÙˆØºØ±Ø§Ù…ØªÙƒ ${formatEco(fine)} (20% Ù…Ù† Ù…Ø­ÙØ¸ØªÙƒ).` });
            }
        }

        if (commandName === 'shop') {
            return handleShop(interaction);
        }

        if (commandName === 'buy') {
            const itemId = options.getString('item_id');
            const item = SPACE_SHOP.find(i => i.id === itemId);
            const userData = getEco(userId);

            if (!item) return interaction.reply({ content: 'âŒ Ø¹Ù†ØµØ± ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ ÙÙŠ Ø§Ù„Ù…ØªØ¬Ø±.', ephemeral: true });
            if (userData.wallet < item.price) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ø±ØµÙŠØ¯ ÙƒØ§ÙÙ ÙÙŠ Ù…Ø­ÙØ¸ØªÙƒ Ù„Ø´Ø±Ø§Ø¡ Ù‡Ø°Ø§.', ephemeral: true });
            if (userData.inventory.includes(item.id)) return interaction.reply({ content: 'âŒ Ø£Ù†Øª ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù†ØµØ± Ù…Ø³Ø¨Ù‚Ø§Ù‹!', ephemeral: true });

            userData.wallet -= item.price;
            userData.inventory.push(item.id);
            // ØªØ¬Ù‡ÙŠØ² ØªÙ„Ù‚Ø§Ø¦ÙŠ Ø¥Ø°Ø§ ÙƒØ§Ù† Ø§Ù„Ø£ÙˆÙ„ Ù…Ù† Ù†ÙˆØ¹Ù‡
            if (item.type !== 'special') {
                if (!userData.equipped[item.type]) userData.equipped[item.type] = item.id;
            } else {
                // --- AUTOMATED TICKET CREATION FOR SPECIAL ITEMS ---
                try {
                    const ticketName = `ðŸ›’-special-${interaction.user.username}`;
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
                        .setAuthor({ name: 'âœ¨ PREMIUM ITEM PURCHASE', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
                        .setTitle('New Fulfillment Ticket')
                        .setDescription(`Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ${interaction.user}!\nÙ„Ù‚Ø¯ Ù‚Ù…Øª Ø¨Ø´Ø±Ø§Ø¡ **${item.name}** Ù…Ù† Ù…ØªØ¬Ø± Ø§Ù„Ù…Ø¬Ø±Ø©.\n\n**ÙŠÙØ±Ø¬Ù‰ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø± Ù‡Ù†Ø§ØŒ Ø³ÙŠÙ‚ÙˆÙ… ÙØ±ÙŠÙ‚ Ø§Ù„Ø¯Ø¹Ù… ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø¨ØªØ¬Ù‡ÙŠØ² Ø·Ù„Ø¨Ùƒ ÙˆÙ…Ù†Ø§Ù‚Ø´Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„ Ù…Ø¹Ùƒ Ù‚Ø±ÙŠØ¨Ø§Ù‹.**`)
                        .addFields(
                            { name: 'ðŸ“¦ Ø§Ù„Ø¹Ù†ØµØ±', value: `\`${item.name}\``, inline: true },
                            { name: 'ðŸ’° Ø§Ù„Ø³Ø¹Ø±', value: `\`${formatEco(item.price)}\``, inline: true }
                        )
                        .setThumbnail('https://cdn.discordapp.com/emojis/1491857774634733769.webp?size=96&animated=true')
                        .setFooter({ text: 'Galaxy System â€¢ Purchase Fulfillment' })
                        .setTimestamp();

                    const pings = [interaction.user.toString()];
                    if (staffRole) pings.push(`<@&${staffRole.id}>`);
                    if (supportRole) pings.push(`<@&${supportRole.id}>`);

                    await ticketChannel.send({ content: pings.join(' '), embeds: [purchaseEmbed] });
                    
                    saveEconomy();
                    return interaction.reply({ content: `ðŸŽ‰ Ù…Ø¨Ø±ÙˆÙƒ! Ù‚Ù…Øª Ø¨Ø´Ø±Ø§Ø¡ **${item.name}**.\nâœ… ØªÙ… ÙØªØ­ ØªØ°ÙƒØ±Ø© Ø®Ø§ØµØ© Ù„ØªØ¬Ù‡ÙŠØ² Ø·Ù„Ø¨Ùƒ Ù‡Ù†Ø§: ${ticketChannel}` });

                } catch (err) {
                    console.error('Error creating purchase ticket:', err);
                    // Fallback to old behavior if ticket creation fails
                    const alertChannel = interaction.guild.channels.cache.get('1489430353226629221');
                    if (alertChannel) {
                        alertChannel.send({ content: `âš ï¸ ÙØ´Ù„ Ø¥Ù†Ø´Ø§Ø¡ ØªØ°ÙƒØ±Ø© Ø¨Ø±Ù…Ø¬ÙŠØ§Ù‹ Ù„Ù„Ù…Ø³ØªÙƒØ´Ù ${interaction.user}.` }).catch(() => {});
                    }
                }
            }
            saveEconomy();

            return interaction.reply({ content: `ðŸŽ‰ Ù…Ø¨Ø±ÙˆÙƒ! Ù‚Ù…Øª Ø¨Ø´Ø±Ø§Ø¡ **${item.name}** Ù…Ù‚Ø§Ø¨Ù„ ${formatEco(item.price)}.` });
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
                .setTitle(`ðŸ‘¨â€ðŸš€ EXPLORER PROFILE: ${target.username}`)
                .setThumbnail(target.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'ðŸŽ–ï¸ Ø§Ù„Ø±ØªØ¨Ø©', value: `**${rank.name}**`, inline: true },
                    { name: 'â­ Ø§Ù„Ù…Ø³ØªÙˆÙ‰', value: `**${userData.level}**`, inline: true },
                    { name: 'ðŸ“Š Ø§Ù„Ø®Ø¨Ø±Ø© (XP)', value: `**${userData.xp} / ${nextLvl}**`, inline: true },
                    { name: 'ðŸ›°ï¸ Ø§Ù„Ù…Ø¹Ø¯Ø§Øª Ø§Ù„Ù…Ø¬Ù‡Ø²Ø©', value: `ðŸ›¸ **Ship:** ${ship}\nðŸ›¡ï¸ **Shield:** ${shield}\nðŸ”« **Weapon:** ${weapon}` }
                )
                .setFooter({ text: 'Keep exploring to gain XP!' });
            return interaction.reply({ embeds: [embed] });
        }

        if (commandName === 'inventory') {
            const userData = getEco(userId);
            if (userData.inventory.length === 0) return interaction.reply({ content: 'ðŸ“¦ Ù…Ø®Ø²ÙˆÙ†Ùƒ ÙØ§Ø±Øº Ø­Ø§Ù„ÙŠØ§Ù‹.', ephemeral: true });
            
            const list = userData.inventory.map(id => {
                const item = SPACE_SHOP.find(i => i.id === id);
                return `${item.emoji} **${item.name}** ${userData.equipped[item.type] === id ? '*(Equipped)*' : ''}`;
            }).join('\n');

            const embed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setTitle('ðŸŽ’ SPACE INVENTORY')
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



        // Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©
        if (commandName === 'set-autorole') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±ÙŠÙŠÙ† ÙÙ‚Ø·.', ephemeral: true });
            const role = options.getRole('role');
            autoRoles.set(guildId, role.id);
            // Ø­ÙØ¸ Ø§Ù„ØªØºÙŠÙŠØ±Ø§Øª Ù„Ù„Ù…Ù„Ù
            fs.writeFileSync(autoRolesPath, JSON.stringify(Object.fromEntries(autoRoles)), 'utf8');
            return interaction.reply({ content: `âœ… ØªÙ… ØªØ¹ÙŠÙŠÙ† Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ø¥Ù„Ù‰ **${role.name}** Ø¨Ù†Ø¬Ø§Ø­.` });
        }

        if (commandName === 'setup-ticket') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±ÙŠÙŠÙ† ÙÙ‚Ø·.' });
            
            try {
                const embed = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ name: 'GALAXY EMPIRE â€¢ SUPPORT PORTAL', iconURL: 'attachment://support.png' })
                    .setTitle('Open a Ticket ðŸŒ™')
                    .setDescription(`**Welcome to Galaxy Empire Support!**\n\nIf you need help, our support team is ready to assist you.\n\n**Choose the correct option:**\n<a:moon1:1491441213834793181> **Staff Apply** â€” apply to become **staff** (private).\n<a:moon2:1491441188824420422> **Support** â€” bugs / server issues / assistance.\n<a:moon3:1491441398765981867> **Managers Apply** â€” apply to become a **manager**.\n<a:moon4:1491441354226667653> **Request Role** â€” request roles like GIF perms / Booster / other perks.\n<:moon5:1491441420161126400> **Report Member** â€” report a **member** or **staff** (include proof).\n*Note: You must be **18+ years old**, active and show commitment.*\n\nThank you for being part of **Galaxy Empire**! â¤ï¸`)
                    .setThumbnail('attachment://support.png')
                    .setImage('https://media.discordapp.net/attachments/1489430353226629221/1489714856411234063/BANNER_MINIMAL.png')
                    .setFooter({ text: 'Galaxy Empire â€¢ Support Interface' });

                const row1 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_staff').setLabel('Staff Apply').setEmoji('ðŸ’¼').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_help').setLabel('Support').setEmoji('â“').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_manager').setLabel('Managers Apply').setEmoji('ðŸ‘‘').setStyle(ButtonStyle.Secondary)
                );
                
                const row2 = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('ticket_role').setLabel('Request Role').setEmoji('â­').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId('ticket_report').setLabel('Report Member').setEmoji('ðŸš©').setStyle(ButtonStyle.Secondary)
                );

                await interaction.channel.send({ 
                    embeds: [embed], 
                    components: [row1, row2],
                    files: [{ attachment: ICONS.support, name: 'support.png' }]
                });
                return interaction.editReply({ content: 'âœ… ØªÙ… Ø¥Ø¹Ø¯Ø§Ø¯ Ù†Ø¸Ø§Ù… Ø§Ù„ØªØ°Ø§ÙƒØ± Ø§Ù„Ù…Ø·ÙˆØ± Ø¨Ù†Ø¬Ø§Ø­.' });
            } catch (err) {
                console.error(err);
                return interaction.editReply({ content: 'âŒ Ø­Ø¯Ø« Ø®Ø·Ø£ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯.' });
            }
        }

        if (commandName === 'setup-verify') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±ÙŠÙŠÙ† ÙÙ‚Ø·.' });
            
            try {
                const req = options.getRole('required');
                const gen = options.getRole('general');
                const male = options.getRole('male');
                const female = options.getRole('female');

                const embedHub = new EmbedBuilder()
                    .setColor('#2b2d31')
                    .setAuthor({ name: 'âœ¦ GALAXY EMPIRE SECURITY INTERFACE', iconURL: 'attachment://verify.png' })
                    .setTitle('ðŸ” Ù†Ø¸Ø§Ù… Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ø§Ù„ØµÙˆØªÙŠ ÙˆØ§Ù„ØªÙ‚Ù†ÙŠ')
                    .setDescription('Ù…Ø±Ø­Ø¨Ø§Ù‹ Ø¨Ùƒ ÙÙŠ ÙˆØ§Ø¬Ù‡Ø© Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ø®Ø§ØµØ© Ø¨Ù€ **Galaxy Empire**.\n\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\n### ðŸ›¡ï¸ ØªØ¹Ù„ÙŠÙ…Ø§Øª Ø§Ù„Ø¨Ø¯Ø¡\n1ï¸âƒ£ ÙŠØ¬Ø¨ Ø¹Ù„Ù‰ Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„ØªÙˆØ§Ø¬Ø¯ ÙÙŠ Ø§Ù„ØºØ±ÙØ© Ø§Ù„ØµÙˆØªÙŠØ© Ù…Ø¹ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ.\n2ï¸âƒ£ Ù‚Ù… Ø¨Ø§Ù„Ù†Ù‚Ø± Ø¹Ù„Ù‰ Ø²Ø± **Start Verification** Ø¨Ø§Ù„Ø£Ø³ÙÙ„.\n3ï¸âƒ£ Ø§Ø®ØªØ± Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø·Ù„ÙˆØ¨ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ù…Ù†Ø³Ø¯Ù„Ø© Ù„Ø¥ÙƒÙ…Ø§Ù„ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©.\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯')
                    .setThumbnail('attachment://verify.png')
                    .setImage('https://media.discordapp.net/attachments/1489430353226629221/1489714856411234063/BANNER_MINIMAL.png')
                    .setFooter({ text: 'Galaxy Security - Powered by Professional Protocols', iconURL: 'attachment://verify.png' });

                const btnRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('vs_start').setLabel('Start Verification').setEmoji('ðŸ›¡ï¸').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('vs_how_it_works').setLabel('How it works?').setEmoji('â“').setStyle(ButtonStyle.Secondary)
                );

                const msg = await interaction.channel.send({ 
                    embeds: [embedHub], 
                    components: [btnRow],
                    files: [{ attachment: ICONS.verify, name: 'verify.png' }]
                });
                
                verifyDb[msg.id] = { req: req.id, gen: gen.id, male: male.id, female: female.id };
                fs.writeFileSync(verifyDbPath, JSON.stringify(verifyDb, null, 2));

                return interaction.editReply({ content: 'âœ… ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ Ù„ÙˆØ­Ø© Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ù…ØªØ·ÙˆØ±Ø© Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªØ®ØµÙŠØµ ÙƒØ§ÙØ© Ø§Ù„Ø±ØªØ¨.' });
            } catch (err) {
                console.error('[Error] setup-verify:', err);
                return interaction.editReply({ content: 'âŒ Ø­Ø¯Ø« Ø®Ø·Ø£ØŒ ØªØ£ÙƒØ¯ Ù…Ù† Ø£Ù† Ø§Ù„Ø¨ÙˆØª ÙŠÙ…ØªÙ„Ùƒ Ø¬Ù…ÙŠØ¹ Ø§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª Ø§Ù„Ù„Ø§Ø²Ù…Ø© (Send Messages Ùˆ Embed Links) ÙÙŠ Ù‡Ø°Ø§ Ø§Ù„Ø±ÙˆÙ….' });
            }
        }
    }

    if (interaction.isButton() && interaction.customId === 'vs_start') {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ ØµÙ„Ø§Ø­ÙŠØ© Ù„ØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ø£Ø¹Ø¶Ø§Ø¡.', ephemeral: true });

        const config = verifyDb[interaction.message.id];
        if (!config) return interaction.reply({ content: 'âŒ Ø§Ù„Ù„ÙˆØ­Ø© Ù‚Ø¯ÙŠÙ…Ø© ÙˆÙ„Ù† ØªØ¹Ù…Ù„ØŒ ÙŠØ±Ø¬Ù‰ Ø¥Ù†Ø´Ø§Ø¡ Ù„ÙˆØ­Ø© Ø¬Ø¯ÙŠØ¯Ø©.', ephemeral: true });

        const validKeywords = ['verfication', 'verification', 'ð•ðžð«ð¢ðŸð¢ðœðšð­ð¢ð¨ð§'];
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
                .setAuthor({ name: 'âœ¦ SYSTEM ALERT', iconURL: interaction.client.user.displayAvatarURL() })
                .setDescription('âŒ **Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø£Ø¹Ø¶Ø§Ø¡ Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„ØªÙˆØ«ÙŠÙ‚!**\n\nÙŠØ¬Ø¨ Ø£Ù† ÙŠØªÙˆØ§Ø¬Ø¯ Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø±Ø§Ø¯ ØªÙˆØ«ÙŠÙ‚Ù‡ ÙÙŠ Ø¥Ø­Ø¯Ù‰ Ø§Ù„Ø±ÙˆÙ…Ø§Øª Ø§Ù„ØµÙˆØªÙŠØ© Ø§Ù„Ù…Ø®ØµØµØ© Ù„Ù„ØªÙˆØ«ÙŠÙ‚ (Verification VCs).')
                .setFooter({ text: 'Galaxy Security - Voice Protocol' });
            return interaction.reply({ embeds: [emptyEmbed], ephemeral: true });
        }

        const options = membersInVc.slice(0, 25).map(obj => {
            return {
                label: obj.member.user.tag.substring(0, 50),
                description: `Ù…ØªÙˆØ§Ø¬Ø¯ ÙÙŠ: ${obj.vcName}`,
                value: obj.member.id,
                emoji: 'ðŸ‘¤'
            };
        });

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId(`vs_dropdown_${interaction.message.id}`)
                .setPlaceholder('ðŸ” Ø§Ø®ØªØ± Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ù†ØªØ¸Ø± Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©...')
                .addOptions(options)
        );

        const modernEmbed = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ 
                name: 'âœ¦ GALAXY EMPIRE VERIFICATION SELECTION', 
                iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
            })
            .setTitle('ðŸ‘¥ Ø§Ù„Ù…Ø±Ø­Ù„Ø© Ø§Ù„Ø£ÙˆÙ„Ù‰: Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¹Ø¶Ùˆ')
            .setDescription('Ø§Ù„Ø±Ø¬Ø§Ø¡ Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…ØªÙˆØ§Ø¬Ø¯ Ø­Ø§Ù„ÙŠØ§Ù‹ ÙÙŠ Ø§Ù„Ø±ÙˆÙ… Ø§Ù„ØµÙˆØªÙŠ Ù„Ø¥ØªÙ…Ø§Ù… Ø§Ù„Ø¹Ù…Ù„ÙŠØ©.\n\n> âš ï¸ *Ø§Ù„Ø£Ø³Ù…Ø§Ø¡ Ø§Ù„Ø¸Ø§Ù‡Ø±Ø© ÙÙŠ Ù‡Ø°Ù‡ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© ØªØ¹ÙˆØ¯ Ù„Ù„Ø£Ø¹Ø¶Ø§Ø¡ Ø§Ù„Ù…ØªÙˆØ§Ø¬Ø¯ÙŠÙ† Ø¯Ø§Ø®Ù„ Ø±ÙˆÙ…Ø§Øª Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ø§Ù„Ù…Ø®ØµØµØ© ÙÙ‚Ø· (Verification VCs).*')
            .setFooter({ text: `Galaxy Empire â€¢ Protocol System`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

        return interaction.reply({ embeds: [modernEmbed], components: [row], ephemeral: true });
    }

    if (interaction.isButton() && interaction.customId.startsWith('explore_')) {
        const userData = getEco(userId);
        const action = interaction.customId.split('_')[1];
        
        // Ù…Ù†Ø¹ Ø§Ù„Ø¢Ø®Ø±ÙŠÙ† Ù…Ù† Ø§Ù„ØªÙØ§Ø¹Ù„
        if (interaction.message.interaction && interaction.message.interaction.user.id !== userId) {
            return interaction.reply({ content: 'âŒ Ù‡Ø°Ù‡ Ø§Ù„Ø±Ø­Ù„Ø© Ù„ÙŠØ³Øª Ù„Ùƒ!', ephemeral: true });
        }

        const now = Date.now();
        const cooldown = 4 * 60 * 60 * 1000;
        if (userData.cooldowns.explore && now < userData.cooldowns.explore + cooldown) {
            return interaction.update({ content: 'âš ï¸ Ø±Ø­Ù„Ø© Ù‚ÙŠØ¯ Ø§Ù„ØªÙ†ÙÙŠØ° Ø£Ùˆ Ù„Ù… ØªÙ†ØªÙ‡Ù Ø§Ù„Ù…Ø¯Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø©.', embeds: [], components: [] });
        }

        let base, risk;
        let outcomeText = '';

        switch(action) {
            case 'planet':
                base = Math.floor(Math.random() * 701) + 800; // 800-1500
                risk = 0.3; // 30% risk
                outcomeText = 'ðŸŒ‘ **Planet Exploration Result**';
                break;
            case 'station':
                base = Math.floor(Math.random() * 301) + 300; // 300-600
                risk = 0.05; // 5% risk
                outcomeText = 'ðŸ›°ï¸ **Space Station Trading Result**';
                break;
            case 'danger':
                base = Math.floor(Math.random() * 3001) + 2000; // 2000-5000
                risk = 0.6; // 60% risk
                outcomeText = 'ðŸŒŒ **Deep Space Danger Result**';
                break;
        }

        userData.cooldowns.explore = now;
        
        const success = Math.random() > risk;
        const resultEmbed = new EmbedBuilder().setAuthor({ name: 'Galaxy Empire â€¢ Expedition Journal', iconURL: user.displayAvatarURL() });

        if (success) {
            const shipBonus = userData.equipped.ship ? (SPACE_SHOP.find(s => s.id === userData.equipped.ship)?.boost || 0) : 0;
            const lvlBonus = userData.level * 0.05;
            const totalBonus = shipBonus + lvlBonus;
            const finalReward = Math.floor(base * (1 + totalBonus));
            
            userData.wallet += finalReward;
            addXp(userId, 200);
            resultEmbed.setTitle('âœ… Expedition Success!')
                .setColor('#2ecc71')
                .setDescription(`${outcomeText}\n\nÙ†Ø¬Ø­Øª ÙÙŠ Ø±Ø­Ù„ØªÙƒ ÙˆØ¹Ø¯Øª Ø¨ÙƒÙ†ÙˆØ² Ù‚ÙŠÙ…ØªÙ‡Ø§ ${formatEco(finalReward)}!\n*(Level Bonus: +${lvlBonus * 100}% | Ship Bonus: +${shipBonus * 100}%)*`);
        } else {
            const loss = Math.floor(userData.wallet * 0.1); // Ø®Ø³Ø§Ø±Ø© 10%
            userData.wallet -= loss;
            resultEmbed.setTitle('âŒ Expedition Failed!')
                .setColor('#e74c3c')
                .setDescription(`${outcomeText}\n\nÙˆØ§Ø¬Ù‡Øª Ù…Ø®Ø§Ø·Ø± ØºÙŠØ± Ù…ØªÙˆÙ‚Ø¹Ø©! Ø§Ø¶Ø·Ø±Ø±Øª Ù„Ù„ØªØ®Ù„Øµ Ù…Ù† Ø¨Ø¹Ø¶ Ø§Ù„Ø­Ù…ÙˆÙ„Ø© Ù„Ù„Ù†Ø¬Ø§Ø©.\nâš ï¸ Ø§Ù„Ø®Ø³Ø§Ø±Ø©: **-${loss} GC**`);
        }

        saveEconomy();
        return interaction.update({ embeds: [resultEmbed], components: [] });
    }

    if (interaction.isButton() && interaction.customId === 'vs_how_it_works') {
        return interaction.reply({ content: 'â„¹ï¸ **ÙƒÙŠÙ ÙŠØ¹Ù…Ù„ Ù†Ø¸Ø§Ù… Ø§Ù„ØªÙˆØ«ÙŠÙ‚:**\nÙŠØ¬Ø¨ Ø¹Ù„Ù‰ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ Ø§Ù„ØªÙˆØ§Ø¬Ø¯ ÙÙŠ Ø§Ù„ØºØ±ÙØ© Ø§Ù„ØµÙˆØªÙŠØ© Ù…Ø¹ Ø§Ù„Ø¹Ø¶ÙˆØŒ Ø«Ù… Ø§Ù„Ù†Ù‚Ø± Ø¹Ù„Ù‰ "Start Verification" ÙˆØ§Ø®ØªÙŠØ§Ø± Ø§Ù„Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ù„Ù…Ù†Ø­Ù‡ Ø§Ù„Ø±ØªØ¨ Ø§Ù„Ù…Ù†Ø§Ø³Ø¨Ø© Ø­Ø³Ø¨ Ø¬Ù†Ø³Ù‡ Ø¨Ø·Ø±ÙŠÙ‚Ø© Ø¢Ù…Ù†Ø©.', ephemeral: true });
    }

    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('vs_dropdown_')) {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;
        
        const msgId = interaction.customId.replace('vs_dropdown_', '');
        const config = verifyDb[msgId];
        if (!config) return interaction.update({ content: 'âŒ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…ÙÙ‚ÙˆØ¯Ø©ØŒ Ø§Ù„Ø¬Ø£ Ù„Ø¥Ù†Ø´Ø§Ø¡ Ù„ÙˆØ­Ø© Ø¬Ø¯ÙŠØ¯Ø©.', components: [] });

        const targetId = interaction.values[0];

        // ØªØ­Ø¯ÙŠØ« Ø­Ø§Ù„Ø© Ø§Ù„Ø£Ø¹Ø¶Ø§Ø¡ Ù„Ø¶Ù…Ø§Ù† Ø¯Ù‚Ø© Ø§Ù„Ø±ÙˆÙ… Ø§Ù„ØµÙˆØªÙŠ ÙˆØªØ¬Ù†Ø¨ Ø£Ø®Ø·Ø§Ø¡ Ø§Ù„ÙƒØ§Ø´
        const targetMember = await interaction.guild.members.fetch(targetId).catch(() => null);
        const modMember = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);

        if (!targetMember) {
            const notFoundEmbed = new EmbedBuilder().setColor('#2b2d31').setDescription('âŒ **Ø®Ø·Ø£:** Ø§Ù„Ø¹Ø¶Ùˆ ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ ÙÙŠ Ø§Ù„Ø³ÙŠØ±ÙØ± Ø­Ø§Ù„ÙŠØ§Ù‹.');
            return interaction.update({ content: '', embeds: [notFoundEmbed], components: [] });
        }
        
        if (!targetMember.roles.cache.has(config.req)) {
            const noRoleEmbed = new EmbedBuilder().setColor('#2b2d31').setDescription(`âŒ **Ø®Ø·Ø£:** Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø®ØªØ§Ø± Ù„Ø§ ÙŠÙ…ØªÙ„Ùƒ Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ù…Ø·Ù„ÙˆØ¨Ø© <@&${config.req}>.`);
            return interaction.update({ content: '', embeds: [noRoleEmbed], components: [] });
        }
        
        const modVoice = modMember?.voice?.channelId;
        const targetVoice = targetMember?.voice?.channelId;

        if (!modVoice || !targetVoice || modVoice !== targetVoice) {
            const errEmbed = new EmbedBuilder()
                .setColor('#2b2d31')
                .setAuthor({ name: 'âœ¦ SECURITY REJECTION', iconURL: client.user.displayAvatarURL() })
                .setTitle('ðŸš« Ø§Ù†Ù‚Ø·Ø§Ø¹ ØªØ·Ø§Ø¨Ù‚ Ø§Ù„Ø§ØªØµØ§Ù„ Ø§Ù„ØµÙˆØªÙŠ')
                .setDescription(`âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\n**ØªÙ… Ø¥ÙŠÙ‚Ø§Ù Ø¹Ù…Ù„ÙŠØ© Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ù„Ø£Ø³Ø¨Ø§Ø¨ Ø£Ù…Ù†ÙŠØ©.**\nÙŠØ¬Ø¨ Ø£Ù† ØªØªÙˆØ§Ø¬Ø¯ Ù…Ø¹ ${targetMember} ÙÙŠ **Ø§Ù„Ø±ÙˆÙ… Ø§Ù„ØµÙˆØªÙŠ Ø°Ø§ØªÙ‡** Ù„Ø¶Ù…Ø§Ù† Ø³ÙŠØ± Ø§Ù„Ø¹Ù…Ù„ÙŠØ© Ø¨ØµÙ„Ø§Ø­ÙŠØ§Øª Ø¢Ù…Ù†Ø©.\n\n**ðŸ“¡ Ø­Ø§Ù„Ø© Ø§Ù„Ø§ØªØµØ§Ù„ Ø§Ù„Ø­Ø§Ù„ÙŠØ©:**\n> **Ø£Ù†Øª:** ${modVoice ? `<#${modVoice}>` : '\`ØºÙŠØ± Ù…ØªØµÙ„\`'}\n> **Ø§Ù„Ù‡Ø¯Ù:** ${targetVoice ? `<#${targetVoice}>` : '\`ØºÙŠØ± Ù…ØªØµÙ„\`'}\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯`)
                .setFooter({ text: 'Galaxy Security - Secure Interface', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });
            return interaction.reply({ embeds: [errEmbed], ephemeral: true });
        }

        const embedGender = new EmbedBuilder()
            .setColor('#000000')
            .setAuthor({ 
                name: '[] GALAXY EMPIRE GENDER SELECTION', 
                iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
            })
            .setTitle('âš§ï¸ Step 2: Gender Registration')
            .setDescription(`âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\n**TARGET USER**\n${targetMember}\n\`${targetMember.user.tag}\`\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\n\nâš§ï¸ **SELECT GENDER**\nWhat is the verified gender of this user?\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯`)
            .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `Galaxy Empire â€¢ Phase 2` });

        // Ø­ÙØ¸ targetId Ùˆ messageId Ù„ØªÙ…Ø±ÙŠØ±Ù‡ Ø¥Ù„Ù‰ Ø§Ù„Ø£Ø²Ø±Ø§Ø±
        const btnRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`vsg_m_${targetId}_${msgId}`).setLabel('Male').setEmoji('ðŸ‘¨').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId(`vsg_f_${targetId}_${msgId}`).setLabel('Female').setEmoji('ðŸ‘©').setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('âŒ').setStyle(ButtonStyle.Secondary)
        );

        return interaction.update({ content: '', embeds: [embedGender], components: [btnRow] });
    }

    if (interaction.isButton()) {
        if (interaction.customId.startsWith('vsg_')) {
            const [, gender, tId, msgId] = interaction.customId.split('_');
            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: 'âŒ Ø§Ø®ØªÙÙ‰ Ø§Ù„Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ±!', embeds: [], components: [] });

            const genderText = gender === 'm' ? 'ðŸ‘¨ Male (Ø°ÙƒØ±)' : 'ðŸ‘© Female (Ø£Ù†Ø«Ù‰)';
            const embedUpdate = new EmbedBuilder()
                .setColor('#000000')
                .setAuthor({ 
                    name: 'âœ¦ GALAXY EMPIRE STAFF CHECK', 
                    iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
                })
                .setDescription(`### ðŸ›¡ï¸ Ø§Ù„Ø®Ø·ÙˆØ© Ø§Ù„Ø«Ø§Ù„Ø«Ø©: Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ\n\n**Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù:** ${targetMember} (\`${targetMember.user.tag}\`)\n**Ø§Ù„Ø¬Ù†Ø³ Ø§Ù„Ù…ÙØ®ØªØ§Ø±:** ${genderText}\n\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\nÙ‡Ù„ Ù‡Ø°Ø§ Ø§Ù„Ø¹Ø¶Ùˆ Ø¹Ø¶Ùˆ Ø¥Ø¯Ø§Ø±ÙŠ (Staff) ÙÙŠ Ø³ÙŠØ±ÙØ± Ø¢Ø®Ø±ØŸ`)
                .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
                .setFooter({ text: `Galaxy Empire â€¢ Phase 3`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

            const btnRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`vsa_${tId}_${gender}_yes_${msgId}`).setLabel('Yes - Staff').setEmoji('âœ…').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId(`vsa_${tId}_${gender}_no_${msgId}`).setLabel('No - Regular').setEmoji('âŒ').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('âŒ').setStyle(ButtonStyle.Secondary)
            );
            return interaction.update({ embeds: [embedUpdate], components: [btnRow] });
        }

        if (interaction.customId.startsWith('vsa_')) {
            const [, tId, gender, staffResult, msgId] = interaction.customId.split('_');
            const config = verifyDb[msgId];
            if (!config) return interaction.update({ content: 'âŒ Ø§Ù„Ù„ÙˆØ­Ø© Ù‚Ø¯ÙŠÙ…Ø© ÙˆÙ„Ù† ØªØ¹Ù…Ù„.', embeds: [], components: [] });

            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: 'âŒ Ø§Ø®ØªÙÙ‰ Ø§Ù„Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ±!', embeds: [], components: [] });

            if (staffResult === 'yes') {
                const blacklistEmbed = new EmbedBuilder()
                    .setColor('#000000')
                    .setAuthor({ 
                        name: 'âœ¦ GALAXY EMPIRE BLACKLIST CHECK', 
                        iconURL: 'https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif?ex=69d77b76&is=69d629f6&hm=1e7afba89a2c4662d404156c0c0a1ae09ea37efb9867a783b3c28bdb02455b46' 
                    })
                    .setDescription(`### ðŸ›‘ Ø§Ù„Ø®Ø·ÙˆØ© Ø§Ù„Ø±Ø§Ø¨Ø¹Ø©: ÙØ­Øµ Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø³ÙˆØ¯Ø§Ø¡\n\n**Ø§Ù„Ø¹Ø¶Ùˆ Ø§Ù„Ù…Ø³ØªÙ‡Ø¯Ù:** ${targetMember} (\`${targetMember.user.tag}\`)\n\nâŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯âŽ¯\nÙ„Ù‚Ø¯ Ø£Ø´Ø±Øª Ø¥Ù„Ù‰ Ø£Ù† Ø§Ù„Ø¹Ø¶Ùˆ Ø¥Ø¯Ø§Ø±ÙŠ ÙÙŠ Ø³ÙŠØ±ÙØ± Ø¢Ø®Ø±. Ù‡Ù„ Ø§Ù„Ø³ÙŠØ±ÙØ± Ù…Ù† Ø¶Ù…Ù† **Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø³ÙˆØ¯Ø§Ø¡ (Blacklist)**ØŸ\n*(Ø£Ù…Ø«Ù„Ø©: Hyp Ø£Ùˆ Phantom Ø£Ùˆ Ego)*`)
                    .setThumbnail(targetMember.displayAvatarURL({ dynamic: true }))
                    .setFooter({ text: `Galaxy Empire â€¢ Security Phase`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

                const blacklistRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`vsb_${tId}_${gender}_yes_${msgId}`).setLabel('Yes - Blacklisted').setEmoji('ðŸ›‘').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId(`vsb_${tId}_${gender}_no_${msgId}`).setLabel('No - Normal Server').setEmoji('âœ…').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId(`vsr_cancel`).setLabel('Cancel').setEmoji('âŒ').setStyle(ButtonStyle.Secondary)
                );

                return interaction.update({ content: '', embeds: [blacklistEmbed], components: [blacklistRow] });
            }

            // ØªØ­Ø¯ÙŠØ¯ Ø§Ù„Ø±ØªØ¨ Ø¨Ù†Ø§Ø¡Ù‹ Ø¹Ù„Ù‰ Ø§Ù„Ø¬Ù†Ø³
            const genderRole = gender === 'm' ? config.male : config.female;
            const genderName = gender === 'm' ? 'Ø°ÙƒØ± ðŸ‘¨' : 'Ø£Ù†Ø«Ù‰ ðŸ‘©';
            
            // ÙŠØ­ØµÙ„ Ø¹Ù„Ù‰ Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„Ø¹Ø§Ù…Ø© + Ø±ØªØ¨Ø© Ø§Ù„Ø¬Ù†Ø³ Ø§Ù„Ù…Ø¹ÙŠÙ†
            await targetMember.roles.add([config.gen, genderRole]).catch(() => {});
            await targetMember.roles.remove(config.req).catch(() => {});
            
            // ØªØ­Ø¯ÙŠØ« Ø¥Ø­ØµØ§Ø¦ÙŠØ§Øª Ø§Ù„Ù…ÙˆØ«Ù‚ (Leaderboard)
            const moderatorId = interaction.user.id;
            if (!vStats[moderatorId]) vStats[moderatorId] = { total: 0, male: 0, female: 0 };
            vStats[moderatorId].total++;
            if (gender === 'm') vStats[moderatorId].male++; else vStats[moderatorId].female++;
            fs.writeFileSync(vStatsPath, JSON.stringify(vStats, null, 2));

            const successEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setDescription(`âœ… **Ù†Ø¬Ø§Ø­ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©:** ØªÙ… ØªÙˆØ«ÙŠÙ‚ ${targetMember} ÙƒÙ€ **${genderName}** ÙˆØ¥Ø¹Ø·Ø§Ø¦Ù‡ Ø§Ù„Ø±ØªØ¨ Ø§Ù„Ù…Ø®ØµØµØ© Ø¨Ù†Ø¬Ø§Ø­!`);

            return interaction.update({ content: '', embeds: [successEmbed], components: [] });
        }

        if (interaction.customId.startsWith('vsb_')) {
            const [, tId, gender, isBlacklisted, msgId] = interaction.customId.split('_');
            const config = verifyDb[msgId];
            if (!config) return interaction.update({ content: 'âŒ Ø§Ù„Ù„ÙˆØ­Ø© Ù‚Ø¯ÙŠÙ…Ø© ÙˆÙ„Ù† ØªØ¹Ù…Ù„.', embeds: [], components: [] });

            const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
            if (!targetMember) return interaction.update({ content: 'âŒ Ø§Ø®ØªÙÙ‰ Ø§Ù„Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ±!', embeds: [], components: [] });

            if (isBlacklisted === 'yes') {
                await targetMember.ban({ reason: 'Ø¥Ø¯Ø§Ø±ÙŠ ÙÙŠ Ø³ÙŠØ±ÙØ± Ø¶Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø³ÙˆØ¯Ø§Ø¡ (Ø§Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø£Ù…Ù†ÙŠ)' }).catch(() => {});
                const rejectEmbed = new EmbedBuilder()
                    .setColor('#e74c3c')
                    .setDescription(`âŒ **Ø±ÙØ¶ ÙˆØ­Ø¸Ø±:** ØªÙ… Ø¥ÙŠÙ‚Ø§Ù ØªÙˆØ«ÙŠÙ‚ ${targetMember} ÙˆØ­Ø¸Ø±Ù‡ Ù†Ù‡Ø§Ø¦ÙŠØ§Ù‹ Ù„ØªÙˆØ§Ø¬Ø¯Ù‡ ÙƒØ¥Ø¯Ø§Ø±ÙŠ ÙÙŠ Ø³ÙŠØ±ÙØ± Ø¶Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø§Ù„Ø³ÙˆØ¯Ø§Ø¡ (Blacklist).`);
                return interaction.update({ content: '', embeds: [rejectEmbed], components: [] });
            } else {
                const modal = new ModalBuilder()
                    .setCustomId(`vsm_${tId}_${gender}_${msgId}`)
                    .setTitle('Ø³Ø¬Ù„ Ø§Ù„ØªÙˆØ«ÙŠÙ‚ (Verification Log)');

                const serverNameInput = new TextInputBuilder()
                    .setCustomId('serverNameInput')
                    .setLabel('Ø§Ø³Ù… Ø§Ù„Ø³ÙŠØ±ÙØ± / Link Source:')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Ù…Ø«Ø§Ù„: Galaxy System')
                    .setRequired(true);
                
                const micStatusInput = new TextInputBuilder()
                    .setCustomId('micStatusInput')
                    .setLabel('Ø­Ø§Ù„Ø© Ø§Ù„Ù…Ø§ÙŠÙƒ / Microphone:')
                    .setStyle(TextInputStyle.Short)
                    .setValue('âœ… Pass')
                    .setRequired(true);

                const staffStatusInput = new TextInputBuilder()
                    .setCustomId('staffStatusInput')
                    .setLabel('Ø³ØªØ§Ù Ø³Ø§Ø¨Ù‚ / Previous Staff:')
                    .setStyle(TextInputStyle.Short)
                    .setValue('âŒ No')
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
            return interaction.update({ content: 'âŒ ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©.', embeds: [], components: [] });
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
        await targetUser.send(`ðŸ”” Ù†ØªÙŠØ¬Ø© ØªÙ‚Ø¯ÙŠÙ…Ùƒ: ØªÙ… **${action === 'accept' ? 'Ù‚Ø¨ÙˆÙ„Ùƒ' : 'Ø±ÙØ¶Ùƒ'}** ÙÙŠ Ø·Ø§Ù‚Ù… Ø§Ù„Ù€ ${appType}.\n**Ø§Ù„Ø³Ø¨Ø¨:** ${reason}`).catch(() => {});
                
        return interaction.reply({ content: `âœ… ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ù‚Ø±Ø§Ø± Ù…Ø¹ Ø§Ù„Ø³Ø¨Ø¨ Ø¨Ù†Ø¬Ø§Ø­.`, ephemeral: true });
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('vsm_')) {
        const [, tId, gender, msgId] = interaction.customId.split('_');
        const serverName = interaction.fields.getTextInputValue('serverNameInput');
        const micStatus = interaction.fields.getTextInputValue('micStatusInput') || 'âœ… Pass';
        const staffStatus = interaction.fields.getTextInputValue('staffStatusInput') || 'âŒ No';

        const config = verifyDb[msgId];
        if (!config) return interaction.reply({ content: 'âŒ Ø§Ù„Ù„ÙˆØ­Ø© Ù‚Ø¯ÙŠÙ…Ø© ÙˆÙ„Ù† ØªØ¹Ù…Ù„.', ephemeral: true });

        const targetUser = await client.users.fetch(tId).catch(() => null);
        const targetMember = await interaction.guild.members.fetch(tId).catch(() => null);
        if (!targetMember) return interaction.reply({ content: 'âŒ Ø§Ø®ØªÙÙ‰ Ø§Ù„Ø¹Ø¶Ùˆ Ù…Ù† Ø§Ù„Ø³ÙŠØ±ÙØ±!', ephemeral: true });

        const genderRole = gender === 'm' ? config.male : config.female;
        const genderNameAr = gender === 'm' ? 'Ø°ÙƒØ± ðŸ‘¨' : 'Ø£Ù†Ø«Ù‰ ðŸ‘©';
        const genderName = gender === 'm' ? 'Male' : 'Female';
        
        await targetMember.roles.add([config.gen, genderRole]).catch(() => {});
        await targetMember.roles.remove(config.req).catch(() => {});

        // ØªØ­Ø¯ÙŠØ« Ø¥Ø­ØµØ§Ø¦ÙŠØ§Øª Ø§Ù„Ù…ÙˆØ«Ù‚ (Leaderboard)
        const moderatorId = interaction.user.id;
        if (!vStats[moderatorId]) vStats[moderatorId] = { total: 0, male: 0, female: 0, history: [] };
        if (!vStats[moderatorId].history) vStats[moderatorId].history = [];

        vStats[moderatorId].total++;
        if (gender === 'm') vStats[moderatorId].male++; else vStats[moderatorId].female++;
        
        // Ø³Ø¬Ù„ Ø§Ù„Ø¹Ù…Ù„ÙŠØ© Ø²Ù…Ù†ÙŠØ§Ù‹ (Ù„Ù„ØªÙˆØ¨ Ø§Ù„Ø£Ø³Ø¨ÙˆØ¹ÙŠ)
        vStats[moderatorId].history.push({ t: Date.now(), g: gender });
        
        // ØªÙ†Ø¸ÙŠÙ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø© Ø§Ù„ØªÙŠ Ù…Ø± Ø¹Ù„ÙŠÙ‡Ø§ Ø£ÙƒØ«Ø± Ù…Ù† 7 Ø£ÙŠØ§Ù…
        const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        vStats[moderatorId].history = vStats[moderatorId].history.filter(h => h.t > sevenDaysAgo);

        fs.writeFileSync(vStatsPath, JSON.stringify(vStats, null, 2));

        // --- Ø¥Ø±Ø³Ø§Ù„ Ø³Ø¬Ù„ Ø§Ù„ØªÙˆØ«ÙŠÙ‚ (Verification Log) ---
        const logChannelId = '1473358129705128019';
        const logChannel = interaction.guild.channels.cache.get(logChannelId);
        if (logChannel) {
            const recordId = Math.random().toString(16).toUpperCase().substring(2, 14);
            const accountAge = Math.floor((Date.now() - targetUser.createdTimestamp) / (1000 * 60 * 60 * 24));
            
            const logEmbed = new EmbedBuilder()
                .setColor('#2ecc71')
                .setAuthor({ name: 'GALAXY SECURITY â€¢ VERIFICATION LOG', iconURL: client.user.displayAvatarURL() })
                .setTitle('âœ… Verified')
                .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
                .setDescription(`ðŸ‘¤ **USER INFORMATION**\n**User:** ${targetUser}\n**Tag:** ${targetUser.username} (${targetUser.id})\n**Account Age:** ${accountAge} days\n\nðŸ“Š **VERIFICATION DATA**\nðŸŽ¶ **Microphone:** ${micStatus}\nðŸ‘« **Gender:** ${genderName}\nðŸ›¡ï¸ **Previous Staff:** ${staffStatus}\nðŸ”— **Link Source:** ${serverName}\n\nðŸ‘‘ **AUTHORIZED BY**\n${interaction.user} (${interaction.user.username})\nðŸ“ **Channel:** <#${interaction.channelId}>`)
                .setFooter({ text: `Record ID: ${recordId} â€¢ Galaxy System - Verification Operations`, iconURL: interaction.guild.iconURL() })
                .setTimestamp();

            await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
        }

        const successEmbed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setDescription(`âœ… **Ù†Ø¬Ø§Ø­ Ø§Ù„Ø¹Ù…Ù„ÙŠØ©:** ØªÙ… ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ØªÙˆØ«ÙŠÙ‚ Ø¨Ù†Ø¬Ø§Ø­! ØªÙ… Ø§Ø¹ØªÙ…Ø§Ø¯ ${targetMember} ÙƒÙ€ **${genderNameAr}**ØŒ ÙˆÙ‡Ùˆ ÙŠØ¹Ù…Ù„ ÙƒØ¥Ø¯Ø§Ø±ÙŠ ÙÙŠ Ø³ÙŠØ±ÙØ±: **${serverName}**.`);

        return interaction.update({ content: '', embeds: [successEmbed], components: [] });
    }

    // --- Ø§Ù„Ø´Ù‚ Ø§Ù„Ø«Ø§Ù†ÙŠ: Ø§Ù„ØªÙØ§Ø¹Ù„Ø§Øª Ù…Ø¹ Ø§Ù„Ø£Ø²Ø±Ø§Ø± (Buttons) Ù„Ù„ØªØ°Ø§ÙƒØ± ---
    if (interaction.isButton()) {
        // --- Ø§Ù„ØªØ¹Ø§Ù…Ù„ Ù…Ø¹ Ø£Ø²Ø±Ø§Ø± Ø§Ù„ØªÙ‚Ø¯ÙŠÙ…Ø§Øª ---
        if (interaction.customId.startsWith('app_')) {
            const parts = interaction.customId.split('_');
            let action, targetId, appType;
            
            // Ø³Ø­Ø¨ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ù…Ù† Ø§Ù„Ù†Ù‡Ø§ÙŠØ© Ù„ØªØ¬Ù†Ø¨ ØªØ¯Ø§Ø®Ù„ Ø§Ù„Ø´Ø±Ø·Ø§Øª Ø§Ù„Ø³ÙÙ„ÙŠØ© ÙÙŠ Ø§Ù„Ù€ action
            if (parts.includes('staff') || parts.includes('manager')) {
                appType = parts.pop();
                targetId = parts.pop();
            } else {
                targetId = parts.pop();
                appType = null;
            }
            action = parts.slice(1).join('_');

            const targetUser = await client.users.fetch(targetId).catch(() => null);
            if (!targetUser) return interaction.reply({ content: 'âŒ Ù„Ù… ÙŠØªÙ… Ø§Ù„Ø¹Ø«ÙˆØ± Ø¹Ù„Ù‰ Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù….', ephemeral: true });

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
                await targetUser.send(`ðŸ”” Ù†ØªÙŠØ¬Ø© ØªÙ‚Ø¯ÙŠÙ…Ùƒ: ØªÙ… **${action === 'accept' ? 'Ù‚Ø¨ÙˆÙ„Ùƒ' : 'Ø±ÙØ¶Ùƒ'}** ÙÙŠ Ø·Ø§Ù‚Ù… Ø§Ù„Ù€ ${appType}.`).catch(() => {});
                
                return interaction.reply({ content: `âœ… ØªÙ… ${action === 'accept' ? 'Ù‚Ø¨ÙˆÙ„' : 'Ø±ÙØ¶'} Ø§Ù„Ø¹Ø¶Ùˆ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØªÙ… Ø¥Ø¨Ù„Ø§ØºÙ‡.`, ephemeral: true });
            }

            if (action === 'accept_reason' || action === 'deny_reason') {
                const modal = new ModalBuilder()
                    .setCustomId(`app_modal_${action}_${targetId}_${appType}`)
                    .setTitle(`Reason for ${action.startsWith('accept') ? 'Acceptance' : 'Denial'}`);

                const reasonInput = new TextInputBuilder()
                    .setCustomId('reasonInput')
                    .setLabel('Ø§Ù„Ø³Ø¨Ø¨ / Reason:')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true);

                modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
                return interaction.showModal(modal);
            }

            if (action === 'open_ticket') {
                const tName = `ticket-${targetUser.username}`;
                // Ø¥Ù†Ø´Ø§Ø¡ ØªØ°ÙƒØ±Ø© Ø¬Ø¯ÙŠØ¯Ø© Ø¨ÙŠÙ† Ø§Ù„Ø´Ø®Øµ ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø©
                const tChannel = await interaction.guild.channels.create({
                    name: tName,
                    type: ChannelType.GuildText,
                    permissionOverwrites: [
                        { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                        { id: targetUser.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
                        { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
                    ]
                });
                
                await tChannel.send(`${targetUser} | ${interaction.user} Ù‚Ø§Ù… Ø¨ÙØªØ­ Ù‡Ø°Ù‡ Ø§Ù„ØªØ°ÙƒØ±Ø© Ù„Ù…Ù†Ø§Ù‚Ø´Ø© Ø§Ù„ØªÙ‚Ø¯ÙŠÙ….`);
                return interaction.reply({ content: `âœ… ØªÙ… ÙØªØ­ Ø§Ù„ØªØ°ÙƒØ±Ø© Ø¨Ù†Ø¬Ø§Ø­: ${tChannel}`, ephemeral: true });
            }
        }

        if (interaction.customId.startsWith('ticket_')) {
            const type = interaction.customId.split('_')[1];
            
            // Ø§Ù„ØªØ¹Ø§Ù…Ù„ Ø§Ù„Ø®Ø§Øµ Ù…Ø¹ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ…Ø§Øª (Staff / Manager)
            if (type === 'staff' || type === 'manager') {
                try {
                    const questions = type === 'staff' ? appQuestions : managerQuestions;
                    const startEmbed = new EmbedBuilder()
                        .setColor('#000000')
                        .setTitle('ðŸš€ Ø¨Ø¯Ø§Ø¡ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… | Application Started')
                        .setDescription(`Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ÙŠØ§ ${interaction.user}!\nÙ„Ù‚Ø¯ Ø¨Ø¯Ø£Øª Ø¹Ù…Ù„ÙŠØ© Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… Ø¹Ù„Ù‰ **${type === 'staff' ? 'Staff' : 'Manager'}**.\n\nØ§Ù„Ø±Ø¬Ø§Ø¡ Ø§Ù„Ø¥Ø¬Ø§Ø¨Ø© Ø¹Ù„Ù‰ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„ØªØ§Ù„ÙŠØ© Ø¨Ø¯Ù‚Ø©.`)
                        .setFooter({ text: 'Galaxy Empire â€¢ Recruitment' });

                    await interaction.user.send({ embeds: [startEmbed] });
                    await interaction.user.send(`**Ø§Ù„Ø³Ø¤Ø§Ù„ Ø§Ù„Ø£ÙˆÙ„:**\n${questions[0].text}`);
                    
                    appSessions.set(interaction.user.id, {
                        type,
                        questions,
                        step: 0,
                        answers: [],
                        startTime: Date.now(),
                        guildId: interaction.guild.id
                    });

                    return interaction.reply({ content: 'âœ… ØªÙ… Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø¥Ù„ÙŠÙƒ ÙÙŠ Ø§Ù„Ø®Ø§Øµ (DM). ÙŠØ±Ø¬Ù‰ Ø§Ù„ØªØ­Ù‚Ù‚ Ù…Ù† Ø±Ø³Ø§Ø¦Ù„Ùƒ.', ephemeral: true });
                } catch (err) {
                    return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ù†ÙŠ Ù…Ø±Ø§Ø³Ù„ØªÙƒ ÙÙŠ Ø§Ù„Ø®Ø§Øµ! ÙŠØ±Ø¬Ù‰ ÙØªØ­ Ø§Ù„Ø®Ø§Øµ (DMs) ÙˆØ§Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ù…Ø±Ø© Ø£Ø®Ø±Ù‰.', ephemeral: true });
                }
            }

            const tChannelName = `ticket-${interaction.user.username}`;
            if (interaction.guild.channels.cache.find(c => c.name === tChannelName.toLowerCase())) return interaction.reply({ content: `âŒ Ù„Ø¯ÙŠÙƒ ØªØ°ÙƒØ±Ø© Ø³Ø§Ø¨Ù‚Ø©.`, ephemeral: true });
            
            const ticketChannel = await interaction.guild.channels.create({
                name: tChannelName, type: ChannelType.GuildText,
                permissionOverwrites: [{ id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] }, { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }]
            });

            let introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨ÙƒØŒ ÙØ±ÙŠÙ‚ Ø§Ù„Ø¯Ø¹Ù… Ù…ØªÙˆØ§Ø¬Ø¯ Ù‡Ù†Ø§ Ù„Ù…Ø³Ø§Ø¹Ø¯ØªÙƒ.';
            if (type === 'staff') introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… Ø¹Ù„Ù‰ Ø§Ù„Ø¥Ø¯Ø§Ø±Ø©ØŒ ÙŠØ±Ø¬Ù‰ ÙƒØªØ§Ø¨Ø© Ø³ÙŠØ±ØªÙƒ Ø§Ù„Ø°Ø§ØªÙŠØ©.';
            if (type === 'report') introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨ÙƒØŒ ÙŠØ±Ø¬Ù‰ Ø¥Ø±ÙØ§Ù‚ Ø§Ù„Ø¯Ù„ÙŠÙ„ (Ø§Ù„ÙÙŠØ¯ÙŠÙˆ/Ø§Ù„ØµÙˆØ±) ÙˆØ§Ø³Ù… Ø§Ù„Ø´Ø®Øµ Ø§Ù„Ù…Ø´ØªÙƒÙ‰ Ø¹Ù„ÙŠÙ‡.';
            if (type === 'manager') introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ø§Ù„ØªÙ‚Ø¯ÙŠÙ… Ø¹Ù„Ù‰ Ø§Ù„Ù…Ù†ØµØ¨ Ø§Ù„Ø¥Ø¯Ø§Ø±ÙŠ Ø§Ù„Ø£Ø¹Ù„Ù‰ØŒ ÙŠØ±Ø¬Ù‰ ØªÙ‚Ø¯ÙŠÙ… Ù…Ø¨Ø±Ø±Ø§ØªÙƒ.';
            if (type === 'role') introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨ÙƒØŒ ÙŠØ±Ø¬Ù‰ Ø·Ù„Ø¨ Ø§Ù„Ø±ØªØ¨Ø© Ø§Ù„ØªÙŠ ØªØ±ØºØ¨ Ø¨Ù‡Ø§ (GIF / Booster / Perks).';
            if (type === 'help') introMsg = 'Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ù‚Ø³Ù… Ø§Ù„Ù…Ø³Ø§Ø¹Ø¯Ø© Ø§Ù„ØªÙ‚Ù†ÙŠØ© Ù„Ù„Ø¨ÙˆØª ÙˆØ§Ù„Ø³ÙŠØ±ÙØ±.';

            const embed = new EmbedBuilder().setColor('#2b2d31').setTitle('ðŸŽ« ØªØ°ÙƒØ±Ø© Ø¬Ø¯ÙŠØ¯Ø©').setDescription(`${interaction.user} ${introMsg}`);
            const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('close_ticket').setLabel('ðŸ”’ Ø¥ØºÙ„Ø§Ù‚ Ø§Ù„ØªØ°ÙƒØ±Ø©').setStyle(ButtonStyle.Danger));
            await ticketChannel.send({ content: `${interaction.user} | @here`, embeds: [embed], components: [row] });
            return interaction.reply({ content: `âœ… ØªÙ… Ø¥Ù†Ø´Ø§Ø¡ ØªØ°ÙƒØ±ØªÙƒ: ${ticketChannel}`, ephemeral: true });
        }
        if (interaction.customId === 'close_ticket') {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageChannels)) return interaction.reply({ content: 'âŒ Ù„Ù„Ø¥Ø¯Ø§Ø±Ø© ÙÙ‚Ø· ØªÙØ¹ÙŠÙ„ Ù‡Ø°Ø§ Ø§Ù„Ø®ÙŠØ§Ø±.', ephemeral: true });
            await interaction.reply('ðŸ”’ Ø¬Ø§Ø±ÙŠ Ø§Ù„Ø¥ØºÙ„Ø§Ù‚ ÙˆØ§Ù„Ø­Ø°Ù...');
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
    embed.setTitle('ðŸ† WEEKLY VERIFICATION LEADERBOARD (Auto-Update)');
    embed.setFooter({ text: `Next update in 24 hours â€¢ Last update: ${new Date().toLocaleString()}` });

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

    const medals = ['ðŸ¥‡', 'ðŸ¥ˆ', 'ðŸ¥‰'];
    let rankings = sorted.map((stats, index) => {
        const medal = medals[index] || `#${index + 1}`;
        return `${medal} <@${stats.id}> â€” **${stats.count}** verifications [${stats.male}ðŸ‘¨ / ${stats.female}ðŸ‘§]`;
    }).join('\n');

    if (!rankings) rankings = '*No verifications recorded for this period.*';

    return new EmbedBuilder()
        .setColor('#f1c40f')
        .setAuthor({ name: 'GALAXY EMPIRE â€¢ VERIFICATION LEADERBOARD', iconURL: guild.iconURL() || client.user.displayAvatarURL() })
        .setTitle(period === 'weekly' ? 'TOP 10 VERIFIERS (Last 7 Days)' : 'TOP 10 VERIFIERS (Life Time)')
        .setThumbnail('https://media.discordapp.net/attachments/1491176592016146443/1491198914811134063/a_f27aa8a5bd702c6c67bff169167305eb.gif')
        .setDescription(`**Period:** ${period === 'weekly' ? 'Weekly' : 'Life Time'}\n**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n**Total Verifications:** ${totalGlobal}\n\n**STAFF RANKINGS**\n${rankings}\n\n**HIGHLIGHTS**\nðŸ† **Top Verifier:** ${sorted[0] ? `<@${sorted[0].id}>` : 'None'} (${sorted[0] ? sorted[0].count : 0} verifications)\nðŸ‘¥ **Active Staff:** ${activeStaff}`)
        .setFooter({ text: 'Galaxy System â€¢ Verification Protocol' })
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

// --- ÙˆØ¸Ø§Ø¦Ù Ù…Ù†Ø·Ù‚ÙŠØ© Ù„Ù„Ø§Ù‚ØªØµØ§Ø¯ (Reusable Handlers) ---
async function handleDaily(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;
    if (userData.cooldowns.daily && now < userData.cooldowns.daily + cooldown) {
        const wait = (userData.cooldowns.daily + cooldown) - now;
        return interaction.reply({ content: `â³ Ø¹ÙØ¯ Ø¨Ø¹Ø¯ **${Math.floor(wait / (1000 * 60 * 60))}** Ø³Ø§Ø¹Ø© Ù„Ù…Ø·Ø§Ù„Ø¨Ø© Ù…ÙƒØ§ÙØ¢ØªÙƒ Ø§Ù„ÙŠÙˆÙ…ÙŠØ©.`, ephemeral: true });
    }
    
    const base = Math.floor(Math.random() * 301) + 500; 
    const bonus = Math.floor(base * (userData.level * 0.05));
    const reward = base + bonus;

    userData.wallet += reward;
    userData.cooldowns.daily = now;
    addXp(userId, 100);
    saveEconomy();
    
    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY EMPIRE â€¢ DAILY LOG', iconURL: 'attachment://economy.png' })
        .setTitle('ðŸ“… Daily Rewards Collected')
        .setThumbnail('attachment://economy.png')
        .setDescription(`Greetings, explorer. Your daily allowance has been processed.\n\n**Total Received:** ${formatEco(reward)}\n**Base Amount:** ${formatEco(base)}\n**Level Bonus:** ${formatEco(bonus)}`)
        .addFields(
            { name: 'ðŸ’° New Balance', value: formatEco(userData.wallet + userData.bank), inline: true },
            { name: 'âœ¨ XP Gained', value: '**+100 XP**', inline: true }
        )
        .setFooter({ text: 'Galaxy System â€¢ Come back in 24 hours', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
        .setTimestamp();

    return interaction.reply({ 
        embeds: [embed],
        files: [{ attachment: ICONS.economy, name: 'economy.png' }]
    });
}

async function handleWork(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 60 * 60 * 1000; 
    if (userData.cooldowns.work && now < userData.cooldowns.work + cooldown) {
        const wait = (userData.cooldowns.work + cooldown) - now;
        return interaction.reply({ content: `â³ Ø§Ù†ØªØ¸Ø± **${Math.floor(wait / (1000 * 60))}** Ø¯Ù‚ÙŠÙ‚Ø© Ù„Ù„Ø¹ÙˆØ¯Ø© Ø¥Ù„Ù‰ Ø§Ù„Ø¹Ù…Ù„.`, ephemeral: true });
    }

    const base = Math.floor(Math.random() * 201) + 200; 
    const bonus = Math.floor(base * (userData.level * 0.05));
    const earned = base + bonus;

    userData.wallet += earned;
    userData.cooldowns.work = now;
    addXp(userId, 50);
    saveEconomy();

    const jobs = ['Reactor Engineer', 'Energy Tank Driver', 'Space Data Analyst', 'Communications Technician'];
    const job = jobs[Math.floor(Math.random() * jobs.length)];

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY EMPIRE â€¢ MISSION CENTER', iconURL: 'attachment://economy.png' })
        .setTitle('ðŸ‘· Duty Completed')
        .setThumbnail('attachment://economy.png')
        .setDescription(`You completed your shift as a **${job}** and contributed to the empire's growth.\n\n**Total Earnings:** ${formatEco(earned)}\n**Level Bonus:** ${formatEco(bonus)}`)
        .addFields(
            { name: 'ðŸ’° New Balance', value: formatEco(userData.wallet + userData.bank), inline: true },
            { name: 'âœ¨ XP Gained', value: '**+50 XP**', inline: true }
        )
        .setFooter({ text: 'Galaxy System â€¢ Ready for next shift in 1 hour', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
        .setTimestamp();

    return interaction.reply({ 
        embeds: [embed],
        files: [{ attachment: ICONS.economy, name: 'economy.png' }]
    });
}

async function handleMine(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    const now = Date.now();
    const cooldown = 2 * 60 * 60 * 1000; 
    
    if (userData.cooldowns.mine && now < userData.cooldowns.mine + cooldown) {
        const wait = (userData.cooldowns.mine + cooldown) - now;
        return interaction.reply({ content: `â›ï¸ Ø§Ù†ØªØ¸Ø± **${Math.floor(wait / (1000 * 60))}** Ø¯Ù‚ÙŠÙ‚Ø© Ù‚Ø¨Ù„ Ø§Ù„ØªÙ†Ù‚ÙŠØ¨ Ù…Ø¬Ø¯Ø¯Ø§Ù‹.`, ephemeral: true });
    }

    // --- Phase 1: Exploring transition ---
    const exploringEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setDescription('<a:galaxy_star:1491857774634733769> **Exploring...**')
        .setFooter({ text: 'Scanning asteroid belt for high-value targets...' });
    
    await interaction.reply({ embeds: [exploringEmbed] });
    
    // Simulate anticipation delay
    await new Promise(resolve => setTimeout(resolve, 2500));

    // --- Phase 2: Result calculation ---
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

    // Custom "Artifacts" for flavor
    const artifacts = [
        { name: 'Broken Clay Pot', rarity: 'Common' },
        { name: 'Ancient Engine Part', rarity: 'Rare' },
        { name: 'Energy Crystal', rarity: 'Uncommon' },
        { name: 'Void Core Fragment', rarity: 'Epic' },
        { name: 'Rusty Data Disc', rarity: 'Common' }
    ];
    const item = artifacts[Math.floor(Math.random() * artifacts.length)];

    const resultEmbed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setAuthor({ name: 'GALAXY EMPIRE â€¢ EXTRACTION PROTOCOL', iconURL: 'attachment://galaxy_logo.png' })
        .setTitle('ðŸ›°ï¸ You excavated an Artifact!')
        .setThumbnail('attachment://economy.png')
        .setDescription(`**Found ${item.name} (${item.rarity}) â€” value ${formatEco(found)}**\n\nðŸ•’ This resource has been automatically converted to GC and processed through the Galaxy Vault.\n\nðŸ† **NEW DISCOVERY!**\nFirst Dig Successful!`)
        .addFields(
            { name: 'ðŸ“ˆ Efficiency Log', value: `â€¢ Base: ${base} GC\nâ€¢ Bonus: ${toolBonus + lvlBonus} GC`, inline: true },
            { name: 'ðŸ’° Total Wallet', value: formatEco(userData.wallet), inline: true }
        )
        .setFooter({ text: 'Created by Galaxy System â€¢ Data secured via Blockchain', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
        .setTimestamp();

    // Reuse the 16-button grid for the result panel
    const panel = await generateGalaxyPanel(interaction.user, interaction.guild);
    
    try {
        return interaction.editReply({ 
            embeds: [resultEmbed],
            components: panel.components
        });
    } catch (err) {
        console.error('[CRITICAL-UI] Error editing Discovery result reply:');
        console.dir(err, { depth: null });
    }
}

async function handleInventory(interaction) {
    const userId = interaction.user.id;
    const userData = getEco(userId);
    if (userData.inventory.length === 0) return interaction.reply({ content: 'ðŸ“¦ Ù…Ø®Ø²ÙˆÙ†Ùƒ ÙØ§Ø±Øº Ø­Ø§Ù„ÙŠØ§Ù‹.', ephemeral: true });
    
    const list = userData.inventory.map(id => {
        const item = SPACE_SHOP.find(i => i.id === id);
        return `${item.emoji} **${item.name}** ${userData.equipped[item.type] === id ? '*(Equipped)*' : ''}`;
    }).join('\n');

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setTitle('ðŸŽ’ SPACE INVENTORY')
        .setThumbnail('attachment://economy.png')
        .setDescription(list);
    return interaction.reply({ 
        embeds: [embed],
        files: [{ attachment: ICONS.economy, name: 'economy.png' }]
    });
}

async function handleLeaderboard(interaction) {
    const sorted = Object.entries(economyData)
        .sort(([, a], [, b]) => (b.wallet + b.bank) - (a.wallet + a.bank))
        .slice(0, 10);

    const medals = ['ðŸ¥‡', 'ðŸ¥ˆ', 'ðŸ¥‰'];
    const list = await Promise.all(sorted.map(async ([id, data], index) => {
        const userObj = await client.users.fetch(id).catch(() => ({ username: 'Unknown Explorer' }));
        const medal = medals[index] || `#${index + 1}`;
        return `${medal} **${userObj.username}** â€” ${formatEco(data.wallet + data.bank)} (Level ${data.level})`;
    }));

    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setTitle('ðŸŒŒ GALAXY EMPIRE - RICHEST EXPLORERS')
        .setDescription(list.join('\n'))
        .setThumbnail('attachment://economy.png')
        .setFooter({ text: 'Ranking is based on Total Credits (Wallet + Bank)' });
    return interaction.reply({ 
        embeds: [embed],
        files: [{ attachment: ICONS.economy, name: 'economy.png' }]
    });
}

async function handleShop(interaction) {
    const embed = new EmbedBuilder()
        .setColor('#2b2d31')
        .setTitle('ðŸ›’ GALAXY SHIP & GEAR SHOP')
        .setThumbnail('attachment://economy.png')
        .setDescription('Ù…Ø±Ø­Ø¨Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ø§Ù„Ù…ØªØ¬Ø± Ø§Ù„Ø¥Ù…Ø¨Ø±Ø§Ø·ÙˆØ±ÙŠ. Ø§Ø®ØªØ± Ø§Ù„Ø¹Ù†ØµØ± Ø§Ù„Ø°ÙŠ ØªØ±ØºØ¨ Ø¨Ø´Ø±Ø§Ø¦Ù‡ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ø£Ø¯Ù†Ø§Ù‡.\n\n' + 
            SPACE_SHOP.map(i => `ðŸ”¹ **[${i.id}]** <a:galaxy_pro:1491857774634733769> ${i.name}\nðŸ’° Ø§Ù„Ø³Ø¹Ø±: ${formatEco(i.price)}\nâœ¨ Ø§Ù„ØªØ£Ø«ÙŠØ±: ${i.boost ? `+${i.boost * 100}% boost` : i.defense ? `+${i.defense * 100}% defense` : i.type === 'special' ? 'Premium Perk' : `+${i.attack * 100}% attack`}`).join('\n\n'))
        .setFooter({ text: 'Ships increase Explore rewards, Shields protect from Robbery, Weapons help Robbing.' });

    const menu = new StringSelectMenuBuilder()
        .setCustomId('eco_shop_buy')
        .setPlaceholder('Ø§Ø®ØªØ± Ø¹Ù†ØµØ±Ø§Ù‹ Ù„Ø´Ø±Ø§Ø¦Ù‡ (Instantly Buy)')
        .addOptions(
            SPACE_SHOP.map(item => ({
                label: item.name,
                description: `Price: ${item.price} GC | Click to purchase`,
                value: item.id,
                emoji: item.emoji
            }))
        );

    const row = new ActionRowBuilder().addComponents(menu);

    if (interaction.isButton()) {
        return interaction.reply({ embeds: [embed], components: [row], files: [{ attachment: ICONS.economy, name: 'economy.png' }], ephemeral: true });
    } else {
        return interaction.editReply({ embeds: [embed], components: [row], files: [{ attachment: ICONS.economy, name: 'economy.png' }] });
    }
}

async function handleShopPurchase(interaction) {
    const itemId = interaction.values[0];
    const item = SPACE_SHOP.find(i => i.id === itemId);
    if (!item) return interaction.reply({ content: 'âŒ Ø¹Ù†ØµØ± ØºÙŠØ± Ù…ÙˆØ¬ÙˆØ¯ ÙÙŠ Ø§Ù„Ù…ØªØ¬Ø±.', ephemeral: true });

    const userId = interaction.user.id;
    const userData = getEco(userId);

    if (userData.wallet < item.price) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ø±ØµÙŠØ¯ ÙƒØ§ÙÙ ÙÙŠ Ù…Ø­ÙØ¸ØªÙƒ Ù„Ø´Ø±Ø§Ø¡ Ù‡Ø°Ø§.', ephemeral: true });
    if (userData.inventory.includes(item.id)) return interaction.reply({ content: 'âŒ Ø£Ù†Øª ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù†ØµØ± Ù…Ø³Ø¨Ù‚Ø§Ù‹!', ephemeral: true });

    userData.wallet -= item.price;
    userData.inventory.push(item.id);
    
    let specialNote = '';
    
    if (item.type !== 'special') {
        if (!userData.equipped[item.type]) userData.equipped[item.type] = item.id;
    } else {
        // --- AUTOMATED TICKET CREATION FOR SPECIAL ITEMS ---
        try {
            const ticketName = `ðŸ›’-special-${interaction.user.username}`;
            const guild = interaction.guild;
            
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
                .setAuthor({ name: 'âœ¨ PREMIUM ITEM PURCHASE', iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
                .setTitle('New Fulfillment Ticket')
                .setDescription(`Ø£Ù‡Ù„Ø§Ù‹ Ø¨Ùƒ ${interaction.user}!\nÙ„Ù‚Ø¯ Ù‚Ù…Øª Ø¨Ø´Ø±Ø§Ø¡ **${item.name}** Ù…Ù† Ù…ØªØ¬Ø± Ø§Ù„Ù…Ø¬Ø±Ø©.\n\n**ÙŠÙØ±Ø¬Ù‰ Ø§Ù„Ø§Ù†ØªØ¸Ø§Ø± Ù‡Ù†Ø§ØŒ Ø³ÙŠÙ‚ÙˆÙ… ÙØ±ÙŠÙ‚ Ø§Ù„Ø¯Ø¹Ù… ÙˆØ§Ù„Ø¥Ø¯Ø§Ø±Ø© Ø¨ØªØ¬Ù‡ÙŠØ² Ø·Ù„Ø¨Ùƒ ÙˆÙ…Ù†Ø§Ù‚Ø´Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„ Ù…Ø¹Ùƒ Ù‚Ø±ÙŠØ¨Ø§Ù‹.**`)
                .addFields(
                    { name: 'ðŸ“¦ Ø§Ù„Ø¹Ù†ØµØ±', value: `\`${item.name}\``, inline: true },
                    { name: 'ðŸ’° Ø§Ù„Ø³Ø¹Ø±', value: `\`${formatEco(item.price)}\``, inline: true }
                )
                .setThumbnail('https://cdn.discordapp.com/emojis/1491857774634733769.webp?size=96&animated=true')
                .setFooter({ text: 'Galaxy System â€¢ Purchase Fulfillment' })
                .setTimestamp();

            const pings = [interaction.user.toString()];
            if (staffRole) pings.push(`<@&${staffRole.id}>`);
            if (supportRole) pings.push(`<@&${supportRole.id}>`);

            await ticketChannel.send({ content: pings.join(' '), embeds: [purchaseEmbed] });
            specialNote = `\nâœ… ØªÙ… ÙØªØ­ ØªØ°ÙƒØ±Ø© Ø®Ø§ØµØ© Ù„ØªØ¬Ù‡ÙŠØ² Ø·Ù„Ø¨Ùƒ Ù‡Ù†Ø§: ${ticketChannel}`;

        } catch (err) {
            console.error('Error creating purchase ticket:', err);
        }
    }
    
    saveEconomy();
    return interaction.reply({ content: `ðŸŽ‰ Ù…Ø¨Ø±ÙˆÙƒ! Ù‚Ù…Øª Ø¨Ø´Ø±Ø§Ø¡ **${item.name}** Ù…Ù‚Ø§Ø¨Ù„ ${formatEco(item.price)}.${specialNote}`, ephemeral: true });
}

// --- ÙˆØ¸Ø§Ø¦Ù Ù…Ù†Ø·Ù‚ÙŠØ© Ù…ØªÙ‚Ø¯Ù…Ø© Ù„Ù„Ø§Ù‚ØªØµØ§Ø¯ (UI UI UI UI UI) ---
async function handleRobUI(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId('eco_rob_select')
            .setPlaceholder('Ø§Ø®ØªØ± Ø§Ù„Ø´Ø®Øµ Ø§Ù„Ù…Ø±Ø§Ø¯ Ø³Ø±Ù‚ØªÙ‡...')
            .setMinValues(1)
            .setMaxValues(1)
    );
    return interaction.reply({ content: 'ðŸ•µï¸ Ø§Ø®ØªØ± Ø£Ø­Ø¯ Ø§Ù„Ù…Ø³ØªÙƒØ´ÙÙŠÙ† ÙÙŠ Ø§Ù„ØºØ±ÙØ© Ù„Ù…Ø­Ø§ÙˆÙ„Ø© Ø³Ø±Ù‚ØªÙ‡:', components: [row], ephemeral: true });
}

async function handleRobSelect(interaction) {
    const targetId = interaction.values[0];
    const target = await client.users.fetch(targetId);
    const userId = interaction.user.id;
    const senderData = getEco(userId);
    const targetData = getEco(targetId);
    const now = Date.now();
    const cooldown = 30 * 60 * 1000;

    if (target.id === userId) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ†Ùƒ Ø³Ø±Ù‚Ø© Ù†ÙØ³Ùƒ!', ephemeral: true });
    if (senderData.cooldowns.rob && now < senderData.cooldowns.rob + cooldown) {
        const wait = (senderData.cooldowns.rob + cooldown) - now;
        return interaction.reply({ content: `â³ Ø§Ù†ØªØ¸Ø± **${Math.floor(wait / (1000 * 60))}** Ø¯Ù‚ÙŠÙ‚Ø©.`, ephemeral: true });
    }
    if (targetData.wallet < 1000) return interaction.reply({ content: 'âŒ Ù„Ø§ ÙŠÙ…ÙƒÙ† Ø³Ø±Ù‚Ø© Ø´Ø®Øµ ÙŠÙ…Ù„Ùƒ Ø£Ù‚Ù„ Ù…Ù† 1,000 GC.', ephemeral: true });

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
        const stolen = Math.floor(targetData.wallet * (Math.random() * 0.4 + 0.1));
        targetData.wallet -= stolen;
        senderData.wallet += stolen;
        saveEconomy();
        return interaction.update({ content: `ðŸ±â€ðŸ‘¤ Ù†Ø¬Ø­Øª ÙÙŠ Ø³Ø±Ù‚Ø© ${formatEco(stolen)} Ù…Ù† ${target}!`, components: [] });
    } else {
        const fine = Math.floor(senderData.wallet * 0.2);
        senderData.wallet -= fine;
        saveEconomy();
        return interaction.update({ content: `ðŸ‘® ØªÙ… Ø§Ù„Ù‚Ø¨Ø¶ Ø¹Ù„ÙŠÙƒ ÙˆØºØ±Ø§Ù…ØªÙƒ ${formatEco(fine)} (20% Ù…Ù† Ù…Ø­ÙØ¸ØªÙƒ).`, components: [] });
    }
}

async function handleTransferUI(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder()
            .setCustomId('eco_transfer_select')
            .setPlaceholder('Ø§Ø®ØªØ± Ø§Ù„Ø´Ø®Øµ Ø§Ù„Ù…Ø±Ø§Ø¯ Ø§Ù„ØªØ­ÙˆÙŠÙ„ Ù„Ù‡...')
    );
    return interaction.reply({ content: 'ðŸ’¸ Ø§Ø®ØªØ± Ø§Ù„Ù…Ø³ØªÙƒØ´Ù Ø§Ù„Ø°ÙŠ ØªØ±ØºØ¨ Ø¨Ø¥Ø±Ø³Ø§Ù„ Ø§Ù„Ø§Ø¹ØªÙ…Ø§Ø¯Ø§Øª Ø¥Ù„ÙŠÙ‡:', components: [row], ephemeral: true });
}

async function handleTransferSelect(interaction) {
    const targetId = interaction.values[0];
    const modal = new ModalBuilder().setCustomId(`eco_transfer_modal_${targetId}`).setTitle('Ø¥Ø±Ø³Ø§Ù„ Ø­ÙˆØ§Ù„Ø© Ù…Ø§Ù„ÙŠØ©');
    const amountInput = new TextInputBuilder()
        .setCustomId('amount')
        .setLabel('Ø§Ù„Ù…Ø¨Ù„Øº Ø§Ù„Ù…Ø±Ø§Ø¯ ØªØ­ÙˆÙŠÙ„Ù‡')
        .setPlaceholder('Ù…Ø«Ù„Ø§Ù‹: 1000')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(amountInput));
    await interaction.showModal(modal);
}

async function handleTransferModal(interaction) {
    const customIdParts = interaction.customId.split('_');
    const targetId = customIdParts[customIdParts.length - 1];
    const amountStr = interaction.fields.getTextInputValue('amount');
    const amount = parseInt(amountStr);
    const userId = interaction.user.id;
    const senderData = getEco(userId);
    const targetData = getEco(targetId);
    const target = await client.users.fetch(targetId);

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: 'âŒ Ø§Ù„Ù…Ø¨Ù„Øº ØºÙŠØ± ØµØ§Ù„Ø­.', ephemeral: true });
    if (amount > senderData.wallet) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ù…Ø¨Ù„Øº Ø­Ø§Ù„ÙŠØ§Ù‹.', ephemeral: true });

    senderData.wallet -= amount;
    targetData.wallet += amount;
    saveEconomy();

    return interaction.reply({ content: `ðŸ’¸ ØªÙ… ØªØ­ÙˆÙŠÙ„ ${formatEco(amount)} Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰ ${target}.` });
}

async function handleVaultUI(interaction) {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('eco_vault_dep').setLabel('Deposit (Ø¥ÙŠØ¯Ø§Ø¹)').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('eco_vault_with').setLabel('Withdraw (Ø³Ø­Ø¨)').setStyle(ButtonStyle.Secondary)
    );
    return interaction.reply({ content: 'ðŸ¦ Ù…Ø±Ø­Ø¨Ø§Ù‹ Ø¨Ùƒ ÙÙŠ Ø¨Ù†Ùƒ Ø§Ù„Ù…Ø¬Ø±Ø© Ø§Ù„Ù…Ø±ÙƒØ²ÙŠ. Ù…Ø§Ø°Ø§ ØªÙˆØ¯ Ø£Ù† ØªÙØ¹Ù„ØŸ', components: [row], ephemeral: true });
}

async function handleVaultDepositUI(interaction) {
    const modal = new ModalBuilder().setCustomId('eco_vault_dep_modal').setTitle('Ø¥ÙŠØ¯Ø§Ø¹ Ø£Ù…ÙˆØ§Ù„ ÙÙŠ Ø§Ù„Ø¨Ù†Ùƒ');
    const input = new TextInputBuilder().setCustomId('amount').setLabel('Ø§Ù„Ù…Ø¨Ù„Øº (Ø£Ùˆ Ø§ÙƒØªØ¨ all)').setStyle(TextInputStyle.Short).setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    await interaction.showModal(modal);
}

async function handleVaultWithdrawUI(interaction) {
    const modal = new ModalBuilder().setCustomId('eco_vault_with_modal').setTitle('Ø³Ø­Ø¨ Ø£Ù…ÙˆØ§Ù„ Ù…Ù† Ø§Ù„Ø¨Ù†Ùƒ');
    const input = new TextInputBuilder().setCustomId('amount').setLabel('Ø§Ù„Ù…Ø¨Ù„Øº (Ø£Ùˆ Ø§ÙƒØªØ¨ all)').setStyle(TextInputStyle.Short).setRequired(true);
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

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: 'âŒ Ø§Ù„Ù…Ø¨Ù„Øº ØºÙŠØ± ØµØ§Ù„Ø­.', ephemeral: true });
    if (amount > userData.wallet) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ø±ØµÙŠØ¯.', ephemeral: true });

    userData.wallet -= amount;
    userData.bank += amount;
    saveEconomy();
    return interaction.reply({ content: `ðŸ›ï¸ ØªÙ… Ø¥ÙŠØ¯Ø§Ø¹ ${formatEco(amount)} ÙÙŠ Ø­Ø³Ø§Ø¨Ùƒ Ø§Ù„Ø¨Ù†ÙƒÙŠ.` });
}

async function handleVaultWithdrawModal(interaction) {
    const userId = interaction.user.id;
    const amountStr = interaction.fields.getTextInputValue('amount');
    const userData = getEco(userId);
    applyInterest(userId);
    let amount;

    if (amountStr.toLowerCase() === 'all') amount = userData.bank;
    else amount = parseInt(amountStr);

    if (isNaN(amount) || amount <= 0) return interaction.reply({ content: 'âŒ Ø§Ù„Ù…Ø¨Ù„Øº ØºÙŠØ± ØµØ§Ù„Ø­.', ephemeral: true });
    if (amount > userData.bank) return interaction.reply({ content: 'âŒ Ù„Ø§ ØªÙ…Ù„Ùƒ Ù‡Ø°Ø§ Ø§Ù„Ø±ØµÙŠØ¯ ÙÙŠ Ø§Ù„Ø¨Ù†Ùƒ.', ephemeral: true });

    userData.bank -= amount;
    userData.wallet += amount;
    saveEconomy();
    return interaction.reply({ content: `ðŸ§ ØªÙ… Ø³Ø­Ø¨ ${formatEco(amount)} Ù…Ù† Ø­Ø³Ø§Ø¨Ùƒ Ø§Ù„Ø¨Ù†ÙƒÙŠ.` });
}
