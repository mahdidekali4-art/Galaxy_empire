const fs = require('fs');

let content = fs.readFileSync('m:/My Boot/index.js', 'utf8');

const startStr = "        if (commandName === 'setup-ticket') {";
const endStr = "        if (commandName === 'setup-verify') {";

const startIdx = content.indexOf(startStr);
const endIdx = content.indexOf(endStr);

if (startIdx === -1 || endIdx === -1) {
    console.error("Could not find start or end index.");
    process.exit(1);
}

const newTicketCode = `        if (commandName === 'setup-ticket') {
            await interaction.deferReply({ ephemeral: true });
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) return interaction.editReply({ content: '❌ للإداريين فقط.' });
            
            try {
                const embed = new EmbedBuilder()
                    .setColor('#1f1f1f')
                    .setAuthor({ name: 'Galaxy Empire Support', iconURL: client.user.displayAvatarURL() })
                    .setTitle('🎟️ GALAXY TICKETS • تكت')
                    .setDescription('⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\\n\\n**Open a ticket for help, staff application, or reporting a member.**\\nافتح تكت لطلب المساعدة، لتقديم على الإدارة، للشكوى على عضو\\n\\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯\\n\\n⚠️ **REQUIRED INFO FOR REPORTS / تقارير**\\n• \`proof | دليل\` (Video/Image)\\n• \`target_id | هوية الشخص\`\\n\\n⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯');

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('ticket_help')
                        .setLabel('🛠️ Help / مساعدة')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('ticket_staff')
                        .setLabel('📝 Staff App / تقديم إدارة')
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId('ticket_report')
                        .setLabel('⚠️ Report / شكوى')
                        .setStyle(ButtonStyle.Danger)
                );

                await interaction.channel.send({ embeds: [embed], components: [row] });
                return interaction.editReply({ content: '✅ تم إعداد نظام التذاكر بنجاح.' });
            } catch (err) {
                console.error(err);
                return interaction.editReply({ content: '❌ حدث خطأ أثناء الإعداد.' });
            }
        }

`;

content = content.substring(0, startIdx) + newTicketCode + content.substring(endIdx);
fs.writeFileSync('m:/My Boot/index.js', content, 'utf8');
console.log("File fixed successfully!");
